CREATE POLICY "Business trips only read location stays" ON public.ritora_location_stays AS RESTRICTIVE FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.ritora_trips t WHERE t.user_id = ritora_location_stays.user_id AND t.id = ritora_location_stays.trip_id AND t.classification = 'business'));
CREATE POLICY "Business trips only insert location stays" ON public.ritora_location_stays AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.ritora_trips t WHERE t.user_id = ritora_location_stays.user_id AND t.id = ritora_location_stays.trip_id AND t.classification = 'business'));
CREATE POLICY "Business trips only update location stays" ON public.ritora_location_stays AS RESTRICTIVE FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.ritora_trips t WHERE t.user_id = ritora_location_stays.user_id AND t.id = ritora_location_stays.trip_id AND t.classification = 'business')) WITH CHECK (EXISTS (SELECT 1 FROM public.ritora_trips t WHERE t.user_id = ritora_location_stays.user_id AND t.id = ritora_location_stays.trip_id AND t.classification = 'business'));
CREATE FUNCTION public.ritora_location_stay_business_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE trip_classification text;
BEGIN
 SELECT t.classification INTO trip_classification FROM public.ritora_trips t WHERE t.user_id = NEW.user_id AND t.id = NEW.trip_id FOR SHARE;
 IF FOUND AND trip_classification <> 'business' THEN
  RAISE EXCEPTION 'Location visits are only available for business trips.' USING ERRCODE = '23514';
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.ritora_location_stay_business_guard() FROM PUBLIC;
CREATE TRIGGER ritora_location_stays_business BEFORE INSERT OR UPDATE ON public.ritora_location_stays FOR EACH ROW EXECUTE FUNCTION public.ritora_location_stay_business_guard();