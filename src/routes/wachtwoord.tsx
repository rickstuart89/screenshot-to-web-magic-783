import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
export const Route=createFileRoute('/wachtwoord')({ssr:false,head:()=>({meta:[{title:'Nieuw wachtwoord · MAN AND CAM Driver'}]}),component:Reset});
function Reset(){const navigate=useNavigate();const [error,setError]=useState('');return <main className="workspace"><section className="panel auth-box"><h1>Nieuw wachtwoord</h1><form className="flex flex-col gap-4 mt-6" onSubmit={async e=>{e.preventDefault();const r=await supabase.auth.updateUser({password:String(new FormData(e.currentTarget).get('password'))});if(r.error)setError(r.error.message);else navigate({to:'/dashboard'});}}><label className="form-field">Wachtwoord<input name="password" type="password" minLength={8} required autoComplete="new-password"/></label>{error&&<p className="form-error">{error}</p>}<Button type="submit">Opslaan</Button></form></section></main>;}
