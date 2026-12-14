import { describe, expect, it } from 'vitest';
import { crawlOfflinePack, discoverAssets, isRetryable } from './offlinePackCrawl';

type Reply = { status: number; body?: string; type?: string; redirected?: boolean } | 'network-error';

function fakeServer(script: Record<string, Reply[]>) {
  const calls: Record<string, number> = {};
  const fetch = async (url: string) => {
    calls[url] = (calls[url] ?? 0) + 1;
    const replies = script[url] ?? [{ status: 404 }];
    const reply = replies[Math.min(calls[url] - 1, replies.length - 1)];
    if (reply === 'network-error') throw new TypeError('Failed to fetch');
    const res = new Response(reply.body ?? '', {
      status: reply.status,
      headers: { 'content-type': reply.type ?? 'text/html' },
    });
    if (reply.redirected) Object.defineProperty(res, 'redirected', { value: true });
    return res;
  };
  const stored = new Map<string, Response>();
  const cache = { put: async (url: RequestInfo | URL, res: Response) => void stored.set(String(url), res) };
  return { fetch, cache, calls, stored };
}

const noSleep = async () => {};

describe('offline pack crawl', () => {
  it('retries a dropped connection and saves the page', async () => {
    const s = fakeServer({ '/salah': ['network-error', { status: 503 }, { status: 200, body: '<p>ok</p>' }] });
    const result = await crawlOfflinePack(['/salah'], { ...s, sleep: noSleep });
    expect(result.failed).toEqual([]);
    expect(s.calls['/salah']).toBe(3);
    expect(s.stored.has('/salah')).toBe(true);
  });

  it('gives up after three attempts and reports the page', async () => {
    const s = fakeServer({ '/salah': ['network-error'] });
    const result = await crawlOfflinePack(['/salah'], { ...s, sleep: noSleep });
    expect(result.failed).toEqual(['/salah']);
    expect(s.calls['/salah']).toBe(3);
  });

  it('does not retry a missing file', async () => {
    const s = fakeServer({});
    const result = await crawlOfflinePack(['/gone.wav'], { ...s, sleep: noSleep });
    expect(result.failed).toEqual(['/gone.wav']);
    expect(s.calls['/gone.wav']).toBe(1);
  });

  it('follows scripts referenced by a page and stores redirected pages as plain responses', async () => {
    const s = fakeServer({
      '/': [{ status: 200, body: '<script src="/_next/static/chunks/a.js"></script>', redirected: true }],
      '/_next/static/chunks/a.js': [{ status: 200, body: 'x', type: 'application/javascript' }],
    });
    const result = await crawlOfflinePack(['/'], { ...s, sleep: noSleep });
    expect(result).toMatchObject({ saved: 2, total: 2, failed: [] });
    expect(s.stored.get('/')?.redirected).toBe(false);
  });

  it('classifies retryable statuses', () => {
    expect([null, 408, 429, 500, 503].every(isRetryable)).toBe(true);
    expect([400, 403, 404].some(isRetryable)).toBe(false);
  });

  it('finds Next assets and Google font stylesheets', () => {
    const html =
      '<link href="/_next/static/css/a.css"><link href="https://fonts.googleapis.com/css2?family=Inter&amp;display=swap">';
    expect(discoverAssets('/', 'text/html', html)).toEqual([
      '/_next/static/css/a.css',
      'https://fonts.googleapis.com/css2?family=Inter&display=swap',
    ]);
  });
});
