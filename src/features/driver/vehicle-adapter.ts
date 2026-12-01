export type Signal<T>={source:'kia'|'manual'|'gps'|'mock';value:T}|null;
export interface VehicleIntegration { getVehicleStatus():Promise<Signal<string>>; getOdometer():Promise<Signal<number>>; getVehicleLocation():Promise<Signal<{latitude:number;longitude:number}>>; getIgnitionStatus():Promise<Signal<boolean>>; getBatteryStatus():Promise<Signal<number>>; }
export class UnavailableKiaAdapter implements VehicleIntegration { async getVehicleStatus(){return null;} async getOdometer(){return null;} async getVehicleLocation(){return null;} async getIgnitionStatus(){return null;} async getBatteryStatus(){return null;} }
/** Explicitly injected test fixture, never connected to production UI. */
export class MockKiaAdapter extends UnavailableKiaAdapter { constructor(private fixture:{odometer:number}){super();} override async getOdometer():Promise<Signal<number>> {return {source:'mock',value:this.fixture.odometer};} }
