import { z } from 'zod';
import type { Tables } from '@/integrations/supabase/types';
export type Trip = Tables<'trips'>;
export type Vehicle = Tables<'vehicles'>;
export type Project = Tables<'projects'>;
export type WorkEntry = Tables<'work_entries'>;
export const categorySchema = z.enum(['business','private','commute']);
const dateTime = z.string().datetime({ offset: true });
const text = z.string().trim().max(2000);
export const vehicleSchema = z.object({ id:z.string().uuid().optional(), revision:z.number().int().positive().optional(), name:text.min(1), brand:text, model:text, registration:text, fuel:text, odometer:z.number().nonnegative(), vin:text });
export const projectSchema = z.object({ id:z.string().uuid().optional(), name:text.min(1), customer:text, number:text, location:text, notes:text, start_date:z.string().nullable(), end_date:z.string().nullable() }).refine(v=>!v.start_date || !v.end_date || v.end_date>=v.start_date,{ message:'Einddatum moet na de startdatum liggen.' });
export const tripSchema = z.object({ id:z.string().uuid().optional(), revision:z.number().int().positive().optional(), reason:z.string().trim().max(1000).optional(), vehicle_id:z.string().uuid(), project_id:z.string().uuid().nullable(), classification:z.enum(['unclassified','business','private','mixed']), business_purpose:text, private_detour_km:z.number().nonnegative(), start_at:dateTime, end_at:dateTime, start_location:text.min(1), end_location:text.min(1), distance:z.number().nonnegative(), start_odometer:z.number().nonnegative().nullable(), end_odometer:z.number().nonnegative().nullable(), notes:text }).refine(v=>Date.parse(v.end_at)>Date.parse(v.start_at),{ message:'Eindtijd moet na de starttijd liggen.' }).refine(v=>v.start_odometer===null || v.end_odometer===null || v.end_odometer>=v.start_odometer,{ message:'De eindstand mag niet lager zijn dan de beginstand.' });
export const workSchema = z.object({ id:z.string().uuid().optional(), project_id:z.string().uuid().nullable(), customer:text, start_at:dateTime, end_at:dateTime, description:text.min(1) }).refine(v=>Date.parse(v.end_at)>Date.parse(v.start_at),{ message:'Eindtijd moet na de starttijd liggen.' });
export type Coordinates = { latitude:number; longitude:number; accuracy:number; timestamp:number };
export function distanceKm(a:Coordinates,b:Coordinates) { const rad=(x:number)=>x*Math.PI/180; const dLat=rad(b.latitude-a.latitude), dLon=rad(b.longitude-a.longitude); const h=Math.sin(dLat/2)**2+Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(dLon/2)**2; return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h)); }
export function acceptedGpsDistance(a:Coordinates,b:Coordinates) { const seconds=(b.timestamp-a.timestamp)/1000; if(seconds<=0 || seconds>120 || b.accuracy>50 || a.accuracy>50) return 0; const km=distanceKm(a,b); return km/seconds*3600>180 || km*1000<Math.max(8,b.accuracy/2) ? 0:km; }
export function workHours(entries:WorkEntry[]) { return entries.reduce((total,e)=>total+(Date.parse(e.end_at)-Date.parse(e.start_at))/3600000,0); }
export function elapsedSeconds(trip:Trip,now=Date.now()) { const end=trip.status==='paused' && trip.paused_at ? Date.parse(trip.paused_at):trip.end_at ? Date.parse(trip.end_at):now; return Math.max(0,Math.floor((end-Date.parse(trip.start_at))/1000)-trip.paused_seconds); }
export function timer(seconds:number) { return [Math.floor(seconds/3600),Math.floor(seconds%3600/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':'); }
export const categoryLabel=(c:string)=>c==='private'?'Privé':c==='commute'?'Woon-werk':'Zakelijk';
export const classificationLabel=(c:string)=>c==='private'?'Privé':c==='mixed'?'Gemengd':c==='unclassified'?'Niet geclassificeerd':'Zakelijk';
export const formatNumber=(n:number)=>new Intl.NumberFormat('nl-NL',{maximumFractionDigits:1,minimumFractionDigits:1}).format(n);
export const formatDate=(s:string)=>new Intl.DateTimeFormat('nl-NL',{day:'numeric',month:'short',timeZone:'Europe/Amsterdam'}).format(new Date(s));
export const formatTime=(s:string)=>new Intl.DateTimeFormat('nl-NL',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Amsterdam'}).format(new Date(s));
export const dayKey=(s:string|Date)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Amsterdam'}).format(new Date(s));
export function localInput(s:string) { const date=new Date(s); return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16); }
export const emptyData={trips:[] as Trip[],vehicles:[] as Vehicle[],projects:[] as Project[],hours:[] as WorkEntry[],audit:[] as Tables<'audit_entries'>[],tripCount:0,hourCount:0,email:''};
export function csvCell(value:unknown) { const s=String(value??''); return '"'+ (/^[=+\-@\t\r]/.test(s)?"'"+s:s).replaceAll('"','""')+'"'; }
