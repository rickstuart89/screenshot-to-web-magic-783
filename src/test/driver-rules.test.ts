import { describe,expect,it } from 'vitest';
import { acceptedGpsDistance,tripSchema,workSchema,elapsedSeconds,csvCell,type Trip } from '@/features/driver/domain';
import { MockKiaAdapter,UnavailableKiaAdapter } from '@/features/driver/vehicle-adapter';
const base={vehicle_id:'00000000-0000-4000-8000-000000000001',project_id:null,category:'business' as const,start_location:'A',end_location:'B',distance:10,start_odometer:null,end_odometer:null,notes:''};
describe('driver rules',()=>{
 it('rejects trips ending before they start',()=>expect(tripSchema.safeParse({...base,start_at:'2026-01-01T10:00:00Z',end_at:'2026-01-01T09:00:00Z'}).success).toBe(false));
 it('rejects lower ending odometer',()=>expect(tripSchema.safeParse({...base,start_at:'2026-01-01T09:00:00Z',end_at:'2026-01-01T10:00:00Z',start_odometer:100,end_odometer:90}).success).toBe(false));
 it('rejects work ending before it starts',()=>expect(workSchema.safeParse({project_id:null,customer:'',description:'Montage',start_at:'2026-01-01T10:00:00Z',end_at:'2026-01-01T09:00:00Z'}).success).toBe(false));
 it('ignores GPS jitter and impossible jumps',()=>{const a={latitude:52,longitude:5,accuracy:5,timestamp:0};expect(acceptedGpsDistance(a,{...a,latitude:52.00001,timestamp:5000})).toBe(0);expect(acceptedGpsDistance(a,{...a,latitude:53,timestamp:5000})).toBe(0);expect(acceptedGpsDistance(a,{...a,latitude:52.001,timestamp:10000})).toBeGreaterThan(0.1);});
 it('excludes pauses from trip duration',()=>expect(elapsedSeconds({start_at:'2026-01-01T09:00:00Z',end_at:'2026-01-01T10:00:00Z',paused_seconds:600,status:'completed',paused_at:null} as Trip)).toBe(3000));
 it('reports no Kia data without official access',async()=>expect(await new UnavailableKiaAdapter().getOdometer()).toBeNull());
 it('labels mock readings as mock',async()=>expect((await new MockKiaAdapter({odometer:5}).getOdometer())?.source).toBe('mock'));
 it('neutralises spreadsheet formulas',()=>expect(csvCell('=SUM(A1)')).toBe('"\'=SUM(A1)"'));
});
