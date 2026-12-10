CREATE OR REPLACE FUNCTION public.validate_trip() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.vehicles v WHERE v.id = NEW.vehicle_id AND v.tenant_id = NEW.tenant_id) THEN
    RAISE EXCEPTION 'Voertuig hoort niet bij deze administratie.' USING ERRCODE = '23514';
  END IF;
  IF NEW.end_at IS NOT NULL THEN
    NEW.duration_seconds := greatest(0, extract(epoch FROM NEW.end_at - NEW.start_at)::integer - NEW.paused_seconds);
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF OLD.deleted_at IS NOT NULL THEN RAISE EXCEPTION 'Een verwijderde rit kan niet worden gewijzigd.' USING ERRCODE = '23514'; END IF;
    IF NEW.category IS DISTINCT FROM OLD.category AND NEW.classification = OLD.classification THEN
      NEW.classification := CASE NEW.category WHEN 'business' THEN 'business' ELSE 'private' END;
    ELSIF NEW.classification IS DISTINCT FROM OLD.classification AND NEW.category = OLD.category THEN
      NEW.category := CASE NEW.classification WHEN 'private' THEN 'private' ELSE 'business' END;
    END IF;
    IF OLD.status = 'completed' AND coalesce(current_setting('ritora.reason', true), '') = '' AND (
      NEW.start_at, NEW.end_at, NEW.start_odometer, NEW.end_odometer, NEW.distance, NEW.start_location, NEW.end_location, NEW.vehicle_id, NEW.private_detour_km, NEW.deleted_at
    ) IS DISTINCT FROM (
      OLD.start_at, OLD.end_at, OLD.start_odometer, OLD.end_odometer, OLD.distance, OLD.start_location, OLD.end_location, OLD.vehicle_id, OLD.private_detour_km, OLD.deleted_at
    ) THEN
      RAISE EXCEPTION 'Geef een correctiereden op voor het wijzigen van een afgeronde rit.' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END $$;