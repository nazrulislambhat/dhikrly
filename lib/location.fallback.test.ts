import { describe, expect, it } from 'vitest';
import { locationForTimeZone, MAKKAH_LOCATION } from './dailySanctuary';

describe('location fallback from the device time zone', () => {
  it('keeps the zone it matched on', () => {
    const paris = locationForTimeZone('Europe/Paris');
    expect(paris.city).toBe('Paris');
    expect(paris.timezone).toBe('Europe/Paris');
  });

  it('uses Makkah with Makkah’s own zone for an unknown zone', () => {
    const loc = locationForTimeZone('Etc/UTC');
    expect(loc).toEqual(MAKKAH_LOCATION);
    expect(loc.timezone).toBe('Asia/Riyadh');
  });

  it('uses Makkah when no zone is known', () => {
    expect(locationForTimeZone(undefined).timezone).toBe('Asia/Riyadh');
    expect(locationForTimeZone('').city).toBe('Makkah');
  });
});
