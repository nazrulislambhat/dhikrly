import { describe, expect, it } from 'vitest';
import { addRemoteTicks, pageNeedsReload } from './accountSync';

describe('accountSync.addRemoteTicks', () => {
  it('adds ticks made on another device', () => {
    const r = addRemoteTicks({ '2026-12-19': { a: true } }, [{ date: '2026-12-19', checked: { a: true, b: true, c: false } }]);
    expect(r.merged['2026-12-19']).toEqual({ a: true, b: true });
    expect(r.changed).toBe(true);
  });

  it('never removes a tick this device has', () => {
    const r = addRemoteTicks({ '2026-12-19': { a: true } }, [{ date: '2026-12-19', checked: { a: false } }]);
    expect(r.merged['2026-12-19']).toEqual({ a: true });
    expect(r.changed).toBe(false);
  });

  it('brings in days this device has not seen', () => {
    const r = addRemoteTicks({}, [{ date: '2026-12-18', checked: { x: true } }]);
    expect(r.merged['2026-12-18']).toEqual({ x: true });
  });

  it('reloads only pages that read the changed data on open', () => {
    expect(pageNeedsReload('/today', ['adhkar'])).toBe(true);
    expect(pageNeedsReload('/adhkar', ['adhkar'])).toBe(false);
  });
});
