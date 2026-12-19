import { describe, expect, it } from 'vitest';
import { hashData, reconcile, pageUsesGroups, type Meta, type RemoteDeviceSync } from './deviceSync';

const empty: Meta = { userId: null, groups: {} };
const T0 = Date.parse('2026-12-19T08:00:00Z');
const T1 = Date.parse('2026-12-19T09:00:00Z');
const T2 = Date.parse('2026-12-19T10:00:00Z');

const remoteOf = (groups: RemoteDeviceSync['groups']): RemoteDeviceSync => ({ v: 1, groups });

describe('deviceSync.reconcile', () => {
  it('pushes local data the account has never seen', () => {
    const r = reconcile({ qada: { q: '{"fajr":3}' } }, empty, null, 'u1', T1);
    expect(r.push.qada.data).toEqual({ q: '{"fajr":3}' });
    expect(r.apply).toEqual({});
    expect(r.meta.groups.qada.updatedAt).toBe(T1);
  });

  it('a device that never synced takes the account copy', () => {
    const remote = remoteOf({ tasbih: { data: { t: '99' }, updatedAt: new Date(T0).toISOString() } });
    const r = reconcile({ tasbih: { t: '0' } }, empty, remote, 'u1', T2);
    expect(r.apply.tasbih).toEqual({ t: '99' });
    expect(r.push).toEqual({});
  });

  it('a change made on this device after the account copy wins', () => {
    const meta: Meta = { userId: 'u1', groups: { tasbih: { hash: hashData({ t: '99' }), updatedAt: T0 } } };
    const remote = remoteOf({ tasbih: { data: { t: '99' }, updatedAt: new Date(T0).toISOString() } });
    const r = reconcile({ tasbih: { t: '120' } }, meta, remote, 'u1', T2);
    expect(r.push.tasbih.data).toEqual({ t: '120' });
    expect(r.apply).toEqual({});
  });

  it('a newer change from another device wins over an unchanged local copy', () => {
    const meta: Meta = { userId: 'u1', groups: { names: { hash: hashData({ n: '[1]' }), updatedAt: T0 } } };
    const remote = remoteOf({ names: { data: { n: '[1,2]' }, updatedAt: new Date(T1).toISOString() } });
    const r = reconcile({ names: { n: '[1]' } }, meta, remote, 'u1', T2);
    expect(r.apply.names).toEqual({ n: '[1,2]' });
    expect(r.meta.groups.names.updatedAt).toBe(T1);
  });

  it('does nothing when both sides match', () => {
    const data = { s: 'x' };
    const meta: Meta = { userId: 'u1', groups: { saved: { hash: hashData(data), updatedAt: T1 } } };
    const remote = remoteOf({ saved: { data, updatedAt: new Date(T1).toISOString() } });
    const r = reconcile({ saved: data }, meta, remote, 'u1', T2);
    expect(r.apply).toEqual({});
    expect(r.push).toEqual({});
  });

  it('treats a different signed-in account as a fresh start', () => {
    const meta: Meta = { userId: 'other', groups: { qada: { hash: 'zzz', updatedAt: T2 } } };
    const remote = remoteOf({ qada: { data: { q: 'mine' }, updatedAt: new Date(T0).toISOString() } });
    const r = reconcile({ qada: { q: 'theirs' } }, meta, remote, 'u1', T2);
    expect(r.apply.qada).toEqual({ q: 'mine' });
  });

  it('knows which pages read which groups', () => {
    expect(pageUsesGroups('/tasbeeh', ['tasbih'])).toBe(true);
    expect(pageUsesGroups('/adhkar/library', ['saved'])).toBe(true);
    expect(pageUsesGroups('/quran', ['tasbih', 'qada'])).toBe(false);
  });
});
