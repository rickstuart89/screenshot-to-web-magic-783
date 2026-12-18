CREATE TABLE public.ritora_location_stays (
  user_id uuid NOT NULL,
  id text NOT NULL CHECK (char_length(id) BETWEEN 1 AND 100),
  trip_id text NOT NULL,
  arrived_at timestamptz NOT NULL,
  departed_at timestamptz,
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  address text CHECK (address IS NULL OR char_length(address) <= 1000),
  detection_method text CHECK (detection_method IS NULL OR char_length(detection_method) <= 100),
  client_updated_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  CONSTRAINT ritora_location_stays_trip_fk FOREIGN KEY (user_id, trip_id) REFERENCES public.ritora_trips (user_id, id) ON DELETE CASCADE,
  CONSTRAINT ritora_location_stays_departure_after_arrival CHECK (departed_at IS NULL OR departed_at >= arrived_at)
);

CREATE INDEX ritora_location_stays_trip_idx ON public.ritora_location_stays (user_id, trip_id, arrived_at);
CREATE INDEX ritora_location_stays_arrived_idx ON public.ritora_location_stays (user_id, arrived_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ritora_location_stays TO authenticated;
GRANT ALL ON public.ritora_location_stays TO service_role;

ALTER TABLE public.ritora_location_stays ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their location stays" ON public.ritora_location_stays
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

CREATE TRIGGER ritora_location_stays_block_deleted BEFORE INSERT OR UPDATE ON public.ritora_location_stays
  FOR EACH ROW EXECUTE FUNCTION public.ritora_block_deleted_account();

-- A stay keeps its trip, and an older copy from the phone never replaces a newer one:
-- a late retry of "arrived, not yet left" must not reopen a stay that already has a departure.
CREATE FUNCTION public.ritora_location_stay_guard()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
    NEW.updated_at := now();
    RETURN NEW;
  END IF;
  IF NEW.user_id <> OLD.user_id OR NEW.id <> OLD.id OR NEW.trip_id <> OLD.trip_id THEN
    RAISE EXCEPTION 'location stay belongs to another trip' USING ERRCODE = '23514';
  END IF;
  IF NEW.client_updated_at < OLD.client_updated_at THEN
    RETURN NULL;
  END IF;
  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_location_stay_guard() FROM public, anon, authenticated;

CREATE TRIGGER ritora_location_stays_guard BEFORE INSERT OR UPDATE ON public.ritora_location_stays
  FOR EACH ROW EXECUTE FUNCTION public.ritora_location_stay_guard();