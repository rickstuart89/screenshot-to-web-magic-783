-- Trip data may only be added or changed with valid access; the same rule as can_sync on GET /subscription.
-- Requests without a signed-in user (the server's own access, migrations) are not held back here.
CREATE FUNCTION public.ritora_require_access()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RETURN NEW;
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.ritora_app_store_subscriptions s
    WHERE s.user_id = v_user AND s.revoked_at IS NULL AND NOT s.is_upgraded
      AND (s.expires_at > now() OR (s.grace_expires_at IS NOT NULL AND s.grace_expires_at > now()))
  ) OR EXISTS (
    SELECT 1 FROM public.ritora_account_trials t WHERE t.user_id = v_user AND t.trial_ends_at > now()
  ) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'subscription required: no active App Store subscription or running trial for this account' USING ERRCODE = 'P0402';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_require_access() FROM public, anon, authenticated;

CREATE TRIGGER ritora_trips_require_access
  BEFORE INSERT OR UPDATE ON public.ritora_trips
  FOR EACH ROW EXECUTE FUNCTION public.ritora_require_access();
CREATE TRIGGER ritora_location_stays_require_access
  BEFORE INSERT OR UPDATE ON public.ritora_location_stays
  FOR EACH ROW EXECUTE FUNCTION public.ritora_require_access();
CREATE TRIGGER ritora_odometer_corrections_require_access
  BEFORE INSERT OR UPDATE ON public.ritora_odometer_corrections
  FOR EACH ROW EXECUTE FUNCTION public.ritora_require_access();