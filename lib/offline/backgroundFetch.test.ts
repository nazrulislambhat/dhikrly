import { afterEach, describe, expect, it, vi } from 'vitest';
import { tryStartBackgroundFetch } from './resumableFetch';

describe('tryStartBackgroundFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  function stubBrowser(getRegistration: () => Promise<unknown>) {
    vi.stubGlobal('window', { BackgroundFetchManager: function BackgroundFetchManager() {} });
    vi.stubGlobal('navigator', {
      serviceWorker: {
        getRegistration,
        // `ready` never settles without an active worker; it must not be awaited.
        ready: new Promise(() => {}),
      },
    });
  }

  it('gives up straight away when no service worker is active', async () => {
    stubBrowser(() => Promise.resolve(undefined));
    const result = await tryStartBackgroundFetch('job', 'Juz 30', [{ canonicalUrl: 'https://x/1.mp3' }], 1000);
    expect(result).toEqual({ started: false });
  });

  it('gives up when the job is cancelled while waiting', async () => {
    stubBrowser(() => new Promise(() => {}));
    const controller = new AbortController();
    const pending = tryStartBackgroundFetch('job', 'Juz 30', [{ canonicalUrl: 'https://x/1.mp3' }], 1000, controller.signal);
    controller.abort();
    await expect(pending).resolves.toEqual({ started: false });
  });

  it('gives up after a short wait if the registration never answers', async () => {
    vi.useFakeTimers();
    stubBrowser(() => new Promise(() => {}));
    const pending = tryStartBackgroundFetch('job', 'Juz 30', [{ canonicalUrl: 'https://x/1.mp3' }], 1000);
    await vi.advanceTimersByTimeAsync(1600);
    await expect(pending).resolves.toEqual({ started: false });
  });
});
