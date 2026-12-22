import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ConnectionStatus } from '@/features/ritora/connection-status';

afterEach(cleanup);
describe('Connection status distinguishes API availability from confirmed pairing', () => {
  it('does not claim pairing for an unpaired phone', () => {
    render(<ConnectionStatus reachable linked={false} />);
    expect(screen.getByRole('status')).toHaveTextContent('No iPhone paired.');
    expect(screen.getByRole('status')).not.toHaveClass('ok');
  });
  it('only displays confirmed pairing and never promises sync or online status', () => {
    render(<ConnectionStatus reachable linked />);
    expect(screen.getByRole('status')).toHaveTextContent('Your iPhone is paired. This does not confirm it is online or that trips have synced.');
  });
  it('does not turn an unknown pairing into an unpaired phone', () => {
    render(<ConnectionStatus reachable />);
    expect(screen.getByRole('status')).toHaveTextContent('Checking iPhone pairing');
    expect(screen.getByRole('status')).not.toHaveTextContent('No iPhone paired');
  });
  it('does not trust stale paired data after a failed check', () => {
    render(<ConnectionStatus reachable linked pairingError />);
    expect(screen.getByRole('status')).toHaveTextContent('pairing status could not be checked');
    expect(screen.getByRole('status')).not.toHaveClass('ok');
  });
  it('does not claim pairing when the API is unavailable', () => {
    render(<ConnectionStatus reachable={false} linked />);
    expect(screen.getByRole('alert')).toHaveTextContent('pairing status cannot be confirmed');
  });
});