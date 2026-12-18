CREATE TABLE public.ritora_location_stay_deletions (
  user_id uuid NOT NULL,
  id text NOT NULL,
  deleted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);
GRANT ALL ON public.ritora_location_stay_deletions TO service_role;
ALTER TABLE public.ritora_location_stay_deletions ENABLE ROW LEVEL SECURITY;

-- Removing a stay is final: the id is remembered, so a late retry of an old PUT cannot bring it back.
CREATE FUNCTION public.ritora_location_stay_remember_deletion()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.ritora_location_stay_deletions (user_id, id) VALUES (OLD.user_id, OLD.id)
  ON CONFLICT (user_id, id) DO NOTHING;
  RETURN OLD;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_location_stay_remember_deletion() FROM public, anon, authenticated;

CREATE TRIGGER ritora_location_stays_remember_deletion AFTER DELETE ON public.ritora_location_stays
  FOR EACH ROW EXECUTE FUNCTION public.ritora_location_stay_remember_deletion();

CREATE OR REPLACE FUNCTION public.ritora_location_stay_guard()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF EXISTS (SELECT 1 FROM public.ritora_location_stay_deletions d WHERE d.user_id = NEW.user_id AND d.id = NEW.id) THEN
      RETURN NULL;
    END IF;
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