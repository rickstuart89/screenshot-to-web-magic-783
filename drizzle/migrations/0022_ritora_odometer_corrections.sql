CREATE TABLE public.ritora_odometer_corrections (
  user_id uuid NOT NULL,
  id text NOT NULL CHECK (char_length(id) BETWEEN 1 AND 100),
  vehicle_id text NOT NULL,
  recorded_at timestamptz NOT NULL,
  previous_reading_kilometers double precision CHECK (previous_reading_kilometers IS NULL OR previous_reading_kilometers >= 0),
  reading_kilometers double precision NOT NULL CHECK (reading_kilometers >= 0),
  source text NOT NULL DEFAULT 'Manual correction' CHECK (char_length(source) <= 100),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 2000),
  client_updated_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  CONSTRAINT ritora_odometer_corrections_vehicle_fk FOREIGN KEY (user_id, vehicle_id) REFERENCES public.ritora_vehicles (user_id, id) ON DELETE CASCADE
);

CREATE INDEX ritora_odometer_corrections_vehicle_idx ON public.ritora_odometer_corrections (user_id, vehicle_id, recorded_at, id);
CREATE INDEX ritora_odometer_corrections_recorded_idx ON public.ritora_odometer_corrections (user_id, recorded_at, id);

-- No DELETE grant: removing goes through ritora_delete_odometer_correction, which also remembers the id.
GRANT SELECT, INSERT, UPDATE ON public.ritora_odometer_corrections TO authenticated;
GRANT ALL ON public.ritora_odometer_corrections TO service_role;

ALTER TABLE public.ritora_odometer_corrections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners read their odometer corrections" ON public.ritora_odometer_corrections
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners add their odometer corrections" ON public.ritora_odometer_corrections
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners update their odometer corrections" ON public.ritora_odometer_corrections
  FOR UPDATE TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

CREATE TABLE public.ritora_odometer_correction_deletions (
  user_id uuid NOT NULL,
  id text NOT NULL,
  vehicle_id text NOT NULL,
  deleted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (user_id, id)
);
CREATE INDEX ritora_odometer_correction_deletions_feed_idx ON public.ritora_odometer_correction_deletions (user_id, deleted_at, id);
GRANT SELECT ON public.ritora_odometer_correction_deletions TO authenticated;
GRANT ALL ON public.ritora_odometer_correction_deletions TO service_role;
ALTER TABLE public.ritora_odometer_correction_deletions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their removed odometer corrections" ON public.ritora_odometer_correction_deletions
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

CREATE TRIGGER ritora_odometer_corrections_block_deleted BEFORE INSERT OR UPDATE ON public.ritora_odometer_corrections
  FOR EACH ROW EXECUTE FUNCTION public.ritora_block_deleted_account();

-- A correction keeps its vehicle, a removed one never comes back, and an older copy never replaces a newer one.
CREATE FUNCTION public.ritora_odometer_correction_guard()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('odometer:' || NEW.user_id::text || ':' || NEW.id, 0));
    IF EXISTS (SELECT 1 FROM public.ritora_odometer_correction_deletions d WHERE d.user_id = NEW.user_id AND d.id = NEW.id) THEN
      RETURN NULL;
    END IF;
    NEW.created_at := now();
    NEW.updated_at := now();
    RETURN NEW;
  END IF;
  IF NEW.user_id <> OLD.user_id OR NEW.id <> OLD.id OR NEW.vehicle_id <> OLD.vehicle_id THEN
    RAISE EXCEPTION 'odometer correction belongs to another vehicle' USING ERRCODE = '23514';
  END IF;
  IF NEW.client_updated_at < OLD.client_updated_at THEN
    RETURN NULL;
  END IF;
  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_odometer_correction_guard() FROM public, anon, authenticated;

CREATE TRIGGER ritora_odometer_corrections_guard BEFORE INSERT OR UPDATE ON public.ritora_odometer_corrections
  FOR EACH ROW EXECUTE FUNCTION public.ritora_odometer_correction_guard();

-- Removing is final however the row was removed, also when its vehicle goes.
CREATE FUNCTION public.ritora_odometer_correction_remember_deletion()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.ritora_odometer_correction_deletions (user_id, id, vehicle_id, deleted_at)
  VALUES (OLD.user_id, OLD.id, OLD.vehicle_id, clock_timestamp())
  ON CONFLICT (user_id, id) DO NOTHING;
  RETURN OLD;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_odometer_correction_remember_deletion() FROM public, anon, authenticated;

CREATE TRIGGER ritora_odometer_corrections_remember_deletion AFTER DELETE ON public.ritora_odometer_corrections
  FOR EACH ROW EXECUTE FUNCTION public.ritora_odometer_correction_remember_deletion();

-- Removes the caller's own correction and remembers the id, also when the correction never reached the server.
CREATE FUNCTION public.ritora_delete_odometer_correction(p_vehicle_id text, p_id text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501';
  END IF;
  IF p_id IS NULL OR length(p_id) = 0 OR length(p_id) > 100 OR p_vehicle_id IS NULL OR length(p_vehicle_id) = 0 OR length(p_vehicle_id) > 100 THEN
    RAISE EXCEPTION 'invalid id' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (SELECT 1 FROM public.ritora_deleted_accounts d WHERE d.user_id = v_user) THEN
    RAISE EXCEPTION 'account is deleted' USING ERRCODE = '42501';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('odometer:' || v_user::text || ':' || p_id, 0));
  IF EXISTS (SELECT 1 FROM public.ritora_odometer_corrections c WHERE c.user_id = v_user AND c.id = p_id AND c.vehicle_id <> p_vehicle_id) THEN
    RAISE EXCEPTION 'odometer correction belongs to another vehicle' USING ERRCODE = '23514';
  END IF;
  INSERT INTO public.ritora_odometer_correction_deletions (user_id, id, vehicle_id, deleted_at)
  VALUES (v_user, p_id, p_vehicle_id, clock_timestamp())
  ON CONFLICT (user_id, id) DO NOTHING;
  DELETE FROM public.ritora_odometer_corrections WHERE user_id = v_user AND id = p_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_delete_odometer_correction(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ritora_delete_odometer_correction(text, text) TO authenticated;