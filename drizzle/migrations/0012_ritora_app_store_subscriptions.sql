CREATE TABLE public.ritora_app_store_subscriptions (
  original_transaction_id text PRIMARY KEY CHECK (length(original_transaction_id) BETWEEN 1 AND 100),
  user_id uuid,
  transaction_id text NOT NULL,
  product_id text NOT NULL,
  plan text NOT NULL CHECK (plan IN ('personal','business')),
  period text NOT NULL CHECK (period IN ('monthly','yearly')),
  environment text NOT NULL CHECK (environment IN ('Production','Sandbox')),
  purchased_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  is_upgraded boolean NOT NULL DEFAULT false,
  signed_at timestamptz NOT NULL,
  will_renew boolean,
  grace_expires_at timestamptz,
  renewal_signed_at timestamptz,
  last_notification text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ritora_app_store_subscriptions_user_idx ON public.ritora_app_store_subscriptions (user_id);

REVOKE ALL ON public.ritora_app_store_subscriptions FROM PUBLIC, anon, authenticated;
GRANT SELECT (original_transaction_id, user_id, product_id, plan, period, environment, purchased_at, expires_at, revoked_at, is_upgraded, will_renew, grace_expires_at)
  ON public.ritora_app_store_subscriptions TO authenticated;
GRANT ALL ON public.ritora_app_store_subscriptions TO service_role;

ALTER TABLE public.ritora_app_store_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_store_subscription_owner_read ON public.ritora_app_store_subscriptions
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE TRIGGER app_store_subscription_block_deleted
  BEFORE INSERT OR UPDATE ON public.ritora_app_store_subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.ritora_block_deleted_account();

-- Applies one Apple-verified transaction. Only the server calls this, after checking Apple's signature.
-- p_user is the account that claims the purchase (null: keep the current owner).
-- p_strict: fail when another account already owns it (a purchase sent by the app);
-- a notification from Apple never moves a purchase to another account.
CREATE FUNCTION public.ritora_apply_app_store_transaction(
  p_user uuid, p_strict boolean,
  p_original_transaction_id text, p_transaction_id text, p_product_id text, p_plan text, p_period text,
  p_environment text, p_purchased_at timestamptz, p_expires_at timestamptz, p_revoked_at timestamptz,
  p_is_upgraded boolean, p_signed_at timestamptz,
  p_has_renewal boolean, p_will_renew boolean, p_grace_expires_at timestamptz, p_renewal_signed_at timestamptz,
  p_notification text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $$
DECLARE cur public.ritora_app_store_subscriptions%ROWTYPE;
BEGIN
  INSERT INTO public.ritora_app_store_subscriptions
    (original_transaction_id, user_id, transaction_id, product_id, plan, period, environment, purchased_at, expires_at, revoked_at, is_upgraded, signed_at)
  VALUES (p_original_transaction_id, p_user, p_transaction_id, p_product_id, p_plan, p_period, p_environment, p_purchased_at, p_expires_at, p_revoked_at, p_is_upgraded, p_signed_at)
  ON CONFLICT (original_transaction_id) DO NOTHING;

  SELECT * INTO cur FROM public.ritora_app_store_subscriptions WHERE original_transaction_id = p_original_transaction_id FOR UPDATE;

  IF p_user IS NOT NULL AND cur.user_id IS NOT NULL AND cur.user_id <> p_user THEN
    IF p_strict THEN RAISE EXCEPTION 'owned by another account' USING ERRCODE = '23505'; END IF;
  ELSIF p_user IS NOT NULL AND cur.user_id IS NULL THEN
    UPDATE public.ritora_app_store_subscriptions SET user_id = p_user, updated_at = now() WHERE original_transaction_id = p_original_transaction_id;
  END IF;

  -- A later purchase wins; for the same purchase the most recently signed copy wins.
  IF p_purchased_at > cur.purchased_at OR (p_transaction_id = cur.transaction_id AND p_signed_at >= cur.signed_at) THEN
    UPDATE public.ritora_app_store_subscriptions SET
      transaction_id = p_transaction_id, product_id = p_product_id, plan = p_plan, period = p_period, environment = p_environment,
      purchased_at = p_purchased_at, expires_at = p_expires_at, revoked_at = p_revoked_at, is_upgraded = p_is_upgraded,
      signed_at = p_signed_at, updated_at = now()
    WHERE original_transaction_id = p_original_transaction_id;
  END IF;

  IF p_has_renewal AND (cur.renewal_signed_at IS NULL OR p_renewal_signed_at >= cur.renewal_signed_at) THEN
    UPDATE public.ritora_app_store_subscriptions SET
      will_renew = p_will_renew, grace_expires_at = p_grace_expires_at, renewal_signed_at = p_renewal_signed_at, updated_at = now()
    WHERE original_transaction_id = p_original_transaction_id;
  END IF;

  IF p_notification IS NOT NULL THEN
    UPDATE public.ritora_app_store_subscriptions SET last_notification = p_notification WHERE original_transaction_id = p_original_transaction_id;
  END IF;

  RETURN (SELECT user_id FROM public.ritora_app_store_subscriptions WHERE original_transaction_id = p_original_transaction_id);
END $$;

REVOKE ALL ON FUNCTION public.ritora_apply_app_store_transaction(uuid, boolean, text, text, text, text, text, text, timestamptz, timestamptz, timestamptz, boolean, timestamptz, boolean, boolean, timestamptz, timestamptz, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ritora_apply_app_store_transaction(uuid, boolean, text, text, text, text, text, text, timestamptz, timestamptz, timestamptz, boolean, timestamptz, boolean, boolean, timestamptz, timestamptz, text) TO service_role;