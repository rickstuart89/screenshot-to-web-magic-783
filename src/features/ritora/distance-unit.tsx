import { createContext, useContext, type ReactNode } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { displaySettingsQuery } from './queries';
import type { DistanceUnit } from '@/lib/ritora/types';

const DistanceUnitContext = createContext<DistanceUnit>('km');

/** The signed-in account's display preference, loaded before any workspace page renders. */
export function DistanceUnitProvider({ children }: { children: ReactNode }) {
  const { data } = useSuspenseQuery(displaySettingsQuery);
  return <DistanceUnitContext.Provider value={data.distance_unit}>{children}</DistanceUnitContext.Provider>;
}

export function useDistanceUnit(): DistanceUnit {
  return useContext(DistanceUnitContext);
}
