CREATE TYPE public.tenant_role AS ENUM ('OWNER','EDITOR','VIEWER');

CREATE TABLE public.tenants (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 200), created_by uuid NOT NULL DEFAULT auth.uid(), created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.tenant_members (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE, user_id uuid NOT NULL, role public.tenant_role NOT NULL DEFAULT 'VIEWER', created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (tenant_id, user_id));
CREATE INDEX tenant_members_user ON public.tenant_members(user_id, tenant_id);
GRANT SELECT ON public.tenants, public.tenant_members TO authenticated;
GRANT UPDATE (name) ON public.tenants TO authenticated;
GRANT ALL ON public.tenants, public.tenant_members TO service_role;
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_members ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.user_tenant_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid() $$;
CREATE FUNCTION public.user_writable_tenant_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid() AND role IN ('OWNER','EDITOR') $$;
CREATE FUNCTION public.user_owned_tenant_ids() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid() AND role = 'OWNER' $$;
CREATE FUNCTION public.default_tenant_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid() ORDER BY created_at LIMIT 1 $$;
REVOKE EXECUTE ON FUNCTION public.user_tenant_ids(), public.user_writable_tenant_ids(), public.user_owned_tenant_ids(), public.default_tenant_id() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_tenant_ids(), public.user_writable_tenant_ids(), public.user_owned_tenant_ids(), public.default_tenant_id() TO authenticated, service_role;

CREATE POLICY tenant_read ON public.tenants FOR SELECT TO authenticated USING (id IN (SELECT public.user_tenant_ids()));
CREATE POLICY tenant_owner_update ON public.tenants FOR UPDATE TO authenticated USING (id IN (SELECT public.user_owned_tenant_ids())) WITH CHECK (id IN (SELECT public.user_owned_tenant_ids()));
CREATE POLICY member_read ON public.tenant_members FOR SELECT TO authenticated USING (tenant_id IN (SELECT public.user_tenant_ids()));

CREATE FUNCTION public.keep_one_owner() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF OLD.role = 'OWNER' AND (TG_OP = 'DELETE' OR NEW.role <> 'OWNER') AND NOT EXISTS (SELECT 1 FROM public.tenant_members m WHERE m.tenant_id = OLD.tenant_id AND m.role = 'OWNER' AND m.id <> OLD.id) THEN
    IF TG_OP = 'DELETE' AND NOT EXISTS (SELECT 1 FROM public.tenants t WHERE t.id = OLD.tenant_id) THEN RETURN OLD; END IF;
    RAISE EXCEPTION 'Een bedrijf heeft minstens één OWNER nodig.';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END $$;
CREATE TRIGGER tenant_members_keep_owner BEFORE UPDATE OR DELETE ON public.tenant_members FOR EACH ROW EXECUTE FUNCTION public.keep_one_owner();

CREATE FUNCTION public.create_tenant(p_name text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Niet aangemeld.' USING ERRCODE = '42501'; END IF;
  INSERT INTO public.tenants(name, created_by) VALUES (trim(p_name), auth.uid()) RETURNING id INTO v_id;
  INSERT INTO public.tenant_members(tenant_id, user_id, role) VALUES (v_id, auth.uid(), 'OWNER');
  RETURN v_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.create_tenant(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_tenant(text) TO authenticated;

INSERT INTO public.tenants(name, created_by)
SELECT 'Mijn administratie', u FROM (SELECT user_id u FROM public.vehicles UNION SELECT user_id FROM public.trips UNION SELECT user_id FROM public.projects UNION SELECT user_id FROM public.work_entries) s;
INSERT INTO public.tenant_members(tenant_id, user_id, role) SELECT id, created_by, 'OWNER' FROM public.tenants;

CREATE SEQUENCE public.ritora_change_seq;
GRANT USAGE ON SEQUENCE public.ritora_change_seq TO service_role;

-- Vehicles
ALTER TABLE public.vehicles
  ADD COLUMN tenant_id uuid REFERENCES public.tenants(id),
  ADD COLUMN brand text NOT NULL DEFAULT '',
  ADD COLUMN model text NOT NULL DEFAULT '',
  ADD COLUMN start_odometer numeric NOT NULL DEFAULT 0 CHECK (start_odometer >= 0),
  ADD COLUMN usage_start date,
  ADD COLUMN usage_end date,
  ADD COLUMN revision integer NOT NULL DEFAULT 1,
  ADD COLUMN change_seq bigint NOT NULL DEFAULT nextval('public.ritora_change_seq'),
  ADD COLUMN archived_at timestamptz,
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now(),
  ADD CONSTRAINT vehicles_usage_period CHECK (usage_end IS NULL OR usage_start IS NULL OR usage_end >= usage_start);
UPDATE public.vehicles v SET tenant_id = t.id, start_odometer = v.odometer FROM public.tenants t WHERE t.created_by = v.user_id;
ALTER TABLE public.vehicles ALTER COLUMN tenant_id SET NOT NULL, ALTER COLUMN tenant_id SET DEFAULT public.default_tenant_id();
CREATE INDEX vehicles_tenant_changes ON public.vehicles(tenant_id, change_seq);

-- Trips
ALTER TABLE public.trips DROP CONSTRAINT trips_vehicle_id_user_id_fkey;
ALTER TABLE public.trips DROP CONSTRAINT trips_source_check;
ALTER TABLE public.trips ADD CONSTRAINT trips_source_check CHECK (source IN ('manual','gps','app'));
ALTER TABLE public.trips
  ADD COLUMN tenant_id uuid REFERENCES public.tenants(id),
  ADD COLUMN classification text NOT NULL DEFAULT 'unclassified' CHECK (classification IN ('unclassified','business','private','mixed')),
  ADD COLUMN business_purpose text NOT NULL DEFAULT '',
  ADD COLUMN private_detour_km numeric NOT NULL DEFAULT 0 CHECK (private_detour_km >= 0),
  ADD COLUMN distance_source text NOT NULL DEFAULT 'manual' CHECK (distance_source IN ('manual','odometer','gps','vehicle')),
  ADD COLUMN revision integer NOT NULL DEFAULT 1,
  ADD COLUMN change_seq bigint NOT NULL DEFAULT nextval('public.ritora_change_seq'),
  ADD COLUMN device_id uuid,
  ADD COLUMN deleted_at timestamptz,
  ADD COLUMN updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.trips ADD CONSTRAINT trips_vehicle_fk FOREIGN KEY (vehicle_id) REFERENCES public.vehicles(id);
UPDATE public.trips r SET tenant_id = t.id,
  classification = CASE r.category WHEN 'business' THEN 'business' ELSE 'private' END,
  distance_source = CASE WHEN r.source = 'gps' THEN 'gps' WHEN r.start_odometer IS NOT NULL AND r.end_odometer IS NOT NULL THEN 'odometer' ELSE 'manual' END
FROM public.tenants t WHERE t.created_by = r.user_id;
ALTER TABLE public.trips ALTER COLUMN tenant_id SET NOT NULL, ALTER COLUMN tenant_id SET DEFAULT public.default_tenant_id();
CREATE INDEX trips_tenant_changes ON public.trips(tenant_id, change_seq);
CREATE INDEX trips_tenant_start ON public.trips(tenant_id, start_at DESC);

DROP POLICY owner_records ON public.vehicles;
DROP POLICY owner_records ON public.trips;
REVOKE DELETE ON public.vehicles, public.trips FROM authenticated;
CREATE POLICY tenant_read ON public.vehicles FOR SELECT TO authenticated USING (tenant_id IN (SELECT public.user_tenant_ids()));
CREATE POLICY tenant_insert ON public.vehicles FOR INSERT TO authenticated WITH CHECK (tenant_id IN (SELECT public.user_writable_tenant_ids()));
CREATE POLICY tenant_update ON public.vehicles FOR UPDATE TO authenticated USING (tenant_id IN (SELECT public.user_writable_tenant_ids())) WITH CHECK (tenant_id IN (SELECT public.user_writable_tenant_ids()));
CREATE POLICY tenant_read ON public.trips FOR SELECT TO authenticated USING (tenant_id IN (SELECT public.user_tenant_ids()));
CREATE POLICY tenant_insert ON public.trips FOR INSERT TO authenticated WITH CHECK (tenant_id IN (SELECT public.user_writable_tenant_ids()));
CREATE POLICY tenant_update ON public.trips FOR UPDATE TO authenticated USING (tenant_id IN (SELECT public.user_writable_tenant_ids())) WITH CHECK (tenant_id IN (SELECT public.user_writable_tenant_ids()));

CREATE FUNCTION public.ritora_bump() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  NEW.change_seq := nextval('public.ritora_change_seq');
  NEW.updated_at := now();
  IF TG_OP = 'UPDATE' THEN NEW.revision := OLD.revision + 1; NEW.tenant_id := OLD.tenant_id; ELSE NEW.revision := 1; END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.ritora_bump() FROM public, anon, authenticated;
CREATE TRIGGER vehicles_bump BEFORE INSERT OR UPDATE ON public.vehicles FOR EACH ROW EXECUTE FUNCTION public.ritora_bump();
CREATE TRIGGER trips_bump BEFORE INSERT OR UPDATE ON public.trips FOR EACH ROW EXECUTE FUNCTION public.ritora_bump();

CREATE FUNCTION public.ritora_no_delete() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN RAISE EXCEPTION 'Registraties worden niet definitief verwijderd; archiveer ze.'; END $$;
CREATE TRIGGER vehicles_no_delete BEFORE DELETE ON public.vehicles FOR EACH ROW EXECUTE FUNCTION public.ritora_no_delete();
CREATE TRIGGER trips_no_delete BEFORE DELETE ON public.trips FOR EACH ROW EXECUTE FUNCTION public.ritora_no_delete();

CREATE FUNCTION public.validate_trip() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.vehicles v WHERE v.id = NEW.vehicle_id AND v.tenant_id = NEW.tenant_id) THEN
    RAISE EXCEPTION 'Voertuig hoort niet bij deze administratie.' USING ERRCODE = '23514';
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
CREATE TRIGGER trips_validate BEFORE INSERT OR UPDATE ON public.trips FOR EACH ROW EXECUTE FUNCTION public.validate_trip();

-- Trip audit events (append-only)
CREATE TABLE public.trip_audit_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.tenants(id), trip_id uuid NOT NULL, action text NOT NULL, before_data jsonb, after_data jsonb, actor_user_id uuid, actor_device_id uuid, reason text, mutation_id uuid, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX trip_audit_tenant ON public.trip_audit_events(tenant_id, trip_id, created_at DESC);
GRANT SELECT ON public.trip_audit_events TO authenticated; GRANT SELECT, INSERT ON public.trip_audit_events TO service_role;
ALTER TABLE public.trip_audit_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_read ON public.trip_audit_events FOR SELECT TO authenticated USING (tenant_id IN (SELECT public.user_tenant_ids()));
CREATE TRIGGER trip_audit_immutable BEFORE UPDATE OR DELETE ON public.trip_audit_events FOR EACH ROW EXECUTE FUNCTION public.ritora_no_delete();

CREATE FUNCTION public.record_trip_audit_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.trip_audit_events(tenant_id, trip_id, action, before_data, after_data, actor_user_id, actor_device_id, reason, mutation_id)
  VALUES (NEW.tenant_id, NEW.id,
    CASE WHEN TG_OP = 'INSERT' THEN 'create' WHEN NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN 'delete' ELSE 'update' END,
    CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) END, to_jsonb(NEW),
    coalesce(auth.uid(), nullif(current_setting('ritora.actor_id', true), '')::uuid),
    nullif(current_setting('ritora.device_id', true), '')::uuid,
    nullif(current_setting('ritora.reason', true), ''),
    nullif(current_setting('ritora.mutation_id', true), '')::uuid);
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.record_trip_audit_event() FROM public, anon, authenticated;
CREATE TRIGGER trips_audit_events AFTER INSERT OR UPDATE ON public.trips FOR EACH ROW EXECUTE FUNCTION public.record_trip_audit_event();

-- Devices
CREATE TABLE public.devices (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.tenants(id), vehicle_id uuid REFERENCES public.vehicles(id), name text NOT NULL, platform text NOT NULL DEFAULT 'android-automotive', install_id text NOT NULL, credential_hash text NOT NULL UNIQUE, credential_prefix text NOT NULL, status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','revoked')), approved_by uuid, created_at timestamptz NOT NULL DEFAULT now(), last_seen_at timestamptz, rotated_at timestamptz, revoked_at timestamptz, revoked_by uuid);
CREATE INDEX devices_tenant ON public.devices(tenant_id, created_at DESC);
CREATE INDEX devices_vehicle ON public.devices(vehicle_id);
GRANT SELECT (id, tenant_id, vehicle_id, name, platform, credential_prefix, status, approved_by, created_at, last_seen_at, rotated_at, revoked_at) ON public.devices TO authenticated;
GRANT ALL ON public.devices TO service_role;
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_read ON public.devices FOR SELECT TO authenticated USING (tenant_id IN (SELECT public.user_tenant_ids()));

-- Pairing challenges (server only)
CREATE TABLE public.pairing_challenges (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), challenge_hash text NOT NULL UNIQUE, manual_code_hash text NOT NULL UNIQUE, poll_secret_hash text NOT NULL, device_name text NOT NULL, platform text NOT NULL, install_id text NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','confirmed','rejected')), tenant_id uuid REFERENCES public.tenants(id), vehicle_id uuid REFERENCES public.vehicles(id), approved_by uuid, approved_at timestamptz, confirmed_at timestamptz, device_id uuid REFERENCES public.devices(id), failed_attempts integer NOT NULL DEFAULT 0, expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX pairing_tenant ON public.pairing_challenges(tenant_id);
CREATE INDEX pairing_vehicle ON public.pairing_challenges(vehicle_id);
CREATE INDEX pairing_device ON public.pairing_challenges(device_id);
CREATE INDEX pairing_install ON public.pairing_challenges(install_id, created_at DESC);
GRANT ALL ON public.pairing_challenges TO service_role;
ALTER TABLE public.pairing_challenges ENABLE ROW LEVEL SECURITY;

-- Sync mutations
CREATE TABLE public.sync_mutations (id uuid PRIMARY KEY, tenant_id uuid NOT NULL REFERENCES public.tenants(id), idempotency_key text NOT NULL, actor_user_id uuid, device_id uuid, entity text NOT NULL, entity_id uuid, op text NOT NULL, base_revision integer, outcome text NOT NULL, result jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (tenant_id, idempotency_key));
GRANT SELECT ON public.sync_mutations TO authenticated; GRANT ALL ON public.sync_mutations TO service_role;
ALTER TABLE public.sync_mutations ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_read ON public.sync_mutations FOR SELECT TO authenticated USING (tenant_id IN (SELECT public.user_tenant_ids()));

-- Export jobs
CREATE TABLE public.export_jobs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id uuid NOT NULL REFERENCES public.tenants(id), requested_by uuid, requested_by_device uuid REFERENCES public.devices(id), format text NOT NULL CHECK (format IN ('pdf','csv')), period_from date NOT NULL, period_to date NOT NULL, vehicle_ids uuid[] NOT NULL, recipient_email text NOT NULL, status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','processing','ready','failed')), email_status text NOT NULL DEFAULT 'not_sent', file_path text, error text, summary jsonb, created_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz, CHECK (period_to >= period_from));
CREATE INDEX export_jobs_tenant ON public.export_jobs(tenant_id, created_at DESC);
CREATE INDEX export_jobs_device ON public.export_jobs(requested_by_device);
GRANT SELECT ON public.export_jobs TO authenticated; GRANT ALL ON public.export_jobs TO service_role;
ALTER TABLE public.export_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_read ON public.export_jobs FOR SELECT TO authenticated USING (tenant_id IN (SELECT public.user_tenant_ids()));

-- Shared mutation engine: idempotency + revision conflicts + audit context
CREATE FUNCTION public._apply_mutation(p_tenant uuid, p_actor uuid, p_device uuid, p_key text, p_mutation_id uuid, p_entity text, p_op text, p_id uuid, p_base_revision integer, p_data jsonb, p_reason text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_prev jsonb; v_rev integer; v_row jsonb; v_outcome text := 'applied'; v_id uuid := coalesce(p_id, gen_random_uuid()); v_owner uuid; v_result jsonb; v_d jsonb := coalesce(p_data, '{}'::jsonb);
BEGIN
  IF p_key IS NULL OR length(p_key) NOT BETWEEN 8 AND 200 THEN RAISE EXCEPTION 'Ongeldige idempotency key.' USING ERRCODE = '22023'; END IF;
  IF p_entity NOT IN ('trip','vehicle') OR p_op NOT IN ('create','update','delete') THEN RAISE EXCEPTION 'Ongeldige mutatie.' USING ERRCODE = '22023'; END IF;
  SELECT result INTO v_prev FROM public.sync_mutations WHERE tenant_id = p_tenant AND idempotency_key = p_key;
  IF FOUND THEN RETURN v_prev || jsonb_build_object('replayed', true); END IF;
  IF p_op <> 'create' AND (p_id IS NULL OR p_base_revision IS NULL) THEN RAISE EXCEPTION 'id en base_revision zijn verplicht.' USING ERRCODE = '22023'; END IF;
  IF p_op = 'delete' AND coalesce(trim(p_reason), '') = '' THEN RAISE EXCEPTION 'Geef een reden op.' USING ERRCODE = '23514'; END IF;
  PERFORM set_config('ritora.reason', coalesce(p_reason, ''), true);
  PERFORM set_config('ritora.device_id', coalesce(p_device::text, ''), true);
  PERFORM set_config('ritora.actor_id', coalesce(p_actor::text, ''), true);
  PERFORM set_config('ritora.mutation_id', p_mutation_id::text, true);

  IF p_entity = 'trip' THEN
    IF p_op = 'create' THEN
      SELECT created_by INTO v_owner FROM public.tenants WHERE id = p_tenant;
      INSERT INTO public.trips AS t (id, tenant_id, user_id, vehicle_id, start_at, end_at, start_location, end_location, start_odometer, end_odometer, distance, distance_source, classification, category, business_purpose, private_detour_km, notes, status, source, duration_seconds, device_id, project_id)
      VALUES (v_id, p_tenant, coalesce(p_actor, v_owner), (v_d->>'vehicle_id')::uuid, (v_d->>'start_at')::timestamptz, nullif(v_d->>'end_at','')::timestamptz,
        coalesce(v_d->>'start_location',''), coalesce(v_d->>'end_location',''), nullif(v_d->>'start_odometer','')::numeric, nullif(v_d->>'end_odometer','')::numeric,
        coalesce(nullif(v_d->>'distance','')::numeric, CASE WHEN v_d->>'end_odometer' IS NOT NULL AND v_d->>'start_odometer' IS NOT NULL THEN (v_d->>'end_odometer')::numeric - (v_d->>'start_odometer')::numeric ELSE 0 END),
        coalesce(v_d->>'distance_source', 'manual'), coalesce(v_d->>'classification', 'unclassified'),
        CASE coalesce(v_d->>'classification','unclassified') WHEN 'private' THEN 'private' ELSE 'business' END,
        coalesce(v_d->>'business_purpose',''), coalesce(nullif(v_d->>'private_detour_km','')::numeric, 0), coalesce(v_d->>'notes',''),
        CASE WHEN nullif(v_d->>'end_at','') IS NULL THEN 'active' ELSE 'completed' END,
        CASE WHEN p_device IS NOT NULL THEN 'app' WHEN v_d->>'distance_source' = 'gps' THEN 'gps' ELSE 'manual' END,
        CASE WHEN nullif(v_d->>'end_at','') IS NULL THEN 0 ELSE greatest(0, extract(epoch FROM (v_d->>'end_at')::timestamptz - (v_d->>'start_at')::timestamptz)::integer) END,
        p_device, CASE WHEN p_actor IS NOT NULL THEN nullif(v_d->>'project_id','')::uuid END)
      RETURNING to_jsonb(t) INTO v_row;
    ELSE
      SELECT revision INTO v_rev FROM public.trips WHERE id = p_id AND tenant_id = p_tenant FOR UPDATE;
      IF NOT FOUND THEN v_outcome := 'not_found';
      ELSIF v_rev <> p_base_revision THEN v_outcome := 'conflict'; SELECT to_jsonb(t) INTO v_row FROM public.trips t WHERE id = p_id;
      ELSIF p_op = 'delete' THEN UPDATE public.trips t SET deleted_at = now() WHERE id = p_id RETURNING to_jsonb(t) INTO v_row;
      ELSE
        UPDATE public.trips t SET
          vehicle_id = CASE WHEN v_d ? 'vehicle_id' THEN (v_d->>'vehicle_id')::uuid ELSE t.vehicle_id END,
          start_at = CASE WHEN v_d ? 'start_at' THEN (v_d->>'start_at')::timestamptz ELSE t.start_at END,
          end_at = CASE WHEN v_d ? 'end_at' THEN nullif(v_d->>'end_at','')::timestamptz ELSE t.end_at END,
          start_location = CASE WHEN v_d ? 'start_location' THEN coalesce(v_d->>'start_location','') ELSE t.start_location END,
          end_location = CASE WHEN v_d ? 'end_location' THEN coalesce(v_d->>'end_location','') ELSE t.end_location END,
          start_odometer = CASE WHEN v_d ? 'start_odometer' THEN nullif(v_d->>'start_odometer','')::numeric ELSE t.start_odometer END,
          end_odometer = CASE WHEN v_d ? 'end_odometer' THEN nullif(v_d->>'end_odometer','')::numeric ELSE t.end_odometer END,
          distance = CASE WHEN v_d ? 'distance' THEN (v_d->>'distance')::numeric ELSE t.distance END,
          distance_source = CASE WHEN v_d ? 'distance_source' THEN v_d->>'distance_source' ELSE t.distance_source END,
          classification = CASE WHEN v_d ? 'classification' THEN v_d->>'classification' ELSE t.classification END,
          business_purpose = CASE WHEN v_d ? 'business_purpose' THEN coalesce(v_d->>'business_purpose','') ELSE t.business_purpose END,
          private_detour_km = CASE WHEN v_d ? 'private_detour_km' THEN coalesce(nullif(v_d->>'private_detour_km','')::numeric, 0) ELSE t.private_detour_km END,
          notes = CASE WHEN v_d ? 'notes' THEN coalesce(v_d->>'notes','') ELSE t.notes END,
          project_id = CASE WHEN v_d ? 'project_id' AND p_actor IS NOT NULL THEN nullif(v_d->>'project_id','')::uuid ELSE t.project_id END,
          status = CASE WHEN v_d ? 'end_at' AND nullif(v_d->>'end_at','') IS NOT NULL THEN 'completed' ELSE t.status END
        WHERE id = p_id RETURNING to_jsonb(t) INTO v_row;
        IF (v_row->>'end_at') IS NOT NULL THEN
          UPDATE public.trips t SET duration_seconds = greatest(0, extract(epoch FROM t.end_at - t.start_at)::integer - t.paused_seconds), revision = t.revision
          WHERE id = p_id AND duration_seconds IS DISTINCT FROM greatest(0, extract(epoch FROM t.end_at - t.start_at)::integer - t.paused_seconds)
          RETURNING to_jsonb(t) INTO v_row;
          IF v_row IS NULL THEN SELECT to_jsonb(t) INTO v_row FROM public.trips t WHERE id = p_id; END IF;
        END IF;
      END IF;
    END IF;
  ELSE
    IF p_op = 'create' THEN
      SELECT created_by INTO v_owner FROM public.tenants WHERE id = p_tenant;
      INSERT INTO public.vehicles AS v (id, tenant_id, user_id, name, brand, model, registration, vin, fuel, start_odometer, odometer, usage_start, usage_end)
      VALUES (v_id, p_tenant, coalesce(p_actor, v_owner), coalesce(nullif(trim(v_d->>'name'),''), trim(coalesce(v_d->>'brand','') || ' ' || coalesce(v_d->>'model',''))),
        coalesce(v_d->>'brand',''), coalesce(v_d->>'model',''), coalesce(v_d->>'registration',''), coalesce(v_d->>'vin',''), coalesce(v_d->>'fuel','Elektrisch'),
        coalesce(nullif(v_d->>'start_odometer','')::numeric, 0), coalesce(nullif(v_d->>'odometer','')::numeric, nullif(v_d->>'start_odometer','')::numeric, 0),
        nullif(v_d->>'usage_start','')::date, nullif(v_d->>'usage_end','')::date)
      RETURNING to_jsonb(v) INTO v_row;
    ELSE
      SELECT revision INTO v_rev FROM public.vehicles WHERE id = p_id AND tenant_id = p_tenant FOR UPDATE;
      IF NOT FOUND THEN v_outcome := 'not_found';
      ELSIF v_rev <> p_base_revision THEN v_outcome := 'conflict'; SELECT to_jsonb(v) INTO v_row FROM public.vehicles v WHERE id = p_id;
      ELSIF p_op = 'delete' THEN UPDATE public.vehicles v SET archived_at = now() WHERE id = p_id RETURNING to_jsonb(v) INTO v_row;
      ELSE
        UPDATE public.vehicles v SET
          name = CASE WHEN v_d ? 'name' THEN v_d->>'name' ELSE v.name END,
          brand = CASE WHEN v_d ? 'brand' THEN coalesce(v_d->>'brand','') ELSE v.brand END,
          model = CASE WHEN v_d ? 'model' THEN coalesce(v_d->>'model','') ELSE v.model END,
          registration = CASE WHEN v_d ? 'registration' THEN coalesce(v_d->>'registration','') ELSE v.registration END,
          vin = CASE WHEN v_d ? 'vin' THEN coalesce(v_d->>'vin','') ELSE v.vin END,
          fuel = CASE WHEN v_d ? 'fuel' THEN coalesce(v_d->>'fuel','') ELSE v.fuel END,
          start_odometer = CASE WHEN v_d ? 'start_odometer' THEN (v_d->>'start_odometer')::numeric ELSE v.start_odometer END,
          odometer = CASE WHEN v_d ? 'odometer' THEN (v_d->>'odometer')::numeric ELSE v.odometer END,
          usage_start = CASE WHEN v_d ? 'usage_start' THEN nullif(v_d->>'usage_start','')::date ELSE v.usage_start END,
          usage_end = CASE WHEN v_d ? 'usage_end' THEN nullif(v_d->>'usage_end','')::date ELSE v.usage_end END
        WHERE id = p_id RETURNING to_jsonb(v) INTO v_row;
      END IF;
    END IF;
  END IF;

  v_result := jsonb_build_object('status', v_outcome, 'mutation_id', p_mutation_id, 'entity', p_entity, 'id', coalesce(v_row->>'id', p_id::text),
    'revision', (v_row->>'revision')::integer, 'record', v_row);
  INSERT INTO public.sync_mutations(id, tenant_id, idempotency_key, actor_user_id, device_id, entity, entity_id, op, base_revision, outcome, result)
  VALUES (p_mutation_id, p_tenant, p_key, p_actor, p_device, p_entity, coalesce((v_row->>'id')::uuid, p_id), p_op, p_base_revision, v_outcome, v_result);
  RETURN v_result;
END $$;
REVOKE EXECUTE ON FUNCTION public._apply_mutation(uuid, uuid, uuid, text, uuid, text, text, uuid, integer, jsonb, text) FROM public, anon, authenticated, service_role;

CREATE FUNCTION public.apply_mutation(p_tenant uuid, p_key text, p_mutation_id uuid, p_entity text, p_op text, p_id uuid, p_base_revision integer, p_data jsonb, p_reason text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (SELECT 1 FROM public.tenant_members WHERE tenant_id = p_tenant AND user_id = auth.uid() AND role IN ('OWNER','EDITOR')) THEN
    RAISE EXCEPTION 'Geen schrijfrechten voor deze administratie.' USING ERRCODE = '42501';
  END IF;
  RETURN public._apply_mutation(p_tenant, auth.uid(), NULL, p_key, p_mutation_id, p_entity, p_op, p_id, p_base_revision, p_data, p_reason);
END $$;
REVOKE EXECUTE ON FUNCTION public.apply_mutation(uuid, text, uuid, text, text, uuid, integer, jsonb, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.apply_mutation(uuid, text, uuid, text, text, uuid, integer, jsonb, text) TO authenticated;

CREATE FUNCTION public.apply_device_mutation(p_device uuid, p_key text, p_mutation_id uuid, p_entity text, p_op text, p_id uuid, p_base_revision integer, p_data jsonb, p_reason text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_tenant uuid;
BEGIN
  SELECT tenant_id INTO v_tenant FROM public.devices WHERE id = p_device AND status = 'active';
  IF v_tenant IS NULL THEN RAISE EXCEPTION 'Apparaat is niet actief.' USING ERRCODE = '42501'; END IF;
  RETURN public._apply_mutation(v_tenant, NULL, p_device, p_key, p_mutation_id, p_entity, p_op, p_id, p_base_revision, p_data, p_reason);
END $$;
REVOKE EXECUTE ON FUNCTION public.apply_device_mutation(uuid, text, uuid, text, text, uuid, integer, jsonb, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_device_mutation(uuid, text, uuid, text, text, uuid, integer, jsonb, text) TO service_role;