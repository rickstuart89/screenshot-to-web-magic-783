import { auth, defineMcp } from '@lovable.dev/mcp-js';
import getMileageReportTool from './tools/get-mileage-report';
import getTripTool from './tools/get-trip';
import listTripsTool from './tools/list-trips';
import listVehiclesTool from './tools/list-vehicles';

// Vite inlines the stable project ref; the runtime backend address may be a proxy the issuer check rejects.
const projectRef = import.meta.env['VITE_SUPABASE_PROJECT_ID'] ?? 'project-ref-unset';

/**
 * What assistants can do with a MilesToBooks account after the user signs in and approves the connection.
 * Read-only on purpose; location visits are not offered here.
 */
export default defineMcp({
  name: 'ritora',
  title: 'MilesToBooks',
  version: '0.1.0',
  instructions:
    'Read-only access to the signed-in MilesToBooks account: trips, vehicles and mileage reports. All distances are kilometres. Never describe a trip as business unless its classification is business; pending means the user has not classified it yet.',
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: 'authenticated',
  }),
  tools: [listTripsTool, getTripTool, listVehiclesTool, getMileageReportTool],
});
