CREATE TABLE public.ritora_vehicles (
  user_id uuid NOT NULL,
  id text NOT NULL CHECK (char_length(id) BETWEEN 1 AND 100),
  manufacturer text NOT NULL DEFAULT '',
  model_name text NOT NULL DEFAULT '',
  registration_number text NOT NULL DEFAULT '',
  vehicle_type text NOT NULL DEFAULT 'Personenauto',
  fuel_type text NOT NULL DEFAULT 'Elektrisch',
  initial_odometer double precision,
  current_odometer double precision,
  bluetooth_identifier text,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE TABLE public.ritora_customers (
  user_id uuid NOT NULL,
  id text NOT NULL CHECK (char_length(id) BETWEEN 1 AND 100),
  name text NOT NULL,
  company_name text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  contact_information text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE TABLE public.ritora_projects (
  user_id uuid NOT NULL,
  id text NOT NULL CHECK (char_length(id) BETWEEN 1 AND 100),
  name text NOT NULL,
  project_number text NOT NULL DEFAULT '',
  customer_id text,
  address text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);
CREATE INDEX ritora_projects_customer_idx ON public.ritora_projects (user_id, customer_id);

CREATE TABLE public.ritora_trips (
  user_id uuid NOT NULL,
  id text NOT NULL CHECK (char_length(id) BETWEEN 1 AND 100),
  vehicle_id text NOT NULL,
  started_at timestamptz NOT NULL,
  ended_at timestamptz,
  origin_address text NOT NULL DEFAULT '',
  destination_address text NOT NULL DEFAULT '',
  start_latitude double precision,
  start_longitude double precision,
  start_accuracy_meters double precision,
  end_latitude double precision,
  end_longitude double precision,
  end_accuracy_meters double precision,
  gps_distance_kilometers double precision,
  corrected_distance_kilometers double precision,
  odometer_start double precision,
  odometer_end double precision,
  classification text NOT NULL DEFAULT 'pending' CHECK (classification IN ('pending', 'business', 'private', 'mixed')),
  customer_id text,
  project_id text,
  business_purpose text,
  business_distance_kilometers double precision,
  private_distance_kilometers double precision,
  detour_reason text,
  detection_method text NOT NULL DEFAULT 'Handmatig',
  route_points jsonb NOT NULL DEFAULT '[]'::jsonb,
  audit_entries jsonb NOT NULL DEFAULT '[]'::jsonb,
  client_updated_at timestamptz,
  version integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);
CREATE INDEX ritora_trips_started_idx ON public.ritora_trips (user_id, started_at DESC, id);
CREATE INDEX ritora_trips_vehicle_idx ON public.ritora_trips (user_id, vehicle_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ritora_vehicles, public.ritora_customers, public.ritora_projects, public.ritora_trips TO authenticated;
GRANT ALL ON public.ritora_vehicles, public.ritora_customers, public.ritora_projects, public.ritora_trips TO service_role;

ALTER TABLE public.ritora_vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ritora_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ritora_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ritora_trips ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their vehicles" ON public.ritora_vehicles FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners manage their customers" ON public.ritora_customers FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners manage their projects" ON public.ritora_projects FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Owners manage their trips" ON public.ritora_trips FOR ALL TO authenticated
  USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));

-- Totals for one month, or a whole year when p_month is null. Period borders follow Dutch local time.
-- The distance that counts is the manual correction, else the GPS measurement; odometer readings stay separate.
CREATE FUNCTION public.ritora_mileage_report(p_year integer, p_month integer DEFAULT NULL)
RETURNS TABLE (
  trip_count bigint,
  total_kilometers double precision,
  business_kilometers double precision,
  private_kilometers double precision,
  pending_count bigint,
  missing_data_count bigint
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
  WITH bounds AS (
    SELECT
      make_timestamptz(p_year, coalesce(p_month, 1), 1, 0, 0, 0, 'Europe/Amsterdam') AS from_ts,
      CASE
        WHEN p_month IS NULL OR p_month = 12 THEN make_timestamptz(p_year + 1, 1, 1, 0, 0, 0, 'Europe/Amsterdam')
        ELSE make_timestamptz(p_year, p_month + 1, 1, 0, 0, 0, 'Europe/Amsterdam')
      END AS to_ts
  ), rows AS (
    SELECT t.*, coalesce(t.corrected_distance_kilometers, t.gps_distance_kilometers) AS distance
    FROM public.ritora_trips t, bounds b
    WHERE t.user_id = (select auth.uid()) AND t.started_at >= b.from_ts AND t.started_at < b.to_ts
  )
  SELECT
    count(*),
    round(coalesce(sum(distance), 0)::numeric, 3)::double precision,
    round(coalesce(sum(CASE classification WHEN 'business' THEN distance WHEN 'mixed' THEN business_distance_kilometers END), 0)::numeric, 3)::double precision,
    round(coalesce(sum(CASE classification WHEN 'private' THEN distance WHEN 'mixed' THEN private_distance_kilometers END), 0)::numeric, 3)::double precision,
    count(*) FILTER (WHERE classification = 'pending'),
    count(*) FILTER (WHERE ended_at IS NULL OR distance IS NULL)
  FROM rows;
$$;

REVOKE EXECUTE ON FUNCTION public.ritora_mileage_report(integer, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ritora_mileage_report(integer, integer) TO authenticated, service_role;