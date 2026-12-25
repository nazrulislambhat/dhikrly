import { describe, expect, it } from 'vitest';
import { detectPlatform, megabytes } from './platform';

describe('detectPlatform', () => {
  it('knows Android phones and tablets', () => {
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36')).toBe('android');
    expect(detectPlatform('Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/131 Safari/537.36')).toBe('android');
  });
  it('knows iPhone, and iPad even when it asks for the desktop page', () => {
    expect(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148')).toBe('ios');
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.2 Safari/605.1.15', 5)).toBe('ios');
  });
  it('treats computers as desktop', () => {
    expect(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.2 Safari/605.1.15', 0)).toBe('desktop');
    expect(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131 Safari/537.36')).toBe('desktop');
  });
  it('writes sizes in whole megabytes', () => {
    expect(megabytes(31_400_000)).toBe('31 MB');
    expect(megabytes(undefined)).toBe(null);
  });
});
