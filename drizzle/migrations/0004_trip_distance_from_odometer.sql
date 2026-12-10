CREATE FUNCTION public.trip_distance_from_odometer() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.distance_source IN ('odometer','vehicle') AND NEW.start_odometer IS NOT NULL AND NEW.end_odometer IS NOT NULL THEN
    NEW.distance := NEW.end_odometer - NEW.start_odometer;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trips_distance_from_odometer BEFORE INSERT OR UPDATE ON public.trips FOR EACH ROW EXECUTE FUNCTION public.trip_distance_from_odometer();