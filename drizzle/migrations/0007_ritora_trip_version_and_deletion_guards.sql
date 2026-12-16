CREATE TABLE public.ritora_deleted_accounts (
  user_id uuid PRIMARY KEY,
  deleted_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.ritora_deleted_accounts TO service_role;
ALTER TABLE public.ritora_deleted_accounts ENABLE ROW LEVEL SECURITY;

-- An account that is being removed can no longer store anything.
CREATE FUNCTION public.ritora_block_deleted_account()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.ritora_deleted_accounts d WHERE d.user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'account is deleted' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_block_deleted_account() FROM public, anon, authenticated;

CREATE TRIGGER ritora_vehicles_block_deleted BEFORE INSERT OR UPDATE ON public.ritora_vehicles
  FOR EACH ROW EXECUTE FUNCTION public.ritora_block_deleted_account();
CREATE TRIGGER ritora_customers_block_deleted BEFORE INSERT OR UPDATE ON public.ritora_customers
  FOR EACH ROW EXECUTE FUNCTION public.ritora_block_deleted_account();
CREATE TRIGGER ritora_projects_block_deleted BEFORE INSERT OR UPDATE ON public.ritora_projects
  FOR EACH ROW EXECUTE FUNCTION public.ritora_block_deleted_account();
CREATE TRIGGER ritora_trips_block_deleted BEFORE INSERT OR UPDATE ON public.ritora_trips
  FOR EACH ROW EXECUTE FUNCTION public.ritora_block_deleted_account();

-- A trip starts at version 1 and every change must move it exactly one version forward.
CREATE FUNCTION public.ritora_trip_version_guard()
RETURNS trigger
LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.version := 1;
    NEW.created_at := now();
    NEW.updated_at := now();
    RETURN NEW;
  END IF;
  IF NEW.version IS DISTINCT FROM OLD.version + 1 THEN
    RAISE EXCEPTION 'version_conflict: a trip update must advance the version by one' USING ERRCODE = '40001';
  END IF;
  IF NEW.id IS DISTINCT FROM OLD.id OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'a trip cannot change its id or owner' USING ERRCODE = '42501';
  END IF;
  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_trip_version_guard() FROM public, anon, authenticated;

CREATE TRIGGER ritora_trips_version_guard BEFORE INSERT OR UPDATE ON public.ritora_trips
  FOR EACH ROW EXECUTE FUNCTION public.ritora_trip_version_guard();