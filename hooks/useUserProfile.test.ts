import { describe, it, expect } from 'vitest';
import {
  computeInitials,
  resolveProfileData,
  PROFILE_STORAGE_KEY,
} from '@/hooks/useUserProfile';

describe('useUserProfile resolver and helpers', () => {
  it('computes initials correctly from multi-word names', () => {
    expect(computeInitials('Nazrul Islam')).toBe('NI');
    expect(computeInitials('Abu Bakr As-Siddiq')).toBe('AA');
    expect(computeInitials('Zaid')).toBe('ZA');
  });

  it('falls back to email prefix when name is absent', () => {
    expect(computeInitials('', 'pilgrim@dhikrly.app')).toBe('PI');
    expect(computeInitials(undefined, 'user123@gmail.com')).toBe('US');
  });

  it('falls back to default initial when both name and email are empty', () => {
    expect(computeInitials('', '')).toBe('U');
    expect(computeInitials(undefined, undefined)).toBe('U');
  });

  it('resolves avatar and display name with local storage precedence', () => {
    const local = {
      displayName: 'Custom User',
      avatarUrl: 'data:image/jpeg;base64,localcustomavatar',
    };
    const userMeta = {
      full_name: 'OAuth User',
      avatar_url: 'https://lh3.googleusercontent.com/oauth-photo',
    };

    const result = resolveProfileData(local, userMeta, 'user@example.com');
    expect(result.displayName).toBe('Custom User');
    expect(result.avatarUrl).toBe('data:image/jpeg;base64,localcustomavatar');
    expect(result.initials).toBe('CU');
  });

  it('falls back to OAuth avatar and name when local storage is empty', () => {
    const local = {};
    const userMeta = {
      full_name: 'Omar Farooq',
      avatar_url: 'https://google.com/avatar.jpg',
    };

    const result = resolveProfileData(local, userMeta, 'omar@example.com');
    expect(result.displayName).toBe('Omar Farooq');
    expect(result.avatarUrl).toBe('https://google.com/avatar.jpg');
    expect(result.initials).toBe('OF');
  });

  it('handles Google picture metadata field', () => {
    const local = {};
    const userMeta = {
      name: 'Aisha',
      picture: 'https://google.com/picture.jpg',
    };

    const result = resolveProfileData(local, userMeta, 'aisha@example.com');
    expect(result.displayName).toBe('Aisha');
    expect(result.avatarUrl).toBe('https://google.com/picture.jpg');
    expect(result.initials).toBe('AI');
  });

  it('PROFILE_STORAGE_KEY matches app settings constant', () => {
    expect(PROFILE_STORAGE_KEY).toBe('dhikrly_profile_settings_v1');
  });
});
