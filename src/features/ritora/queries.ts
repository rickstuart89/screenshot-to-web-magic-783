import { queryOptions } from '@tanstack/react-query';
import {
  connectionFn,
  customersFn,
  monthlyFn,
  overviewFn,
  projectsFn,
  sessionFn,
  tripFn,
  tripsFn,
  vehiclesFn,
  yearlyFn,
} from './api.functions';
import type { TripFilters } from '@/lib/ritora/types';

export const sessionQuery = queryOptions({ queryKey: ['ritora', 'session'], queryFn: () => sessionFn(), staleTime: 30_000 });

export const connectionQuery = queryOptions({ queryKey: ['ritora', 'connection'], queryFn: () => connectionFn(), staleTime: 30_000 });

export const overviewQuery = queryOptions({ queryKey: ['ritora', 'overview'], queryFn: () => overviewFn(), staleTime: 15_000 });

export const vehiclesQuery = queryOptions({ queryKey: ['ritora', 'vehicles'], queryFn: () => vehiclesFn(), staleTime: 15_000 });

export const customersQuery = queryOptions({ queryKey: ['ritora', 'customers'], queryFn: () => customersFn(), staleTime: 15_000 });

export const projectsQuery = queryOptions({ queryKey: ['ritora', 'projects'], queryFn: () => projectsFn(), staleTime: 15_000 });

export const tripsQuery = (filters: TripFilters) =>
  queryOptions({
    queryKey: ['ritora', 'trips', filters],
    queryFn: () => tripsFn({ data: filters }),
    staleTime: 15_000,
  });

export const tripQuery = (id: string) =>
  queryOptions({ queryKey: ['ritora', 'trip', id], queryFn: () => tripFn({ data: { id } }), staleTime: 15_000 });

export const monthlyQuery = (year: number, month: number) =>
  queryOptions({ queryKey: ['ritora', 'report', 'monthly', year, month], queryFn: () => monthlyFn({ data: { year, month } }), staleTime: 60_000 });

export const yearlyQuery = (year: number) =>
  queryOptions({ queryKey: ['ritora', 'report', 'yearly', year], queryFn: () => yearlyFn({ data: { year } }), staleTime: 60_000 });
