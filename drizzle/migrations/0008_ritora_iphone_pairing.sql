CREATE TABLE public.ritora_iphone_links (
 user_id uuid PRIMARY KEY,
 device_id text,
 device_name text,
 paired_at timestamptz,
 code_hash text,
 code_expires_at timestamptz,
 CHECK ((device_id IS NULL AND device_name IS NULL AND paired_at IS NULL) OR (device_id IS NOT NULL AND device_name IS NOT NULL AND paired_at IS NOT NULL)),
 CHECK ((code_hash IS NULL AND code_expires_at IS NULL) OR (code_hash IS NOT NULL AND code_expires_at IS NOT NULL))
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ritora_iphone_links TO authenticated;
GRANT ALL ON public.ritora_iphone_links TO service_role;
ALTER TABLE public.ritora_iphone_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY iphone_owner ON public.ritora_iphone_links FOR ALL TO authenticated USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));
CREATE TRIGGER iphone_block_deleted BEFORE INSERT OR UPDATE ON public.ritora_iphone_links FOR EACH ROW EXECUTE FUNCTION public.ritora_block_deleted_account();