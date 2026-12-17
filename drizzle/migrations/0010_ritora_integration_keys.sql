CREATE TABLE public.ritora_integration_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  key_prefix text NOT NULL CHECK (key_prefix ~ '^rit_[0-9a-f]{8}$'),
  key_hash text NOT NULL UNIQUE CHECK (key_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
CREATE INDEX ritora_integration_keys_user_idx ON public.ritora_integration_keys (user_id, created_at DESC);

-- Owners read their own keys, never the hash; writes go through the functions below.
GRANT SELECT (id, user_id, name, key_prefix, created_at, last_used_at, revoked_at) ON public.ritora_integration_keys TO authenticated;
GRANT ALL ON public.ritora_integration_keys TO service_role;
ALTER TABLE public.ritora_integration_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY integration_keys_owner_read ON public.ritora_integration_keys FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE TRIGGER integration_keys_block_deleted BEFORE INSERT OR UPDATE ON public.ritora_integration_keys
  FOR EACH ROW EXECUTE FUNCTION public.ritora_block_deleted_account();

CREATE FUNCTION public.ritora_create_integration_key(p_name text, p_key_prefix text, p_key_hash text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner_id uuid := auth.uid(); result jsonb;
BEGIN
  IF owner_id IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501'; END IF;
  IF p_name IS NULL OR length(btrim(p_name)) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'invalid key name'; END IF;
  -- One lock per account, so two requests cannot both pass the limit.
  PERFORM pg_advisory_xact_lock(hashtext('ritora_integration_keys'), hashtext(owner_id::text));
  IF (SELECT count(*) FROM public.ritora_integration_keys k WHERE k.user_id = owner_id AND k.revoked_at IS NULL) >= 10 THEN
    RAISE EXCEPTION 'key limit reached' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.ritora_integration_keys (user_id, name, key_prefix, key_hash)
  VALUES (owner_id, btrim(p_name), p_key_prefix, p_key_hash)
  RETURNING jsonb_build_object('id', id, 'name', name, 'key_prefix', key_prefix, 'created_at', created_at, 'last_used_at', last_used_at, 'revoked_at', revoked_at)
  INTO result;
  RETURN result;
END $$;

-- True when the key belongs to the caller; revoking twice keeps the first moment.
CREATE FUNCTION public.ritora_revoke_integration_key(p_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner_id uuid := auth.uid();
BEGIN
  IF owner_id IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501'; END IF;
  UPDATE public.ritora_integration_keys SET revoked_at = now() WHERE id = p_id AND user_id = owner_id AND revoked_at IS NULL;
  RETURN EXISTS (SELECT 1 FROM public.ritora_integration_keys WHERE id = p_id AND user_id = owner_id);
END $$;

REVOKE ALL ON FUNCTION public.ritora_create_integration_key(text, text, text), public.ritora_revoke_integration_key(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ritora_create_integration_key(text, text, text), public.ritora_revoke_integration_key(uuid) TO authenticated;

-- The report for one named account. Row-level security still limits a signed-in caller to their own trips;
-- only the server, acting for a verified integration key, can name another account.
CREATE FUNCTION public.ritora_mileage_report_for(p_user uuid, p_year integer, p_month integer DEFAULT NULL)
RETURNS TABLE (
  trip_count bigint,
  total_kilometers double precision,
  business_kilometers double precision,
  private_kilometers double precision,
  pending_count bigint,
  missing_data_count bigint
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
  WITH bounds AS (
    SELECT
      make_timestamptz(p_year, coalesce(p_month, 1), 1, 0, 0, 0, 'Europe/Amsterdam') AS from_ts,
      CASE
        WHEN p_month IS NULL OR p_month = 12 THEN make_timestamptz(p_year + 1, 1, 1, 0, 0, 0, 'Europe/Amsterdam')
        ELSE make_timestamptz(p_year, p_month + 1, 1, 0, 0, 0, 'Europe/Amsterdam')
      END AS to_ts
  ), rows AS (
    SELECT t.*, coalesce(t.corrected_distance_kilometers, t.gps_distance_kilometers) AS distance
    FROM public.ritora_trips t, bounds b
    WHERE t.user_id = p_user AND t.started_at >= b.from_ts AND t.started_at < b.to_ts
  )
  SELECT
    count(*),
    round(coalesce(sum(distance), 0)::numeric, 3)::double precision,
    round(coalesce(sum(CASE classification WHEN 'business' THEN distance WHEN 'mixed' THEN business_distance_kilometers END), 0)::numeric, 3)::double precision,
    round(coalesce(sum(CASE classification WHEN 'private' THEN distance WHEN 'mixed' THEN private_distance_kilometers END), 0)::numeric, 3)::double precision,
    count(*) FILTER (WHERE classification = 'pending'),
    count(*) FILTER (WHERE ended_at IS NULL OR distance IS NULL)
  FROM rows;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_mileage_report_for(uuid, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.ritora_mileage_report_for(uuid, integer, integer) TO authenticated, service_role;