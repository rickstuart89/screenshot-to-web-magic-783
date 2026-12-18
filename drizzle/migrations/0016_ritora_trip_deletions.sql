CREATE TABLE public.ritora_trip_deletions (
  user_id uuid NOT NULL,
  id text NOT NULL,
  deleted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);
CREATE INDEX ritora_trip_deletions_feed_idx ON public.ritora_trip_deletions (user_id, deleted_at, id);
GRANT SELECT ON public.ritora_trip_deletions TO authenticated;
GRANT ALL ON public.ritora_trip_deletions TO service_role;
ALTER TABLE public.ritora_trip_deletions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their removed trips" ON public.ritora_trip_deletions FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Removing a trip is final: the id is remembered however the row was removed.
CREATE FUNCTION public.ritora_trip_remember_deletion()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.ritora_trip_deletions (user_id, id) VALUES (OLD.user_id, OLD.id)
  ON CONFLICT (user_id, id) DO NOTHING;
  RETURN OLD;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_trip_remember_deletion() FROM public, anon, authenticated;

CREATE TRIGGER ritora_trips_remember_deletion AFTER DELETE ON public.ritora_trips
  FOR EACH ROW EXECUTE FUNCTION public.ritora_trip_remember_deletion();

-- A removed trip can never be stored again, so a late upload from an offline queue cannot restore it.
CREATE FUNCTION public.ritora_trip_deleted_guard()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.user_id::text || ':' || NEW.id, 0));
  IF EXISTS (SELECT 1 FROM public.ritora_trip_deletions d WHERE d.user_id = NEW.user_id AND d.id = NEW.id) THEN
    RAISE EXCEPTION 'trip is deleted' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_trip_deleted_guard() FROM public, anon, authenticated;

CREATE TRIGGER ritora_trips_deleted_guard BEFORE INSERT ON public.ritora_trips
  FOR EACH ROW EXECUTE FUNCTION public.ritora_trip_deleted_guard();

-- Removes the caller's own trip and remembers the id, also when the trip never reached the server.
CREATE FUNCTION public.ritora_delete_trip(p_trip_id text)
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
  INSERT INTO public.ritora_trip_deletions (user_id, id) VALUES (v_user, p_trip_id)
  ON CONFLICT (user_id, id) DO NOTHING;
  DELETE FROM public.ritora_trips WHERE user_id = v_user AND id = p_trip_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_delete_trip(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ritora_delete_trip(text) TO authenticated;