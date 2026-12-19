ALTER POLICY "No assistant access to location stays" ON public.ritora_location_stays
  USING (coalesce((select auth.jwt()) ->> 'client_id', '') = '')
  WITH CHECK (coalesce((select auth.jwt()) ->> 'client_id', '') = '');