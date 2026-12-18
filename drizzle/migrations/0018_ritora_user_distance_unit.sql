CREATE TABLE public.ritora_user_preferences (
  user_id uuid PRIMARY KEY,
  distance_unit text NOT NULL DEFAULT 'km' CHECK (distance_unit IN ('km', 'mi')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.ritora_user_preferences TO authenticated;
GRANT ALL ON public.ritora_user_preferences TO service_role;

ALTER TABLE public.ritora_user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read their own RITORA preferences"
  ON public.ritora_user_preferences FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users create their own RITORA preferences"
  ON public.ritora_user_preferences FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users update their own RITORA preferences"
  ON public.ritora_user_preferences FOR UPDATE TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);