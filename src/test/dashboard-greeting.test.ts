import { describe, expect, it } from 'vitest';
import { dashboardGreeting } from '@/features/ritora/dashboard-greeting';

function atHour(hour: number): Date {
  return new Date(2026, 11, 21, hour, 0, 0);
}

describe('dashboard greeting', () => {
  it('says good morning from 05:00 until 12:00', () => {
    expect(dashboardGreeting(atHour(5))).toBe('Good morning');
    expect(dashboardGreeting(atHour(11))).toBe('Good morning');
  });

  it('says good afternoon from 12:00 until 18:00', () => {
    expect(dashboardGreeting(atHour(12))).toBe('Good afternoon');
    expect(dashboardGreeting(atHour(17))).toBe('Good afternoon');
  });

  it('says good evening from 18:00 until 22:00', () => {
    expect(dashboardGreeting(atHour(18))).toBe('Good evening');
    expect(dashboardGreeting(atHour(21))).toBe('Good evening');
  });

  it('says good night from 22:00 until 01:00', () => {
    expect(dashboardGreeting(atHour(22))).toBe('Good night');
    expect(dashboardGreeting(atHour(0))).toBe('Good night');
  });

  it('uses the midnight-oil joke from 01:00 until 05:00', () => {
    expect(dashboardGreeting(atHour(1))).toBe('Burning the midnight oil?');
    expect(dashboardGreeting(atHour(4))).toBe('Burning the midnight oil?');
  });
});
