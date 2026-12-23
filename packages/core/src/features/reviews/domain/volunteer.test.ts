import { describe, expect, it } from 'vitest';
import { validationIssuesOf } from '../../../test-support/assertions';
import { at } from '../../../test-support/fixtures';
import type { VolunteerAgreement } from './index';
import { isVolunteerAgreementActive, validateVolunteerAgreement } from './index';

const AGREEMENT: VolunteerAgreement = {
  program: 'pilot',
  termsVersion: 'volunteer-terms-2026-11',
  agreedAt: at(0),
  recordedBy: 'reviewer',
  revokedAt: null,
};

const REVOKED: VolunteerAgreement = { ...AGREEMENT, revokedAt: at(5) };

describe('Volunteer Agreement', () => {
  it('is active from agreement until revocation', () => {
    expect(isVolunteerAgreementActive(null, at(1))).toBe(false);
    expect(isVolunteerAgreementActive(AGREEMENT, at(0))).toBe(true);
    expect(isVolunteerAgreementActive({ ...AGREEMENT, agreedAt: at(2) }, at(1))).toBe(false);
    expect(isVolunteerAgreementActive(REVOKED, at(4))).toBe(true);
    expect(isVolunteerAgreementActive(REVOKED, at(5))).toBe(false);
  });

  it('validates program, terms version and revocation order', () => {
    expect(() => {
      validateVolunteerAgreement(REVOKED);
    }).not.toThrow();
    expect(
      validationIssuesOf(() => {
        validateVolunteerAgreement({
          ...AGREEMENT,
          program: ' ',
          termsVersion: '',
          revokedAt: at(-1),
        });
      }),
    ).toEqual(['program:required', 'termsVersion:required', 'revokedAt:before-agreement']);
  });
});
