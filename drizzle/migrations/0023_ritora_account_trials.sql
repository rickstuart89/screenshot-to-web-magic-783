CREATE TABLE public.ritora_account_trials (
  user_id uuid PRIMARY KEY,
  trial_started_at timestamptz NOT NULL,
  trial_ends_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ritora_account_trials_fourteen_days CHECK (trial_ends_at = trial_started_at + interval '14 days')
);
GRANT SELECT ON public.ritora_account_trials TO authenticated;
GRANT ALL ON public.ritora_account_trials TO service_role;
ALTER TABLE public.ritora_account_trials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their trial" ON public.ritora_account_trials
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));

-- The trial of every account that already exists counts from its registration.
INSERT INTO public.ritora_account_trials (user_id, trial_started_at, trial_ends_at)
SELECT u.id, u.created_at, u.created_at + interval '14 days'
FROM auth.users u
WHERE u.created_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM public.ritora_deleted_accounts d WHERE d.user_id = u.id)
ON CONFLICT (user_id) DO NOTHING;

-- The caller's trial, recorded once from the registration moment and never moved afterwards.
CREATE FUNCTION public.ritora_account_trial()
RETURNS TABLE (trial_started_at timestamptz, trial_ends_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'not signed in' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.ritora_deleted_accounts d WHERE d.user_id = v_user) THEN
    INSERT INTO public.ritora_account_trials (user_id, trial_started_at, trial_ends_at)
    SELECT u.id, u.created_at, u.created_at + interval '14 days'
    FROM auth.users u
    WHERE u.id = v_user AND u.created_at IS NOT NULL
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN QUERY SELECT t.trial_started_at, t.trial_ends_at FROM public.ritora_account_trials t WHERE t.user_id = v_user;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.ritora_account_trial() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.ritora_account_trial() TO authenticated;