import {
  isAtOrAfter,
  isBlank,
  isBefore,
  throwIfIssues,
  type Instant,
  type ValidationIssue,
} from '../../../shared/domain';

/**
 * A Reviewer's recorded consent to review without pay (D34). Created only from the Reviewer's explicit
 * consent (or by an Admin on a recorded consent); revocable only by an Admin. Every invitation Sieve sends
 * while it is active is a volunteer review, and stays one after revocation.
 */
export interface VolunteerAgreement {
  /** The programme volunteered for, e.g. 'pilot'. */
  readonly program: string;
  /** Version of the volunteer terms the Reviewer agreed to. */
  readonly termsVersion: string;
  readonly agreedAt: Instant;
  readonly recordedBy: 'reviewer' | 'admin';
  readonly revokedAt: Instant | null;
}

/**
 * ValidationError: program:required, termsVersion:required (blank after trimming);
 * revokedAt:before-agreement (revokedAt < agreedAt).
 */
export function validateVolunteerAgreement(agreement: VolunteerAgreement): void {
  const issues: ValidationIssue[] = [];
  if (isBlank(agreement.program)) {
    issues.push({ path: 'program', code: 'required' });
  }
  if (isBlank(agreement.termsVersion)) {
    issues.push({ path: 'termsVersion', code: 'required' });
  }
  if (agreement.revokedAt !== null && isBefore(agreement.revokedAt, agreement.agreedAt)) {
    issues.push({ path: 'revokedAt', code: 'before-agreement' });
  }
  throwIfIssues(issues);
}

/** True from agreedAt (inclusive) until revokedAt (exclusive). */
export function isVolunteerAgreementActive(
  agreement: VolunteerAgreement | null,
  now: Instant,
): boolean {
  if (agreement === null || isBefore(now, agreement.agreedAt)) {
    return false;
  }
  return agreement.revokedAt === null || !isAtOrAfter(now, agreement.revokedAt);
}
