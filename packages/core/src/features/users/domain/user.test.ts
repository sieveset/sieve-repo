import { describe, expect, it } from 'vitest';
import { asRoleId, asUserId, instant } from '../../../shared/domain';
import { toReviewerProfile, type User } from './user';

const REVIEWER: User = {
  id: asUserId('reviewer-1'),
  roles: ['reviewer'],
  reviewer: {
    active: true,
    qualifications: [{ roleId: asRoleId('data-analyst'), tier: 'senior' }],
    conflictClientIds: [asUserId('client-1')],
    volunteerAgreement: {
      program: 'pilot',
      termsVersion: '2026-10',
      agreedAt: instant(1_000),
      recordedBy: 'reviewer',
      revokedAt: null,
    },
  },
};

describe('toReviewerProfile', () => {
  it("builds Reviewer Eligibility's profile from a reviewer's details, under the user's id", () => {
    expect(toReviewerProfile(REVIEWER)).toEqual({
      userId: 'reviewer-1',
      active: true,
      qualifications: [{ roleId: 'data-analyst', tier: 'senior' }],
      conflictClientIds: ['client-1'],
      volunteerAgreement: {
        program: 'pilot',
        termsVersion: '2026-10',
        agreedAt: 1_000,
        recordedBy: 'reviewer',
        revokedAt: null,
      },
    });
  });

  it('gives no profile for a user without reviewer details', () => {
    const client: User = { id: asUserId('client-1'), roles: ['client'], reviewer: null };

    expect(toReviewerProfile(client)).toBeNull();
  });
});
