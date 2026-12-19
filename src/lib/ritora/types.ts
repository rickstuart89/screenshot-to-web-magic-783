/**
 * Browser-safe contract types for the RITORA REST API.
 * Every field name here comes from docs/ritora-openapi.json, the contract the
 * FastAPI backend and the iPhone app share. Nothing in this file is invented.
 */

export type Classification = 'pending' | 'business' | 'private' | 'mixed';

export interface User {
  id: string;
  email: string;
  full_name: string;
}

export interface Vehicle {
  id: string;
  manufacturer: string;
  model_name: string;
  registration_number: string;
  vehicle_type: string;
  fuel_type: string;
  initial_odometer: number | null;
  current_odometer: number | null;
  bluetooth_identifier: string | null;
  is_default: boolean;
  created_at: string;
}

export interface Customer {
  id: string;
  name: string;
  company_name: string;
  address: string;
  contact_information: string;
  notes: string;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  project_number: string;
  customer_id: string | null;
  address: string;
  created_at: string;
}

export interface Trip {
  id: string;
  vehicle_id: string;
  started_at: string;
  ended_at: string | null;
  origin_address: string;
  destination_address: string;
  start_latitude: number | null;
  start_longitude: number | null;
  start_accuracy_meters: number | null;
  end_latitude: number | null;
  end_longitude: number | null;
  end_accuracy_meters: number | null;
  gps_distance_kilometers: number | null;
  corrected_distance_kilometers: number | null;
  odometer_start: number | null;
  odometer_end: number | null;
  classification: Classification;
  customer_id: string | null;
  project_id: string | null;
  business_purpose: string | null;
  business_distance_kilometers: number | null;
  private_distance_kilometers: number | null;
  detour_reason: string | null;
  detection_method: string;
  route_points: JsonValue[];
  audit_entries: JsonValue[];
  /** The revision the server holds. Writes send it back as `expected_version`. */
  version: number;
  updated_at: string;
  created_at: string;
}

/** One visit to a location during a trip, recorded by the iPhone app. */
export interface LocationStay {
  id: string;
  trip_id: string;
  arrived_at: string;
  /** Null while the iPhone has not reported the departure yet. */
  departed_at: string | null;
  /** Worked out by the server; null while the stay is open. */
  duration_seconds: number | null;
  latitude: number;
  longitude: number;
  /** Null when the iPhone could not turn the position into an address. */
  address: string | null;
  detection_method: string | null;
  client_updated_at: string;
  updated_at: string;
  created_at: string;
}

/** The stays of one month; `complete` is false when not every page could be read. */
export interface LocationStayMonth {
  items: LocationStay[];
  complete: boolean;
}

/**
 * The API returns a bare page with no total. One extra row is requested so the
 * interface can tell whether a next page exists.
 */
/** One correction of a vehicle's odometer reading. An administration line, never a trip or a distance. */
export interface OdometerCorrection {
  id: string;
  vehicle_id: string;
  recorded_at: string;
  /** Null when no earlier reading was known. Always kilometres. */
  previous_reading_kilometers: number | null;
  reading_kilometers: number;
  source: string;
  note: string;
  client_updated_at: string;
  updated_at: string;
  created_at: string;
}

export interface TripList {
  items: Trip[];
  /** Odometer corrections recorded in the period this page covers; they never count as trips. */
  corrections: OdometerCorrection[];
  hasMore: boolean;
  limit: number;
  offset: number;
}

export interface MileageReport {
  period: string;
  trip_count: number;
  total_kilometers: number;
  business_kilometers: number;
  private_kilometers: number;
  pending_count: number;
  missing_data_count: number;
}

export interface TripFilters {
  started_after: string;
  started_before: string;
  vehicle_id: string;
  classification: string;
  limit: number;
  offset: number;
}

/** Anything that can cross the server-function boundary must be plain JSON. */
export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export type ApiOk<T> = { ok: true; data: T; status: number };
export type ApiErr = { ok: false; status: number; code: string; message: string };
export type ApiCall<T> = ApiOk<T> | ApiErr;

export interface Connection {
  reachable: boolean;
  base: string;
  status: number;
}

export interface Session {
  signedIn: boolean;
  email: string;
}

export type DistanceUnit = 'km' | 'mi';

/** Display preference only; API measurements and stored records always remain kilometres. */
export interface DisplaySettings {
  distance_unit: DistanceUnit;
}
