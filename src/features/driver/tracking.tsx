import { createContext,useContext,useEffect,useRef,useState,type ReactNode } from 'react';
import { toast } from 'sonner';
import { controlTrip } from './driver.functions';
import { acceptedGpsDistance,type Coordinates,type Trip } from './domain';
type TrackingState={distance:number;position:Coordinates|null;gpsMessage:string};
const TrackingContext=createContext<TrackingState>({distance:0,position:null,gpsMessage:'GPS niet actief'});
export function TrackingProvider({trip,children}:{trip:Trip|undefined;children:ReactNode}){const [position,setPosition]=useState<Coordinates|null>(null);const [distance,setDistance]=useState(trip?.distance??0);const [gpsMessage,setGpsMessage]=useState('GPS niet actief');const previous=useRef<Coordinates|null>(null);const total=useRef(0);const currentId=useRef('');
 useEffect(()=>{if(currentId.current!==trip?.id){currentId.current=trip?.id??'';total.current=trip?.distance??0;setDistance(total.current);previous.current=null;}else if(trip && trip.distance>total.current){total.current=trip.distance;setDistance(total.current);}},[trip?.id,trip?.distance]);
 useEffect(()=>{if(!trip || trip.status!=='active' || trip.source!=='gps'){previous.current=null;setGpsMessage(trip?.status==='paused'?'GPS gepauzeerd':'GPS niet actief');return;}
 if(!navigator.geolocation){setGpsMessage('GPS niet beschikbaar · handmatig aanvullen');return;}
 setGpsMessage('GPS-signaal zoeken…');const watch=navigator.geolocation.watchPosition(p=>{const next={latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy:p.coords.accuracy,timestamp:p.timestamp};if(previous.current)total.current+=acceptedGpsDistance(previous.current,next);previous.current=next;setPosition(next);setDistance(total.current);setGpsMessage(p.coords.accuracy>50?'GPS-signaal onnauwkeurig':'GPS actief · alleen voorgrond');},()=>{previous.current=null;setGpsMessage('GPS onderbroken · handmatig aanvullen');},{enableHighAccuracy:true,maximumAge:10000,timeout:20000});
 const persist=window.setInterval(()=>{if(total.current>trip.distance)controlTrip({data:{id:trip.id,action:'progress',distance:total.current}}).catch(()=>{setGpsMessage('Opslaan mislukt · opnieuw proberen');});},20000);
 const visibility=()=>{if(document.hidden){previous.current=null;setGpsMessage('GPS kan onderbreken in de achtergrond');}};document.addEventListener('visibilitychange',visibility);
 return()=>{navigator.geolocation.clearWatch(watch);window.clearInterval(persist);document.removeEventListener('visibilitychange',visibility);previous.current=null;};
 },[trip?.id,trip?.status,trip?.source]);
 return <TrackingContext.Provider value={{distance,position,gpsMessage}}>{children}</TrackingContext.Provider>;
}
export const useTracking=()=>useContext(TrackingContext);
export function requestPosition():Promise<{latitude:number;longitude:number}|null>{return new Promise(resolve=>{if(!navigator.geolocation){resolve(null);return;}navigator.geolocation.getCurrentPosition(p=>resolve({latitude:p.coords.latitude,longitude:p.coords.longitude}),()=>{toast.warning('GPS niet beschikbaar. De rit wordt handmatig geregistreerd.');resolve(null);},{enableHighAccuracy:true,timeout:10000});});}
