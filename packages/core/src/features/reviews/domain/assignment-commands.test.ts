import { describe, expect, it } from 'vitest';
import { jobIn } from '../../../test-support/job-builders';
import { assignmentIn } from '../../../test-support/review-builders';
import { SYSTEM_ACTOR, addHours, addMinutes } from '../../../shared/domain';
import {
  expectActorNotAllowed,
  expectIllegalTransition,
  guardViolationsOf,
  invariantOf,
  validationIssuesOf,
} from '../../../test-support/assertions';
import {
  ADMIN,
  ADMIN_ID,
  CLIENT,
  OTHER_REVIEWER,
  POLICY,
  REVIEWER,
  REVIEWER_ID,
  assignmentId,
  at,
  jobId,
  USD,
} from '../../../test-support/fixtures';
import type { Job } from '../../jobs/domain';
import {
  acceptInvitation,
  acceptReview,
  activateStandby,
  declineInvitation,
  expireInvitation,
  inviteReviewer,
  isActiveEvaluation,
  isPaidAssignment,
  missDeadline,
  rejectReview,
  releaseAssignment,
  releaseAssignmentPaid,
  startReview,
  stepDown,
  submitAssignment,
  type ValidatedReviewSet,
  isVolunteerAgreementActive,
  payDueFor,
  STAFFABLE_JOB_STATES,
} from './index';
import type { AssignmentStatus, VolunteerAgreement } from './index';

const ELIGIBLE = { eligible: true, reasons: [] } as const;

const OPEN_JOB = jobIn('accepting-applications');

const PANEL_JOB = jobIn('in-review');

const PANEL_START = PANEL_JOB.panelStartedAt as NonNullable<Job['panelStartedAt']>;

const reviewSet = (id = 'asg-1'): ValidatedReviewSet => ({
  kind: 'validated-review-set',
  assignmentId: assignmentId(id),
  reviews: [],
});

const AGREEMENT: VolunteerAgreement = {
  program: 'pilot',
  termsVersion: 'volunteer-terms-2026-11',
  agreedAt: at(0),
  recordedBy: 'reviewer',
  revokedAt: null,
};

const REVOKED: VolunteerAgreement = { ...AGREEMENT, revokedAt: at(5) };

const invite = (volunteerAgreement: VolunteerAgreement | null, now = at(1)) =>
  inviteReviewer(
    {
      id: assignmentId('asg-9'),
      job: OPEN_JOB,
      reviewerId: REVIEWER_ID,
      position: 'panelist',
      eligibility: { eligible: true, reasons: [] },
      volunteerAgreement,
    },
    ADMIN,
    now,
  );

describe('invite', () => {
  it('creates an invitation with a 24h response window', () => {
    const a = inviteReviewer(
      {
        id: assignmentId('asg-9'),
        job: OPEN_JOB,
        reviewerId: REVIEWER_ID,
        position: 'panelist',
        eligibility: ELIGIBLE,
        volunteerAgreement: null,
      },
      ADMIN,
      at(1),
    );
    expect(a).toEqual({
      id: 'asg-9',
      jobId: 'job-1',
      reviewerId: REVIEWER_ID,
      position: 'panelist',
      status: 'invited',
      payoutWaived: false,
      assignedBy: 'admin',
      assignedByUserId: ADMIN_ID,
      invitedAt: at(1),
      respondBy: addHours(at(1), 24),
      committedAt: null,
      reviewStartedAt: null,
      reviewDueAt: null,
      submittedAt: null,
      acceptedAt: null,
      acceptedBy: null,
      rejectedAt: null,
      rejectionReason: null,
      declinedAt: null,
      invitationExpiredAt: null,
      removedAt: null,
      steppedDownAt: null,
      stepDownReason: null,
      releasedAt: null,
      updatedAt: at(1),
    });
    const bySystem = inviteReviewer(
      {
        id: assignmentId('asg-9'),
        job: OPEN_JOB,
        reviewerId: REVIEWER_ID,
        position: 'standby',
        eligibility: ELIGIBLE,
        volunteerAgreement: null,
      },
      SYSTEM_ACTOR,
      at(1),
    );
    expect(bySystem).toMatchObject({
      assignedBy: 'system',
      assignedByUserId: null,
      position: 'standby',
    });
  });

  it('staffable states only; eligibility required; expansion only while expanded', () => {
    expect([...STAFFABLE_JOB_STATES].sort()).toEqual(
      [
        'accepting-applications',
        'awaiting-client-decision',
        'expanded-review',
        'in-review',
        'pool-settling',
      ].sort(),
    );
    expect(
      guardViolationsOf(() =>
        inviteReviewer(
          {
            id: assignmentId('a'),
            job: jobIn('delivered'),
            reviewerId: REVIEWER_ID,
            position: 'expansion',
            eligibility: { eligible: false, reasons: ['conflict-of-interest'] },
            volunteerAgreement: null,
          },
          ADMIN,
          at(1),
        ),
      ),
    ).toEqual(['job-not-staffable', 'reviewer-not-eligible', 'expansion-not-active']);
    expect(
      inviteReviewer(
        {
          id: assignmentId('a'),
          job: jobIn('expanded-review'),
          reviewerId: REVIEWER_ID,
          position: 'expansion',
          eligibility: ELIGIBLE,
          volunteerAgreement: null,
        },
        ADMIN,
        at(12),
      ).position,
    ).toBe('expansion');
    expectActorNotAllowed(
      () =>
        inviteReviewer(
          {
            id: assignmentId('a'),
            job: OPEN_JOB,
            reviewerId: REVIEWER_ID,
            position: 'panelist',
            eligibility: ELIGIBLE,
            volunteerAgreement: null,
          },
          CLIENT,
          at(1),
        ),
      'actor-kind',
    );
  });
});

describe('accepting and declining invitations', () => {
  it('panelist before Panel Start commits', () => {
    const a = acceptInvitation(assignmentIn('invited'), OPEN_JOB, REVIEWER, at(1));
    expect(a).toMatchObject({ status: 'committed', committedAt: at(1), reviewDueAt: null });
  });

  it('panelist or expansion after Panel Start joins the review with a fresh 72h deadline', () => {
    const invited = assignmentIn('invited', { invitedAt: at(9), respondBy: addHours(at(9), 24) });
    const a = acceptInvitation(invited, PANEL_JOB, REVIEWER, at(9));
    expect(a).toMatchObject({
      status: 'reviewing',
      committedAt: at(9),
      reviewStartedAt: at(9),
      reviewDueAt: addHours(at(9), 72),
    });
    const exp = acceptInvitation(
      { ...invited, position: 'expansion' },
      jobIn('expanded-review'),
      REVIEWER,
      at(9),
    );
    expect(exp.status).toBe('reviewing');
  });

  it('standby stands by (before or after Panel Start)', () => {
    expect(
      acceptInvitation(assignmentIn('invited', { position: 'standby' }), OPEN_JOB, REVIEWER, at(1))
        .status,
    ).toBe('standing-by');
    expect(
      acceptInvitation(
        assignmentIn('invited', { position: 'standby', respondBy: at(20) }),
        PANEL_JOB,
        REVIEWER,
        at(9),
      ).status,
    ).toBe('standing-by');
  });

  it('guards: deadline, owner, job mismatch', () => {
    const invited = assignmentIn('invited');
    expect(
      guardViolationsOf(() =>
        acceptInvitation(invited, OPEN_JOB, REVIEWER, addMinutes(invited.respondBy, 1)),
      ),
    ).toEqual(['invitation-expired']);
    expect(acceptInvitation(invited, OPEN_JOB, REVIEWER, invited.respondBy).status).toBe(
      'committed',
    );
    expectActorNotAllowed(
      () => acceptInvitation(invited, OPEN_JOB, OTHER_REVIEWER, at(1)),
      'not-owner',
    );
    expect(
      invariantOf(() =>
        acceptInvitation(invited, { ...OPEN_JOB, id: jobId('other') }, REVIEWER, at(1)),
      ),
    ).toBe('job-mismatch');
    expectIllegalTransition(() =>
      acceptInvitation(assignmentIn('committed'), OPEN_JOB, REVIEWER, at(1)),
    );
  });

  it('decline (owner) and expire (after the window) are never penalised', () => {
    expect(declineInvitation(assignmentIn('invited'), REVIEWER, at(1))).toMatchObject({
      status: 'declined',
      declinedAt: at(1),
    });
    expectActorNotAllowed(
      () => declineInvitation(assignmentIn('invited'), OTHER_REVIEWER, at(1)),
      'not-owner',
    );
    const invited = assignmentIn('invited');
    expect(
      guardViolationsOf(() => expireInvitation(invited, SYSTEM_ACTOR, invited.respondBy)),
    ).toEqual(['invitation-still-open']);
    expect(expireInvitation(invited, SYSTEM_ACTOR, addMinutes(invited.respondBy, 1))).toMatchObject(
      {
        status: 'invitation-expired',
        invitationExpiredAt: addMinutes(invited.respondBy, 1),
      },
    );
  });
});

describe('reviewing', () => {
  it('startReview at Panel Start: deadline counts from panelStartedAt', () => {
    const a = startReview(
      assignmentIn('committed'),
      PANEL_JOB,
      SYSTEM_ACTOR,
      addHours(PANEL_START, 2),
    );
    expect(a).toMatchObject({
      status: 'reviewing',
      reviewStartedAt: PANEL_START,
      reviewDueAt: addHours(PANEL_START, POLICY.reviewDeadlineHours),
    });
    expect(
      guardViolationsOf(() =>
        startReview(assignmentIn('committed'), OPEN_JOB, SYSTEM_ACTOR, at(1)),
      ),
    ).toEqual(['panel-not-started']);
  });

  it('activateStandby as panelist or expansion with a fresh deadline', () => {
    const standby = assignmentIn('standing-by');
    const p = activateStandby(standby, PANEL_JOB, { as: 'panelist' }, ADMIN, at(12));
    expect(p).toMatchObject({
      status: 'reviewing',
      position: 'panelist',
      reviewStartedAt: at(12),
      reviewDueAt: addHours(at(12), 72),
    });
    const e = activateStandby(
      standby,
      jobIn('expanded-review'),
      { as: 'expansion' },
      SYSTEM_ACTOR,
      at(12),
    );
    expect(e.position).toBe('expansion');
    expect(
      guardViolationsOf(() =>
        activateStandby(standby, PANEL_JOB, { as: 'expansion' }, ADMIN, at(12)),
      ),
    ).toEqual(['expansion-not-active']);
    expect(
      guardViolationsOf(() => activateStandby(standby, OPEN_JOB, { as: 'panelist' }, ADMIN, at(2))),
    ).toEqual(['panel-not-started']);
  });

  it('submitAssignment up to the deadline, own validated set only', () => {
    const r = assignmentIn('reviewing');
    const due = r.reviewDueAt as NonNullable<typeof r.reviewDueAt>;
    expect(submitAssignment(r, reviewSet(), REVIEWER, due)).toMatchObject({
      status: 'submitted',
      submittedAt: due,
    });
    expect(
      guardViolationsOf(() => submitAssignment(r, reviewSet(), REVIEWER, addMinutes(due, 1))),
    ).toEqual(['review-deadline-passed']);
    expectActorNotAllowed(() => submitAssignment(r, reviewSet(), OTHER_REVIEWER, due), 'not-owner');
    expect(invariantOf(() => submitAssignment(r, reviewSet('asg-other'), REVIEWER, due))).toBe(
      'review-set-mismatch',
    );
    expect(
      invariantOf(() => submitAssignment({ ...r, reviewDueAt: null }, reviewSet(), REVIEWER, due)),
    ).toBe('review-due-at-missing');
    expectIllegalTransition(() =>
      submitAssignment(assignmentIn('removed'), reviewSet(), REVIEWER, due),
    );
  });

  it('missDeadline only after the deadline', () => {
    const r = assignmentIn('reviewing');
    const due = r.reviewDueAt as NonNullable<typeof r.reviewDueAt>;
    expect(guardViolationsOf(() => missDeadline(r, SYSTEM_ACTOR, due))).toEqual([
      'deadline-not-passed',
    ]);
    expect(missDeadline(r, SYSTEM_ACTOR, addMinutes(due, 1))).toMatchObject({
      status: 'removed',
      removedAt: addMinutes(due, 1),
    });
  });
});

describe('review acceptance', () => {
  const submitted = assignmentIn('submitted');
  const submittedAt = submitted.submittedAt as NonNullable<typeof submitted.submittedAt>;
  const manual = jobIn('in-review', { policy: { ...POLICY, reviewAcceptance: 'manual' } });

  it('auto mode: the system accepts immediately', () => {
    expect(acceptReview(submitted, PANEL_JOB, SYSTEM_ACTOR, submittedAt)).toMatchObject({
      status: 'accepted',
      acceptedAt: submittedAt,
      acceptedBy: 'system',
    });
  });

  it('manual mode: admin any time; system only after acceptanceReviewHours', () => {
    expect(acceptReview(submitted, manual, ADMIN, submittedAt).acceptedBy).toBe('admin');
    expect(
      guardViolationsOf(() =>
        acceptReview(submitted, manual, SYSTEM_ACTOR, addHours(submittedAt, 23)),
      ),
    ).toEqual(['manual-review-pending']);
    expect(acceptReview(submitted, manual, SYSTEM_ACTOR, addHours(submittedAt, 24)).status).toBe(
      'accepted',
    );
    expect(
      invariantOf(() =>
        acceptReview({ ...submitted, submittedAt: null }, manual, SYSTEM_ACTOR, at(20)),
      ),
    ).toBe('submitted-at-missing');
  });

  it('a cancelled Job lets the system accept pending submissions immediately', () => {
    const cancelled = jobIn('cancelled', { policy: { ...POLICY, reviewAcceptance: 'manual' } });
    expect(acceptReview(submitted, cancelled, SYSTEM_ACTOR, submittedAt).status).toBe('accepted');
  });

  it('rejectReview (admin, reason required) is unpaid', () => {
    const r = rejectReview(submitted, { reason: 'Rationales copy-pasted' }, ADMIN, at(10));
    expect(r).toMatchObject({
      status: 'rejected',
      rejectedAt: at(10),
      rejectionReason: 'Rationales copy-pasted',
    });
    expect(isPaidAssignment(r)).toBe(false);
    expect(
      validationIssuesOf(() => rejectReview(submitted, { reason: '' }, ADMIN, at(10))),
    ).toEqual(['reason:required']);
    expectActorNotAllowed(
      () => rejectReview(submitted, { reason: 'x' }, SYSTEM_ACTOR, at(10)),
      'actor-kind',
    );
  });
});

describe('step-down, release, pay', () => {
  it('stepDown from committed, standing-by or reviewing; reason required; unpaid', () => {
    for (const status of ['committed', 'standing-by', 'reviewing'] as const) {
      const r = stepDown(assignmentIn(status), { reason: 'Unwell' }, REVIEWER, at(9));
      expect(r).toMatchObject({
        status: 'stepped-down',
        steppedDownAt: at(9),
        stepDownReason: 'Unwell',
      });
      expect(isPaidAssignment(r)).toBe(false);
    }
    expect(
      validationIssuesOf(() =>
        stepDown(assignmentIn('reviewing'), { reason: ' ' }, REVIEWER, at(9)),
      ),
    ).toEqual(['reason:required']);
    expectActorNotAllowed(
      () => stepDown(assignmentIn('reviewing'), { reason: 'x' }, OTHER_REVIEWER, at(9)),
      'not-owner',
    );
    expectIllegalTransition(() =>
      stepDown(assignmentIn('submitted'), { reason: 'x' }, REVIEWER, at(9)),
    );
  });

  it('release (unpaid) and release-paid', () => {
    for (const status of ['invited', 'committed', 'standing-by'] as const) {
      const r = releaseAssignment(assignmentIn(status), SYSTEM_ACTOR, at(16));
      expect(r).toMatchObject({ status: 'released', releasedAt: at(16) });
      expect(isPaidAssignment(r)).toBe(false);
    }
    const paid = releaseAssignmentPaid(assignmentIn('reviewing'), SYSTEM_ACTOR, at(10));
    expect(paid).toMatchObject({ status: 'released-paid', releasedAt: at(10) });
    expect(isPaidAssignment(paid)).toBe(true);
    expectIllegalTransition(() =>
      releaseAssignment(assignmentIn('reviewing'), SYSTEM_ACTOR, at(10)),
    );
  });

  it('isActiveEvaluation and isPaidAssignment', () => {
    expect(isActiveEvaluation(assignmentIn('committed'))).toBe(true);
    expect(isActiveEvaluation(assignmentIn('standing-by'))).toBe(true);
    expect(isActiveEvaluation(assignmentIn('reviewing'))).toBe(true);
    expect(isActiveEvaluation(assignmentIn('invited'))).toBe(false);
    expect(isActiveEvaluation(assignmentIn('submitted'))).toBe(false);
    expect(isPaidAssignment(assignmentIn('accepted'))).toBe(true);
    expect(isPaidAssignment(assignmentIn('submitted'))).toBe(false);
  });
});

describe('volunteer status is frozen on the invitation', () => {
  it('an active agreement makes the invitation a volunteer review', () => {
    expect(invite(AGREEMENT).payoutWaived).toBe(true);
    expect(invite(null).payoutWaived).toBe(false);
    expect(invite(REVOKED, at(5)).payoutWaived).toBe(false);
  });

  it('revoking after the invitation does not change it (Sieve’s offer is the terms)', () => {
    const offered = invite(AGREEMENT, at(1));
    expect(isVolunteerAgreementActive(REVOKED, at(6))).toBe(false);
    expect(offered.payoutWaived).toBe(true);
  });
});

describe('payDueFor', () => {
  const job = jobIn('in-review'); // frozen standard payout
  const payout = job.pricing?.reviewerPayout ?? USD(0);

  it('a paid accepted or released-paid Assignment is owed the Job’s frozen payout', () => {
    expect(payDueFor(assignmentIn('accepted'), job)).toEqual(payout);
    expect(payDueFor(assignmentIn('released-paid'), job)).toEqual(payout);
  });

  it('a volunteer Assignment is owed nothing, in any state', () => {
    expect(payDueFor(assignmentIn('accepted', { payoutWaived: true }), job)).toBeNull();
    expect(payDueFor(assignmentIn('released-paid', { payoutWaived: true }), job)).toBeNull();
  });

  it('every unpaid state is owed nothing', () => {
    const unpaid: AssignmentStatus[] = [
      'invited',
      'committed',
      'standing-by',
      'reviewing',
      'submitted',
      'declined',
      'invitation-expired',
      'stepped-down',
      'removed',
      'rejected',
      'released',
    ];
    for (const status of unpaid) {
      expect(payDueFor(assignmentIn(status), job)).toBeNull();
    }
  });

  it('the Assignment must belong to the Job', () => {
    expect(
      invariantOf(() => payDueFor(assignmentIn('accepted', { jobId: jobId('job-2') }), job)),
    ).toBe('job-mismatch');
  });
});
