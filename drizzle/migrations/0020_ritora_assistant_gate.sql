CREATE OR REPLACE FUNCTION public.ritora_assistant_gate()
RETURNS void
LANGUAGE plpgsql
STABLE
SET search_path = ''
AS $$
DECLARE
  claims jsonb;
  method text := coalesce(current_setting('request.method', true), '');
  path text := coalesce(current_setting('request.path', true), '');
BEGIN
  BEGIN
    claims := nullif(current_setting('request.jwt.claims', true), '')::jsonb;
  EXCEPTION WHEN others THEN
    claims := NULL;
  END;
  -- Website, iPhone and server sessions carry no client id; only connections approved for an assistant do.
  IF claims IS NULL OR (coalesce(claims ->> 'client_id', '') = '' AND coalesce(claims ->> 'azp', '') = '') THEN
    RETURN;
  END IF;
  IF method IN ('GET', 'HEAD') AND path IN ('/ritora_trips', '/ritora_vehicles', '/ritora_trip_deletions') THEN
    RETURN;
  END IF;
  IF method = 'POST' AND path = '/rpc/ritora_mileage_report_for' THEN
    RETURN;
  END IF;
  RAISE EXCEPTION 'Assistant connections may only read trips, vehicles and reports.' USING ERRCODE = '42501';
END;
$$;

GRANT EXECUTE ON FUNCTION public.ritora_assistant_gate() TO anon, authenticated, service_role;

ALTER ROLE authenticator SET pgrst.db_pre_request = 'public.ritora_assistant_gate';
NOTIFY pgrst, 'reload config';

-- Location visits are never available to an assistant connection, whatever route reaches the table.
CREATE POLICY "No assistant access to location stays" ON public.ritora_location_stays
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (coalesce(auth.jwt() ->> 'client_id', '') = '')
  WITH CHECK (coalesce(auth.jwt() ->> 'client_id', '') = '');