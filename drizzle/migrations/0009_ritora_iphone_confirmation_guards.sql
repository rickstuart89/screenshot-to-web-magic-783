REVOKE SELECT, INSERT, UPDATE, DELETE ON public.ritora_iphone_links FROM authenticated;
GRANT SELECT (user_id,device_id,device_name,paired_at) ON public.ritora_iphone_links TO authenticated;
DROP POLICY iphone_owner ON public.ritora_iphone_links;
CREATE POLICY iphone_owner_read ON public.ritora_iphone_links FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE FUNCTION public.ritora_issue_iphone_code(p_code_hash text) RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner_id uuid := auth.uid(); expires timestamptz := now() + interval '10 minutes';
BEGIN
 IF owner_id IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE='42501'; END IF;
 IF p_code_hash IS NULL OR p_code_hash !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'invalid code hash'; END IF;
 INSERT INTO public.ritora_iphone_links(user_id,code_hash,code_expires_at) VALUES (owner_id,p_code_hash,expires)
 ON CONFLICT (user_id) DO UPDATE SET code_hash=EXCLUDED.code_hash,code_expires_at=EXCLUDED.code_expires_at;
 RETURN expires;
END $$;
CREATE FUNCTION public.ritora_confirm_iphone(p_code_hash text,p_device_id text,p_device_name text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE owner_id uuid := auth.uid(); result jsonb;
BEGIN
 IF owner_id IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE='42501'; END IF;
 IF p_device_id IS NULL OR length(btrim(p_device_id)) NOT BETWEEN 1 AND 100 OR p_device_name IS NULL OR length(btrim(p_device_name)) NOT BETWEEN 1 AND 100 THEN RAISE EXCEPTION 'invalid device'; END IF;
 UPDATE public.ritora_iphone_links SET device_id=btrim(p_device_id),device_name=btrim(p_device_name),paired_at=now(),code_hash=NULL,code_expires_at=NULL
 WHERE user_id=owner_id AND code_hash=p_code_hash AND code_expires_at>now()
 RETURNING jsonb_build_object('linked',true,'device_id',device_id,'device_name',device_name,'paired_at',paired_at) INTO result;
 RETURN result;
END $$;
CREATE FUNCTION public.ritora_unlink_iphone() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated' USING ERRCODE='42501'; END IF;
 DELETE FROM public.ritora_iphone_links WHERE user_id=auth.uid();
END $$;
REVOKE ALL ON FUNCTION public.ritora_issue_iphone_code(text), public.ritora_confirm_iphone(text,text,text), public.ritora_unlink_iphone() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ritora_issue_iphone_code(text), public.ritora_confirm_iphone(text,text,text), public.ritora_unlink_iphone() TO authenticated;