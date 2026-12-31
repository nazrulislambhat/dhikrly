import { describe, expect, it } from 'vitest';
import { cleanOrigin, hostRoute, isNonProductionEnv, isSitePath } from './hosts';

const origins = { site: 'https://dhikrly.com', app: 'https://app.dhikrly.com' };
const route = (host: string, path: string, search = '') => hostRoute(host, path, search, origins);

describe('two hosts', () => {
  it('serves everything everywhere until both origins are set', () => {
    expect(hostRoute('dhikrly.com', '/today', '', { site: '', app: '' })).toEqual({ action: 'next' });
    expect(hostRoute('dhikrly.com', '/today', '', { site: 'https://dhikrly.com', app: '' })).toEqual({ action: 'next' });
  });

  it('sends app pages on dhikrly.com to the app, with their query', () => {
    expect(route('dhikrly.com', '/today')).toEqual({ action: 'redirect', to: 'https://app.dhikrly.com/today' });
    expect(route('www.dhikrly.com', '/quran/18', '?ayah=10')).toEqual({
      action: 'redirect',
      to: 'https://app.dhikrly.com/quran/18?ayah=10',
    });
    expect(route('DHIKRLY.COM', '/auth/callback', '?code=x')).toEqual({
      action: 'redirect',
      to: 'https://app.dhikrly.com/auth/callback?code=x',
    });
  });

  it('keeps the website on dhikrly.com', () => {
    for (const p of ['/', '/about', '/download', '/privacy-policy', '/terms', '/changelog']) {
      expect(route('dhikrly.com', p)).toEqual({ action: 'next' });
    }
  });

  it('opens the app on Today and sends website pages back', () => {
    expect(route('app.dhikrly.com', '/')).toEqual({ action: 'rewrite', path: '/today' });
    expect(route('app.dhikrly.com', '/salah')).toEqual({ action: 'next' });
    expect(route('app.dhikrly.com', '/privacy-policy')).toEqual({
      action: 'redirect',
      to: 'https://dhikrly.com/privacy-policy',
    });
  });

  it('serves the API, the handoff and files on both', () => {
    for (const host of ['dhikrly.com', 'app.dhikrly.com']) {
      for (const p of ['/api/quran', '/api/masjids', '/handoff', '/sw.js', '/manifest.json', '/brand/sun/mark.svg', '/_next/static/x.js']) {
        expect(route(host, p)).toEqual({ action: 'next' });
      }
    }
  });

  it('leaves other hosts alone (previews, localhost)', () => {
    expect(route('dhikrly-git-develop.vercel.app', '/today')).toEqual({ action: 'next' });
    expect(route('localhost:3100', '/')).toEqual({ action: 'next' });
  });

  it('knows website paths by whole segment', () => {
    expect(isSitePath('/about')).toBe(true);
    expect(isSitePath('/about/team')).toBe(true);
    expect(isSitePath('/aboutness')).toBe(false);
    expect(isSitePath('/today')).toBe(false);
  });

  it('reads origins written with a trailing slash or spaces', () => {
    expect(cleanOrigin('https://app.dhikrly.com/')).toBe('https://app.dhikrly.com');
    expect(cleanOrigin(' https://dhikrly.com ')).toBe('https://dhikrly.com');
    expect(cleanOrigin('not a url')).toBe('');
    expect(cleanOrigin(undefined)).toBe('');
  });

  it('detects preview and development environments to disable production host splitting', () => {
    expect(isNonProductionEnv({ nextPublicVercelEnv: 'preview' })).toBe(true);
    expect(isNonProductionEnv({ vercelEnv: 'development' })).toBe(true);
    expect(isNonProductionEnv({ nextPublicVercelEnv: 'production' })).toBe(false);
    expect(isNonProductionEnv({ nextPublicVercelEnv: '', vercelEnv: '' })).toBe(false);
  });
});
