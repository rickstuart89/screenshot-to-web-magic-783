import { queryOptions } from '@tanstack/react-query';
import { getDriverData } from './driver.functions';
export const driverQuery=queryOptions({queryKey:['driver'],queryFn:()=>getDriverData(),staleTime:15000});
export type DriverData=Awaited<ReturnType<typeof getDriverData>>;
