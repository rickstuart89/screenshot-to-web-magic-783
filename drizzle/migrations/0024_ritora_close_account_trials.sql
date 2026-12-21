-- New trials come only from Apple's introductory offer on a verified App Store subscription.
-- The account-side trial is closed: rows that exist stay valid until their original end, nothing is added or moved.
CREATE OR REPLACE FUNCTION public.ritora_account_trial()
RETURNS TABLE (trial_started_at timestamptz, trial_ends_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT t.trial_started_at, t.trial_ends_at FROM public.ritora_account_trials t WHERE t.user_id = v_user;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_account_trial() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ritora_account_trial() TO authenticated;

CREATE FUNCTION public.ritora_account_trials_closed()
RETURNS trigger
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'account trials are closed: a new trial only comes from the App Store introductory offer' USING ERRCODE = '42501';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_account_trials_closed() FROM public, anon, authenticated;

CREATE TRIGGER ritora_account_trials_closed
  BEFORE INSERT OR UPDATE ON public.ritora_account_trials
  FOR EACH ROW EXECUTE FUNCTION public.ritora_account_trials_closed();

COMMENT ON TABLE public.ritora_account_trials IS 'LEGACY: trials granted from registration before 2026-12-21. Closed for new rows and changes; existing rows count until trial_ends_at. New trials come only from the App Store introductory offer.';