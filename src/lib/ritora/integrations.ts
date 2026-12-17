/** A read-only key an external system uses instead of someone's personal sign-in. */
export interface IntegrationKey {
  id: string;
  name: string;
  /** The recognisable start of the key; the rest is never stored or shown again. */
  key_prefix: string;
  created_at: string;
  last_used_at: string | null;
  revoked_at: string | null;
}

/** Only the answer to creating a key carries the key itself. */
export interface NewIntegrationKey extends IntegrationKey {
  key: string;
}
