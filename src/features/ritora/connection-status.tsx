import { Wifi, WifiOff } from 'lucide-react';

export function ConnectionStatus({ reachable, linked, pairingError = false }: { reachable: boolean; linked?: boolean; pairingError?: boolean }) {
  if (!reachable) {
    return <div className="connection-bar down" role="alert"><WifiOff />MilesToBooks is not reachable right now. Your iPhone pairing status cannot be confirmed.</div>;
  }
  return (
    <div className={`connection-bar ${linked === true && !pairingError ? 'ok' : ''}`} role="status">
      <Wifi />
      <span>
        MilesToBooks is reachable.{' '}
        {pairingError ? 'Your iPhone pairing status could not be checked. Try Refresh status in Settings.'
          : linked === undefined ? 'Checking iPhone pairing…'
          : linked ? 'Your iPhone is paired. This does not confirm it is online or that trips have synced.'
          : 'No iPhone paired. Open Settings → iPhone pairing to connect your phone.'}
      </span>
    </div>
  );
}