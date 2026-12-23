import {
  ValidationError,
  addDays,
  addMinutes,
  isAtOrAfter,
  isBefore,
  type Instant,
} from '../../../shared/domain';
import {
  requirePolicy,
  requirePricing,
  type Disclosure,
  type Job,
  type JobCanceller,
  type ShortlistSummary,
} from './job';
import { isFeeWaived } from './pricing';

export type PoolSettlementDecision =
  'not-applicable' | 'wait' | 'start-panel' | 'extend' | 'request-decision' | 'cancel-refund';

/**
 * What to do with a Job in `pool-settling` (any other status → 'not-applicable').
 * 'wait' until BOTH: now >= applicationsCloseAt + screeningSessionMinutes, and no running
 * sessions or held seats remain. Then, with p = passedCount and n = openings:
 *   p >= n + 4                    → 'start-panel'
 *   extension not used yet        → 'extend'
 *   p >= minimumProceedPool       → 'request-decision'
 *   otherwise                     → 'cancel-refund'
 */
export function decidePoolSettlement(job: Job, now: Instant): PoolSettlementDecision {
  if (job.status !== 'pool-settling' || job.applicationsCloseAt === null) {
    return 'not-applicable';
  }
  const policy = requirePolicy(job);
  const settlesAt = addMinutes(job.applicationsCloseAt, policy.screeningSessionMinutes);
  if (isBefore(now, settlesAt) || job.intake.runningCount > 0 || job.intake.heldCount > 0) {
    return 'wait';
  }
  const pool = job.intake.passedCount;
  if (pool >= job.openings + 4) {
    return 'start-panel';
  }
  if (!job.extensionUsed) {
    return 'extend';
  }
  if (pool >= policy.minimumProceedPool) {
    return 'request-decision';
  }
  return 'cancel-refund';
}

/**
 * Whether cancelling refunds the Evaluation Fee.
 * - Fee Waiver frozen on the Job: never (nothing was charged). An admin may pass null or false;
 *   true → ValidationError adminRefund:fee-waived.
 * - client: refund iff Panel Start has not happened (panelStartedAt === null).
 * - system: always true (system cancels only when Sieve cannot deliver or the Client never decided).
 * - admin: `adminRefund` decides; it must be a boolean (ValidationError adminRefund:required otherwise).
 * Throws InvariantViolationError('job-pricing-missing') for a Job that was never approved.
 */
export function refundDueOnCancel(
  job: Job,
  by: JobCanceller,
  adminRefund: boolean | null,
): boolean {
  if (isFeeWaived(requirePricing(job))) {
    if (by === 'admin' && adminRefund === true) {
      throw new ValidationError([{ path: 'adminRefund', code: 'fee-waived' }]);
    }
    return false;
  }
  switch (by) {
    case 'client':
      return job.panelStartedAt === null;
    case 'system':
      return true;
    case 'admin':
      if (adminRefund === null) {
        throw new ValidationError([{ path: 'adminRefund', code: 'required' }]);
      }
      return adminRefund;
  }
}

export type EscalationExpiryDecision = 'not-escalated' | 'not-due' | 'deliver-ranking';

/**
 * For the scheduled sweep: what happens when an Inconclusive Panel's grace period ends —
 * 'deliver-ranking' (the Winning Trio's ranking, with the below-threshold disclosure).
 */
export function decideEscalationExpiry(job: Job, now: Instant): EscalationExpiryDecision {
  if (job.status !== 'escalated' || job.escalation === null) {
    return 'not-escalated';
  }
  if (!isAtOrAfter(now, job.escalation.deadline)) {
    return 'not-due';
  }
  return 'deliver-ranking';
}

/** Shortlist target size: min(openings + 2, number of ranked Applications). */
export function shortlistTarget(job: Job, rankedCount: number): number {
  return Math.min(job.openings + 2, rankedCount);
}

/**
 * When the payment window closes: approvedAt + paymentWindowDays, or null for a Job never approved.
 * The one definition shared by the sweep (isPaymentWindowExpired) and expireUnpaidJob.
 */
export function paymentWindowClosesAt(job: Job): Instant | null {
  if (job.approvedAt === null) {
    return null;
  }
  return addDays(job.approvedAt, requirePolicy(job).paymentWindowDays);
}

/**
 * True when the Job is past its payment window (sweep then fires `expire-unpaid`).
 * Always false under a Fee Waiver: a waived Job owes nothing, so it never expires unpaid.
 */
export function isPaymentWindowExpired(job: Job, now: Instant): boolean {
  if (job.status !== 'awaiting-payment') {
    return false;
  }
  const closesAt = paymentWindowClosesAt(job);
  if (closesAt === null || isFeeWaived(requirePricing(job))) {
    return false;
  }
  return isAtOrAfter(now, closesAt);
}

/**
 * The disclosures a Shortlist implies (D31, D32): 'tied-at-cutoff' when it is larger than the target
 * (Applications tied at the cut-off), 'ranking-exhausted' when it is smaller (withdrawals emptied the ranking).
 */
export function shortlistDisclosures(summary: ShortlistSummary): readonly Disclosure[] {
  if (summary.shortlistedCount > summary.target) {
    return ['tied-at-cutoff'];
  }
  return summary.shortlistedCount < summary.target ? ['ranking-exhausted'] : [];
}
