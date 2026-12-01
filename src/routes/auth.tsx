import { createFileRoute, redirect } from '@tanstack/react-router';
import { AuthForm } from '@/features/driver/auth-form';
import { supabase } from '@/integrations/supabase/client';
export const Route=createFileRoute('/auth')({ssr:false,head:()=>({meta:[{title:'Inloggen · MAN AND CAM Driver'}]}),beforeLoad:async()=>{const {data}=await supabase.auth.getSession();if(data.session)throw redirect({to:'/dashboard'});},component:()=><main className="workspace"><div className="brand-word text-center mt-8">MAN <span>AND</span> CAM<span>.</span></div><section className="panel auth-box"><AuthForm/></section></main>});
