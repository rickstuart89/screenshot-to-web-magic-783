/**
 * Browser-safe contract types for the RITORA REST API.
 * Field names follow the briefing; the API is not online yet, so these are
 * documented assumptions that must be checked against the real OpenAPI schema.
 */

export type Classification = 'unclassified' | 'business' | 'private' | 'mixed';

export interface Account {
  id: string;
  email: string;
}

export interface Vehicle {
  id: string;
  name: string;
  brand: string;
  model: string;
  registration: string;
  fuel: string;
  odometer: number;
  expected_version: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  expected_version: number;
}

export interface Project {
  id: string;
  name: string;
  customer_id: string | null;
  number: string;
  location: string;
  notes: string;
  expected_version: number;
}

export interface TripAuditEntry {
  id: string;
  action: string;
  created_at: string;
  actor: string;
  reason: string;
}

export interface Trip {
  id: string;
  vehicle_id: string;
  customer_id: string | null;
  project_id: string | null;
  classification: Classification;
  business_purpose: string;
  start_at: string;
  end_at: string | null;
  start_location: string;
  end_location: string;
  gps_distance_km: number;
  corrected_distance_km: number | null;
  start_odometer: number | null;
  end_odometer: number | null;
  notes: string;
  expected_version: number;
  created_at: string;
  audit_history?: TripAuditEntry[];
}

export interface TripList {
  items: Trip[];
  total: number;
  limit: number;
  offset: number;
}

export interface MonthlyReport {
  year: number;
  month: number;
  trip_count: number;
  total_km: number;
  business_km: number;
  private_km: number;
  mixed_km: number;
  unclassified_km: number;
}

export interface YearlyReport {
  year: number;
  trip_count: number;
  total_km: number;
  business_km: number;
  private_km: number;
  mixed_km: number;
  unclassified_km: number;
  months: MonthlyReport[];
}

export interface TripFilters {
  from: string;
  to: string;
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
