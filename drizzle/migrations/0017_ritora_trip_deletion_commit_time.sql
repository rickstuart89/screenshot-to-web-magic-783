ALTER TABLE public.ritora_trip_deletions ALTER COLUMN deleted_at SET DEFAULT clock_timestamp();

CREATE OR REPLACE FUNCTION public.ritora_delete_trip(p_trip_id text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501';
  END IF;
  IF p_trip_id IS NULL OR length(p_trip_id) = 0 OR length(p_trip_id) > 100 THEN
    RAISE EXCEPTION 'invalid trip id' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (SELECT 1 FROM public.ritora_deleted_accounts d WHERE d.user_id = v_user) THEN
    RAISE EXCEPTION 'account is deleted' USING ERRCODE = '42501';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(v_user::text || ':' || p_trip_id, 0));
  -- Stamped after the lock, so the time in the feed is as close to the commit as it can be.
  INSERT INTO public.ritora_trip_deletions (user_id, id, deleted_at) VALUES (v_user, p_trip_id, clock_timestamp())
  ON CONFLICT (user_id, id) DO NOTHING;
  DELETE FROM public.ritora_trips WHERE user_id = v_user AND id = p_trip_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_delete_trip(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ritora_delete_trip(text) TO authenticated;