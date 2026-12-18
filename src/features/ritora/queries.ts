import { queryOptions } from '@tanstack/react-query';
import {
  apiGuideFn,
  integrationKeysFn,
  connectionFn,
  iphoneFn,
  customersFn,
  displaySettingsFn,
  monthlyFn,
  monthStaysFn,
  overviewFn,
  projectsFn,
  sessionFn,
  subscriptionFn,
  tripFn,
  tripStaysFn,
  tripsFn,
  vehiclesFn,
  yearlyFn,
} from './api.functions';
import type { MileageReport, TripFilters } from '@/lib/ritora/types';

export const sessionQuery = queryOptions({ queryKey: ['ritora', 'session'], queryFn: () => sessionFn(), staleTime: 30_000 });

export const displaySettingsQuery = queryOptions({
  queryKey: ['ritora', 'display-settings'],
  queryFn: () => displaySettingsFn(),
  staleTime: 30_000,
});

export const iphoneQuery = queryOptions({ queryKey: ['ritora', 'iphone'], queryFn: () => iphoneFn(), staleTime: 0, retry: false });

export const subscriptionQuery = queryOptions({ queryKey: ['ritora', 'subscription'], queryFn: () => subscriptionFn(), staleTime: 0, retry: false });

export const apiGuideQuery = queryOptions({ queryKey: ['ritora', 'api-guide'], queryFn: () => apiGuideFn(), staleTime: 300_000 });

export const integrationKeysQuery = queryOptions({ queryKey: ['ritora', 'integration-keys'], queryFn: () => integrationKeysFn(), staleTime: 0, retry: false });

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

export const tripStaysQuery = (tripId: string) =>
  queryOptions({ queryKey: ['ritora', 'trip', tripId, 'location-stays'], queryFn: () => tripStaysFn({ data: { tripId } }), staleTime: 15_000 });

export const monthStaysQuery = (year: number, month: number) =>
  queryOptions({ queryKey: ['ritora', 'location-stays', year, month], queryFn: () => monthStaysFn({ data: { year, month } }), staleTime: 15_000 });

export const monthlyQuery = (year: number, month: number) =>
  queryOptions({ queryKey: ['ritora', 'report', 'monthly', year, month], queryFn: () => monthlyFn({ data: { year, month } }), staleTime: 60_000 });

export const yearlyQuery = (year: number) =>
  queryOptions({ queryKey: ['ritora', 'report', 'yearly', year], queryFn: () => yearlyFn({ data: { year } }), staleTime: 60_000 });

/**
 * The yearly endpoint returns one total, not a per-month breakdown. The month
 * rows are therefore built from the twelve monthly reports; a month the API
 * cannot answer is simply left out.
 */
export const yearMonthsQuery = (year: number) =>
  queryOptions({
    queryKey: ['ritora', 'report', 'months', year],
    queryFn: async (): Promise<MileageReport[]> => {
      const results = await Promise.allSettled(
        Array.from({ length: 12 }, (_, index) => monthlyFn({ data: { year, month: index + 1 } })),
      );
      return results.filter((result) => result.status === 'fulfilled').map((result) => result.value).filter((report): report is MileageReport => report !== null);
    },
    staleTime: 60_000,
  });
