import { queryOptions } from '@tanstack/react-query';
import { getCompany } from './company.functions';
export const companyQuery = queryOptions({ queryKey: ['company'], queryFn: () => getCompany(), staleTime: 15000 });
export type CompanyData = Awaited<ReturnType<typeof getCompany>>;
