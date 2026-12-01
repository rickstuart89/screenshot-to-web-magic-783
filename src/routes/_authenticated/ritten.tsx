import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { TripsPage } from '@/features/driver/pages';
import { driverQuery } from '@/features/driver/queries';
import { TrackingProvider } from '@/features/driver/tracking';
export const Route=createFileRoute('/_authenticated/ritten')({head:()=>({meta:[{title:'Ritten · MAN AND CAM Driver'},{name:'robots',content:'noindex'}]}),loader:({context})=>context.queryClient.ensureQueryData(driverQuery),component:Page,errorComponent:({error})=><div className="workspace"><h1>Gegevens konden niet laden</h1><p className="subtitle">{error instanceof Error?error.message:'Probeer opnieuw.'}</p></div>,notFoundComponent:()=><div className="workspace">Niet gevonden</div>});
function Page(){const {data}=useSuspenseQuery(driverQuery);return <TrackingProvider trip={data.trips.find(t=>t.status!=='completed')}><TripsPage data={data}/></TrackingProvider>;}
