/**
 * Instant sync between a person's devices.
 *
 * After a device saves a change to the account it says "changed" on a private
 * broadcast channel for that account; the person's other open devices hear it
 * and fetch at once, so a change shows elsewhere within a second or two.
 * The message carries no data, only the nudge; the data still comes from the
 * account, with the usual checks. Realtime broadcast needs no database change.
 */

import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, hasSupabaseConfig } from '@/lib/supabase';

/** Fired by any code that has just saved something to the account. */
export const PUSHED_EVENT = 'dhikrly:pushed';

export function announcePushed(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(PUSHED_EVENT));
}

/* Writes made while applying data from the account are not local changes. */
let applyingRemote = 0;
export function applyingRemoteData(): boolean {
  return applyingRemote > 0;
}
export function withRemoteApply<T>(fn: () => T): T {
  applyingRemote += 1;
  try {
    return fn();
  } finally {
    applyingRemote -= 1;
  }
}

export function joinSyncChannel(userId: string, onRemoteChange: () => void): () => void {
  if (!hasSupabaseConfig || !userId) return () => {};
  const channel: RealtimeChannel = supabase.channel(`dhikrly-sync-${userId}`, {
    config: { broadcast: { self: false } },
  });
  channel.on('broadcast', { event: 'changed' }, () => onRemoteChange()).subscribe();

  let timer: ReturnType<typeof setTimeout> | null = null;
  const onPushed = () => {
    // Several saves in a burst become one nudge.
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void channel.send({ type: 'broadcast', event: 'changed', payload: { at: Date.now() } });
    }, 150);
  };
  window.addEventListener(PUSHED_EVENT, onPushed);

  return () => {
    if (timer) clearTimeout(timer);
    window.removeEventListener(PUSHED_EVENT, onPushed);
    void supabase.removeChannel(channel);
  };
}

/**
 * Calls onChange when this device writes one of the watched localStorage keys,
 * so the change can be saved to the account at once. Writes made while applying
 * data from the account are ignored. Returns a function that stops watching.
 */
export function watchLocalChanges(isWatched: (key: string) => boolean, onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const proto = Storage.prototype;
  const originalSet = proto.setItem;
  const originalRemove = proto.removeItem;
  const check = (store: Storage, key: string) => {
    if (store === window.localStorage && !applyingRemoteData() && isWatched(key)) onChange();
  };
  proto.setItem = function setItem(key: string, value: string) {
    originalSet.call(this, key, value);
    check(this, key);
  };
  proto.removeItem = function removeItem(key: string) {
    originalRemove.call(this, key);
    check(this, key);
  };
  return () => {
    proto.setItem = originalSet;
    proto.removeItem = originalRemove;
  };
}
