import { createFileRoute, redirect } from '@tanstack/react-router';
import { Dashboard } from '@/features/driver/dashboard';
import { emptyData } from '@/features/driver/domain';
import { supabase } from '@/integrations/supabase/client';
export const Route=createFileRoute('/')({ssr:false,head:()=>({meta:[{title:'MAN AND CAM Driver · Kilometer- en urenregistratie'},{name:'description',content:'Registreer zakelijke ritten, werkuren en projecten voor je Kia PV5 Cargo.'},{property:'og:title',content:'MAN AND CAM Driver'},{property:'og:description',content:'Kilometer- en urenregistratie voor zelfstandigen.'}]}),beforeLoad:async()=>{const {data}=await supabase.auth.getSession();if(data.session)throw redirect({to:'/dashboard'});},component:()=> <Dashboard data={emptyData}/>});
