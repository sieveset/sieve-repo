import {
  GuardViolationError,
  assertCommandActor,
  isPositiveMoney,
  throwIfIssues,
  type Actor,
  type ApplicationId,
  type Instant,
  type JobId,
  type Money,
  type ValidationIssue,
} from '../../../shared/domain';
import { JOB_MACHINE, type Job } from '../../jobs/domain';

/** Client-reported research data. Never changes any state. */
export interface HireOutcome {
  readonly jobId: JobId;
  readonly reportedAt: Instant;
  readonly hiredApplicationIds: readonly ApplicationId[];
  /** 1..5, or null if the Client did not rate. */
  readonly satisfaction: number | null;
  /** Only with consent; null otherwise. */
  readonly compensation: Money | null;
  readonly consentToResearch: boolean;
  /**
   * Shortlisted Applications the Client could not engage because they were no longer available —
   * measures the cost of not reconfirming availability (D32).
   */
  readonly unavailableWhenContacted: readonly ApplicationId[];
}

/**
 * Records a Hire Outcome for a delivered Job (client owner).
 * GuardViolationError 'job-not-delivered'; ActorNotAllowedError (command 'record-hire-outcome'):
 * 'actor-kind' unless a client, 'not-owner' unless the owning client.
 * ValidationError: hiredApplicationIds:not-shortlisted | duplicate; satisfaction:out-of-range;
 * compensation:requires-consent; compensation:not-positive;
 * unavailableWhenContacted:not-shortlisted | duplicate.
 */
export function recordHireOutcome(
  input: {
    readonly job: Job;
    readonly shortlistedApplicationIds: readonly ApplicationId[];
    readonly hiredApplicationIds: readonly ApplicationId[];
    readonly satisfaction: number | null;
    readonly compensation: Money | null;
    readonly consentToResearch: boolean;
    readonly unavailableWhenContacted: readonly ApplicationId[];
  },
  actor: Actor,
  now: Instant,
): HireOutcome {
  assertCommandActor(JOB_MACHINE, 'record-hire-outcome', actor, ['client'], input.job.clientId);
  if (input.job.status !== 'delivered') {
    throw new GuardViolationError(['job-not-delivered']);
  }
  const issues: ValidationIssue[] = [];
  if (input.hiredApplicationIds.some((id) => !input.shortlistedApplicationIds.includes(id))) {
    issues.push({ path: 'hiredApplicationIds', code: 'not-shortlisted' });
  }
  if (new Set(input.hiredApplicationIds).size !== input.hiredApplicationIds.length) {
    issues.push({ path: 'hiredApplicationIds', code: 'duplicate' });
  }
  if (
    input.satisfaction !== null &&
    (!Number.isSafeInteger(input.satisfaction) || input.satisfaction < 1 || input.satisfaction > 5)
  ) {
    issues.push({ path: 'satisfaction', code: 'out-of-range' });
  }
  if (input.compensation !== null && !input.consentToResearch) {
    issues.push({ path: 'compensation', code: 'requires-consent' });
  }
  if (input.compensation !== null && !isPositiveMoney(input.compensation)) {
    issues.push({ path: 'compensation', code: 'not-positive' });
  }
  const unavailable = input.unavailableWhenContacted;
  if (unavailable.some((id) => !input.shortlistedApplicationIds.includes(id))) {
    issues.push({ path: 'unavailableWhenContacted', code: 'not-shortlisted' });
  }
  if (new Set(unavailable).size !== unavailable.length) {
    issues.push({ path: 'unavailableWhenContacted', code: 'duplicate' });
  }
  throwIfIssues(issues);
  return {
    jobId: input.job.id,
    reportedAt: now,
    hiredApplicationIds: input.hiredApplicationIds,
    satisfaction: input.satisfaction,
    compensation: input.compensation,
    consentToResearch: input.consentToResearch,
    unavailableWhenContacted: unavailable,
  };
}
