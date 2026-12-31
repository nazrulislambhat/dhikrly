import { describe, expect, it } from 'vitest';
import {
  CONFIRMATIONS_TO_APPROVE,
  REJECTIONS_TO_REJECT,
  communityRowToNormalized,
  communityRowToPending,
  computeCommunityStatus,
  validateCommunityMasjidInput,
} from './community';

describe('Community masjids', () => {
  it('validates clean submissions and rejects non-Muslim or invalid entries', () => {
    const valid = validateCommunityMasjidInput({
      name: '  Abu Hanifa Masjid  ',
      nameAr: 'مسجد ابو حنیفہ',
      address: 'Budshah Nagar, Natipora, Srinagar',
      lat: 34.0394,
      lng: 74.8146,
      facilities: ['Wuḍū Area', 'Not Allowed Facility', 'Wuḍū Area'],
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.name).toBe('Abu Hanifa Masjid');
      expect(valid.data.facilities).toEqual(['Wuḍū Area']);
    }

    expect(validateCommunityMasjidInput({ name: 'ab', lat: 34.03, lng: 74.81 }).ok).toBe(false);
    expect(validateCommunityMasjidInput({ name: 'Hanuman Temple', lat: 34.03, lng: 74.81 }).ok).toBe(false);
    expect(validateCommunityMasjidInput({ name: 'Masjid Noor', lat: 0, lng: 0 }).ok).toBe(false);
  });

  it('promotes to approved at threshold and rejects when enough nearby users reject', () => {
    expect(computeCommunityStatus(1, 0)).toBe('pending');
    expect(computeCommunityStatus(CONFIRMATIONS_TO_APPROVE, 0)).toBe('approved');
    expect(computeCommunityStatus(1, REJECTIONS_TO_REJECT)).toBe('rejected');
    expect(computeCommunityStatus(2, 2)).toBe('rejected');
    expect(computeCommunityStatus(3, 2)).toBe('approved');
  });

  it('converts database rows into normalized approved and pending records', () => {
    const row = {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Abu Hanifa Masjid',
      name_ar: null,
      address: 'Budshah Nagar, Natipora',
      lat: 34.0394,
      lng: 74.8146,
      facilities: ['Wuḍū Area'],
      status: 'approved' as const,
      confirmations_count: 2,
      rejections_count: 0,
      submitted_by: 'user-1',
    };

    const norm = communityRowToNormalized(row, 34.0394, 74.8146);
    expect(norm.id).toBe('community:11111111-1111-4111-8111-111111111111');
    expect(norm.provider).toBe('community');
    expect(norm.verified).toBe(true);
    expect(norm.distanceMeters).toBe(0);

    const pending = communityRowToPending({ ...row, status: 'pending', confirmations_count: 1 }, 34.041, 74.8146);
    expect(pending.confirmations).toBe(1);
    expect(pending.neededConfirmations).toBe(CONFIRMATIONS_TO_APPROVE);
    expect(pending.distance).toBeGreaterThan(0);
  });
});
