import { describe, expect, it } from 'vitest';
import { PRICING, draftJob, jobIn } from '../../../test-support/job-builders';
import { SYSTEM_ACTOR, addDays, addHours, addMinutes, type Actor } from '../../../shared/domain';
import {
  expectActorNotAllowed,
  expectIllegalTransition,
  guardViolationsOf,
  invariantOf,
  validationIssuesOf,
} from '../../../test-support/assertions';
import {
  ADMIN,
  CLIENT,
  CLIENT_ID,
  OTHER_CLIENT,
  POLICY,
  PRO,
  REVIEWER,
  ROLE_FSD,
  ROLE_ML,
  SETTINGS,
  T0,
  USD,
  at,
  jobId,
} from '../../../test-support/fixtures';
import {
  approveEscalatedRanking,
  approveJob,
  assertDraftDeletable,
  cancelJob,
  closeIntake,
  createDraftJob,
  escalateJob,
  expandPanel,
  expireEscalationGrace,
  expireUnpaidJob,
  extendApplicationWindow,
  proceedWithSmallPool,
  publishJob,
  rejectJob,
  requestClientDecision,
  resolveConcordant,
  shortlistDisclosures,
  retractSubmission,
  returnJobToDraft,
  revertJobToDraft,
  selectEscalatedTrio,
  startPanel,
  submitJob,
  updateDraftJob,
  validateDraftJobPatch,
  type ApproveJobInput,
  type Job,
  freezePricing,
  type JobPricing,
  type PricingSchedule,
} from './index';

const SYS: Actor = SYSTEM_ACTOR;

const APPROVE: ApproveJobInput = {
  finalRoleId: ROLE_FSD,
  minimumTier: 'standard',
  method: 'manual',
  confidence: null,
  reason: null,
  approvedQuestionIds: [],
  activeRubricRoleIds: [ROLE_FSD, ROLE_ML],
  pricingSchedule: PRICING,
  settings: SETTINGS,
};

const CLOSE = addDays(T0, 7);

const SETTLE = addMinutes(CLOSE, POLICY.screeningSessionMinutes);

function settling(passed: number, extra: Partial<Job> = {}): Job {
  return jobIn('pool-settling', {
    intake: { passedCount: passed, runningCount: 0, heldCount: 0 },
    ...extra,
  });
}

const FULL = { shortlist: { shortlistedCount: 3, target: 3 } } as const;

const PILOT: PricingSchedule = { ...PRICING, version: 4, waiver: { program: 'pilot' } };

const WAIVED_PRICING: JobPricing = freezePricing('standard', PILOT);

const waived = (status: Job['status'], extra: Partial<Job> = {}): Job =>
  jobIn(status, { pricing: WAIVED_PRICING, ...extra });

describe('draft creation and editing', () => {
  it('createDraftJob creates an empty draft owned by the client', () => {
    const job = createDraftJob({ id: jobId('job-9') }, CLIENT, T0);
    expect(job).toMatchObject({
      id: 'job-9',
      clientId: CLIENT_ID,
      status: 'draft',
      title: '',
      description: '',
      roleId: null,
      skills: [],
      budget: null,
      openings: 1,
      startBy: null,
      requestedTier: null,
      classification: null,
      pricing: null,
      policy: null,
      intake: { passedCount: 0, runningCount: 0, heldCount: 0 },
      extensionUsed: false,
      expanded: false,
      disclosures: [],
      createdAt: T0,
      updatedAt: T0,
      submittedAt: null,
      panelStartedAt: null,
    });
  });

  it('only clients create jobs', () => {
    expectActorNotAllowed(() => createDraftJob({ id: jobId('j') }, PRO, T0), 'actor-kind');
    expect(
      invariantOf(() => createDraftJob({ id: jobId('j') }, { kind: 'client', userId: null }, T0)),
    ).toBe('actor-without-user');
  });

  it('updateDraftJob applies only the given fields', () => {
    const job = updateDraftJob(
      draftJob({ title: 'Old' }),
      { description: 'New description', openings: 3, requestedTier: 'senior', roleId: null },
      CLIENT,
      at(1),
    );
    expect(job.title).toBe('Old');
    expect(job.description).toBe('New description');
    expect(job.openings).toBe(3);
    expect(job.requestedTier).toBe('senior');
    expect(job.roleId).toBeNull();
    expect(job.updatedAt).toBe(at(1));
    const all = updateDraftJob(
      draftJob(),
      {
        title: 'T',
        skills: ['go'],
        budget: { kind: 'fixed', min: USD(100), max: USD(100) },
        startBy: at(30),
        requiredQualifications: ['OSCP'],
        suggestedQuestions: [{ id: 's1', text: 'What is XSS?' }],
      },
      CLIENT,
      at(1),
    );
    expect(all).toMatchObject({
      title: 'T',
      skills: ['go'],
      startBy: at(30),
      requiredQualifications: ['OSCP'],
    });
    expect(updateDraftJob(draftJob(), { budget: null }, CLIENT, at(1)).budget).toBeNull();
  });

  it('updateDraftJob: only the owning client, only in draft', () => {
    expectActorNotAllowed(
      () => updateDraftJob(draftJob(), { title: 'x' }, OTHER_CLIENT, at(1)),
      'not-owner',
    );
    expectActorNotAllowed(
      () => updateDraftJob(draftJob(), { title: 'x' }, ADMIN, at(1)),
      'actor-kind',
    );
    expect(
      guardViolationsOf(() => updateDraftJob(jobIn('submitted'), { title: 'x' }, CLIENT, at(1))),
    ).toEqual(['job-not-editable']);
  });

  it('validateDraftJobPatch reports every invalid field', () => {
    expect(
      validationIssuesOf(() => {
        validateDraftJobPatch({
          title: 'x'.repeat(201),
          description: 'x'.repeat(20_001),
          skills: ['a', 'a', ' '],
          requiredQualifications: Array.from({ length: 11 }, (_, i) => `q${String(i)}`),
          suggestedQuestions: [
            { id: 's', text: 'ok' },
            { id: 's', text: ' ' },
          ],
          openings: 4,
          budget: { kind: 'range', min: USD(10), max: USD(5) },
          requestedTier: 'gold' as never,
        });
      }),
    ).toEqual([
      'title:too-long',
      'description:too-long',
      'skills:blank-item',
      'skills:duplicate-item',
      'requiredQualifications:too-many',
      'suggestedQuestions:blank-item',
      'suggestedQuestions:duplicate-item',
      'openings:out-of-range',
      'budget:min-above-max',
      'requestedTier:unsupported-value',
    ]);
  });

  it('validateDraftJobPatch: budget and list rules', () => {
    expect(
      validationIssuesOf(() => {
        validateDraftJobPatch({ budget: { kind: 'fixed', min: USD(10), max: USD(20) } });
      }),
    ).toEqual(['budget:fixed-must-have-min-equal-max']);
    expect(
      validationIssuesOf(() => {
        validateDraftJobPatch({ budget: { kind: 'range', min: USD(0), max: USD(20) } });
      }),
    ).toEqual(['budget:not-positive']);
    expect(
      validationIssuesOf(() => {
        validateDraftJobPatch({
          budget: { kind: 'range', min: USD(10), max: { amountMinor: 20, currency: 'EUR' } },
        });
      }),
    ).toEqual(['budget:currency-mismatch']);
    expect(
      validationIssuesOf(() => {
        validateDraftJobPatch({
          budget: {
            kind: 'range',
            min: { amountMinor: 10, currency: 'EUR' },
            max: { amountMinor: 20, currency: 'EUR' },
          },
        });
      }),
    ).toEqual(['budget:currency-mismatch']);
    expect(
      validationIssuesOf(() => {
        validateDraftJobPatch({ skills: Array.from({ length: 31 }, (_, i) => `s${String(i)}`) });
      }),
    ).toEqual(['skills:too-many']);
    expect(
      validationIssuesOf(() => {
        validateDraftJobPatch({
          suggestedQuestions: Array.from({ length: 11 }, (_, i) => ({
            id: `s${String(i)}`,
            text: 't',
          })),
        });
      }),
    ).toEqual(['suggestedQuestions:too-many']);
    expect(
      validationIssuesOf(() => {
        validateDraftJobPatch({ suggestedQuestions: [{ id: '', text: 't' }] });
      }),
    ).toEqual(['suggestedQuestions:blank-item']);
    expect(() => {
      validateDraftJobPatch({
        budget: { kind: 'fixed', min: USD(10), max: USD(10) },
        openings: 2,
        requestedTier: null,
      });
    }).not.toThrow();
  });

  it('assertDraftDeletable', () => {
    expect(() => {
      assertDraftDeletable(draftJob(), CLIENT);
    }).not.toThrow();
    expectActorNotAllowed(() => {
      assertDraftDeletable(draftJob(), OTHER_CLIENT);
    }, 'not-owner');
    expectActorNotAllowed(() => {
      assertDraftDeletable(draftJob(), ADMIN);
    }, 'actor-kind');
    expect(
      guardViolationsOf(() => {
        assertDraftDeletable(jobIn('submitted'), CLIENT);
      }),
    ).toEqual(['job-not-deletable']);
  });
});

describe('classification gate', () => {
  it('submitJob: draft → submitted when the wizard is complete', () => {
    const job = submitJob(draftJob({ returnNote: 'fix budget' }), CLIENT, at(1));
    expect(job.status).toBe('submitted');
    expect(job.submittedAt).toBe(at(1));
    expect(job.returnNote).toBeNull();
  });

  it('submitJob reports every missing wizard field', () => {
    const empty = createDraftJob({ id: jobId('j') }, CLIENT, T0);
    expect(guardViolationsOf(() => submitJob(empty, CLIENT, at(1)))).toEqual([
      'title-required',
      'description-required',
      'role-required',
      'skills-required',
      'budget-required',
      'tier-required',
    ]);
    expect(guardViolationsOf(() => submitJob(draftJob({ title: '   ' }), CLIENT, at(1)))).toEqual([
      'title-required',
    ]);
  });

  it('submitJob: owner only', () => {
    expectActorNotAllowed(() => submitJob(draftJob(), OTHER_CLIENT, at(1)), 'not-owner');
    expectActorNotAllowed(() => submitJob(draftJob(), ADMIN, at(1)), 'actor-kind');
  });

  it('retractSubmission and returnJobToDraft', () => {
    expect(retractSubmission(jobIn('submitted'), CLIENT, at(1)).status).toBe('draft');
    expectActorNotAllowed(
      () => retractSubmission(jobIn('submitted'), OTHER_CLIENT, at(1)),
      'not-owner',
    );
    const returned = returnJobToDraft(
      jobIn('submitted'),
      { note: 'Budget too vague' },
      ADMIN,
      at(1),
    );
    expect(returned.status).toBe('draft');
    expect(returned.returnNote).toBe('Budget too vague');
    expect(
      validationIssuesOf(() => returnJobToDraft(jobIn('submitted'), { note: ' ' }, ADMIN, at(1))),
    ).toEqual(['note:required']);
  });

  it('approveJob records classification, freezes pricing and snapshots the policy', () => {
    const job = approveJob(
      jobIn('submitted', {
        requestedTier: 'senior',
        suggestedQuestions: [{ id: 's1', text: 'Q?' }],
      }),
      { ...APPROVE, finalRoleId: ROLE_ML, approvedQuestionIds: ['s1'], reason: 'ML role' },
      ADMIN,
      at(1),
    );
    expect(job.status).toBe('awaiting-payment');
    expect(job.roleId).toBe(ROLE_ML);
    expect(job.approvedAt).toBe(at(1));
    expect(job.classification).toEqual({
      proposedRoleId: ROLE_FSD,
      proposedTier: 'senior',
      finalRoleId: ROLE_ML,
      minimumTier: 'standard',
      decidedBy: 'admin',
      deciderUserId: ADMIN.userId,
      method: 'manual',
      confidence: null,
      reason: 'ML role',
      approvedQuestionIds: ['s1'],
      decidedAt: at(1),
    });
    expect(job.pricing).toEqual({
      tier: 'senior',
      pricingVersion: 3,
      evaluationFee: USD(132_000),
      reviewerPayout: USD(26_000),
      waiver: null,
    });
    expect(job.policy?.settingsVersion).toBe(2);
    expect(job.policy?.passMark).toBe(5);
  });

  it('approveJob by the system records decidedBy system', () => {
    const job = approveJob(
      jobIn('submitted'),
      { ...APPROVE, method: 'model', confidence: 0.93 },
      SYS,
      at(1),
    );
    expect(job.classification?.decidedBy).toBe('system');
    expect(job.classification?.deciderUserId).toBeNull();
    expect(job.classification?.confidence).toBe(0.93);
  });

  it('approveJob guards: tier below minimum, role without rubric, unknown question — all together', () => {
    expect(
      guardViolationsOf(() =>
        approveJob(
          jobIn('submitted'),
          {
            ...APPROVE,
            minimumTier: 'senior',
            activeRubricRoleIds: [ROLE_ML],
            approvedQuestionIds: ['nope'],
          },
          ADMIN,
          at(1),
        ),
      ),
    ).toEqual(['tier-below-minimum', 'role-has-no-active-rubric', 'unknown-suggested-question']);
  });

  it('approveJob validates confidence and detects corrupt submitted jobs', () => {
    expect(
      validationIssuesOf(() =>
        approveJob(jobIn('submitted'), { ...APPROVE, confidence: 1.2 }, ADMIN, at(1)),
      ),
    ).toEqual(['confidence:out-of-range']);
    expect(
      validationIssuesOf(() =>
        approveJob(jobIn('submitted'), { ...APPROVE, confidence: -0.1 }, ADMIN, at(1)),
      ),
    ).toEqual(['confidence:out-of-range']);
    expect(
      invariantOf(() => approveJob(jobIn('submitted', { roleId: null }), APPROVE, ADMIN, at(1))),
    ).toBe('submitted-job-incomplete');
    expect(
      invariantOf(() =>
        approveJob(jobIn('submitted', { requestedTier: null }), APPROVE, ADMIN, at(1)),
      ),
    ).toBe('submitted-job-incomplete');
    expectActorNotAllowed(
      () => approveJob(jobIn('submitted'), APPROVE, CLIENT, at(1)),
      'actor-kind',
    );
  });

  it('rejectJob requires a reason', () => {
    const job = rejectJob(jobIn('submitted'), { reason: 'Out of scope' }, ADMIN, at(1));
    expect(job).toMatchObject({
      status: 'rejected',
      rejectionReason: 'Out of scope',
      rejectedAt: at(1),
    });
    expect(
      validationIssuesOf(() => rejectJob(jobIn('submitted'), { reason: '' }, ADMIN, at(1))),
    ).toEqual(['reason:required']);
  });

  it('revertJobToDraft clears the frozen approval', () => {
    const job = revertJobToDraft(jobIn('awaiting-payment'), CLIENT, at(1));
    expect(job).toMatchObject({
      status: 'draft',
      classification: null,
      pricing: null,
      policy: null,
      approvedAt: null,
    });
    expectActorNotAllowed(
      () => revertJobToDraft(jobIn('awaiting-payment'), OTHER_CLIENT, at(1)),
      'not-owner',
    );
  });
});

describe('publication and payment window', () => {
  const PAID = { settlement: 'paid' } as const;

  it('publishJob opens the application window', () => {
    const job = publishJob(jobIn('awaiting-payment'), PAID, SYS, at(2));
    expect(job.status).toBe('accepting-applications');
    expect(job.publishedAt).toBe(at(2));
    expect(job.applicationsCloseAt).toBe(addDays(at(2), 7));
    expectActorNotAllowed(
      () => publishJob(jobIn('awaiting-payment'), PAID, CLIENT, at(2)),
      'actor-kind',
    );
    expect(
      invariantOf(() => publishJob(jobIn('awaiting-payment', { policy: null }), PAID, SYS, at(2))),
    ).toBe('job-policy-missing');
  });

  it('expireUnpaidJob only after the payment window, without refund', () => {
    expect(
      guardViolationsOf(() => expireUnpaidJob(jobIn('awaiting-payment'), SYS, at(29))),
    ).toEqual(['payment-window-open']);
    expect(
      guardViolationsOf(() =>
        expireUnpaidJob(jobIn('awaiting-payment', { approvedAt: null }), SYS, at(99)),
      ),
    ).toEqual(['payment-window-open']);
    const job = expireUnpaidJob(jobIn('awaiting-payment'), SYS, at(30));
    expect(job.status).toBe('cancelled');
    expect(job.cancelledAt).toBe(at(30));
    expect(job.cancellation).toEqual({
      by: 'system',
      byUserId: null,
      reason: 'payment-window-expired',
      note: null,
      refundDue: false,
      at: at(30),
    });
  });
});

describe('intake close and pool settlement', () => {
  it('closeIntake at or after applicationsCloseAt', () => {
    const open = jobIn('accepting-applications');
    expect(guardViolationsOf(() => closeIntake(open, SYS, addMinutes(CLOSE, -1)))).toEqual([
      'intake-window-open',
    ]);
    expect(
      guardViolationsOf(() =>
        closeIntake(jobIn('accepting-applications', { applicationsCloseAt: null }), SYS, CLOSE),
      ),
    ).toEqual(['intake-window-open']);
    const job = closeIntake(open, SYS, CLOSE);
    expect(job).toMatchObject({ status: 'pool-settling', intakeClosedAt: CLOSE });
  });

  it('startPanel from accepting-applications requires a full pool', () => {
    const full = jobIn('accepting-applications', {
      intake: { passedCount: 12, runningCount: 0, heldCount: 0 },
    });
    const job = startPanel(full, SYS, at(3));
    expect(job).toMatchObject({
      status: 'in-review',
      intakeClosedAt: at(3),
      panelStartedAt: at(3),
    });
    expect(
      guardViolationsOf(() => startPanel(jobIn('accepting-applications'), SYS, at(3))),
    ).toEqual(['pool-not-full']);
  });

  it('startPanel from pool-settling when the pool reached openings + 4', () => {
    const job = startPanel(settling(5), SYS, SETTLE);
    expect(job).toMatchObject({
      status: 'in-review',
      panelStartedAt: SETTLE,
      intakeClosedAt: CLOSE,
    });
    expect(guardViolationsOf(() => startPanel(settling(4), SYS, SETTLE))).toEqual([
      'pool-not-ready',
    ]);
    expect(guardViolationsOf(() => startPanel(settling(5), SYS, addMinutes(SETTLE, -1)))).toEqual([
      'pool-not-ready',
    ]);
  });

  it('extendApplicationWindow once when the pool is short', () => {
    const job = extendApplicationWindow(settling(3), SYS, SETTLE);
    expect(job).toMatchObject({
      status: 'accepting-applications',
      extensionUsed: true,
      applicationsCloseAt: addDays(SETTLE, 7),
      intakeClosedAt: null,
    });
    expect(
      guardViolationsOf(() =>
        extendApplicationWindow(settling(3, { extensionUsed: true }), SYS, SETTLE),
      ),
    ).toEqual(['extension-not-applicable']);
  });

  it('requestClientDecision when still short after the extension and at least the proceed floor', () => {
    const job = requestClientDecision(settling(4, { extensionUsed: true }), SYS, SETTLE);
    expect(job).toMatchObject({
      status: 'awaiting-client-decision',
      clientDecisionDueAt: addDays(SETTLE, 7),
    });
    expect(
      guardViolationsOf(() =>
        requestClientDecision(settling(3, { extensionUsed: true }), SYS, SETTLE),
      ),
    ).toEqual(['decision-not-applicable']);
  });

  it('proceedWithSmallPool before the decision deadline adds the small-pool disclosure', () => {
    const due = addDays(SETTLE, 7);
    const waiting = jobIn('awaiting-client-decision', {
      clientDecisionDueAt: due,
      disclosures: [],
    });
    const job = proceedWithSmallPool(waiting, CLIENT, due);
    expect(job).toMatchObject({
      status: 'in-review',
      panelStartedAt: due,
      disclosures: ['small-pool'],
    });
    expect(
      guardViolationsOf(() => proceedWithSmallPool(waiting, CLIENT, addMinutes(due, 1))),
    ).toEqual(['decision-window-closed']);
    expect(
      guardViolationsOf(() => proceedWithSmallPool(jobIn('awaiting-client-decision'), CLIENT, due)),
    ).toEqual(['decision-window-closed']);
    expectActorNotAllowed(() => proceedWithSmallPool(waiting, OTHER_CLIENT, due), 'not-owner');
    const already = jobIn('awaiting-client-decision', {
      clientDecisionDueAt: due,
      disclosures: ['small-pool'],
    });
    expect(proceedWithSmallPool(already, CLIENT, due).disclosures).toEqual(['small-pool']);
  });
});

describe('cancellation', () => {
  it('client cancel before Panel Start is refunded', () => {
    const job = cancelJob(
      jobIn('accepting-applications'),
      { reason: 'client-request', note: null, adminRefund: null },
      CLIENT,
      at(2),
    );
    expect(job.status).toBe('cancelled');
    expect(job.cancelledAt).toBe(at(2));
    expect(job.cancellation).toEqual({
      by: 'client',
      byUserId: CLIENT.userId,
      reason: 'client-request',
      note: null,
      refundDue: true,
      at: at(2),
    });
  });

  it('client cancel after Panel Start is not refunded', () => {
    const job = cancelJob(
      jobIn('in-review'),
      { reason: 'client-request', note: 'Hired elsewhere', adminRefund: null },
      CLIENT,
      at(9),
    );
    expect(job.cancellation?.refundDue).toBe(false);
    expect(job.cancellation?.note).toBe('Hired elsewhere');
  });

  it('client cancel: owner only, client reason only, adminRefund must be null', () => {
    expectActorNotAllowed(
      () =>
        cancelJob(
          jobIn('in-review'),
          { reason: 'client-request', note: null, adminRefund: null },
          OTHER_CLIENT,
          at(9),
        ),
      'not-owner',
    );
    expect(
      validationIssuesOf(() =>
        cancelJob(
          jobIn('in-review'),
          { reason: 'cannot-deliver', note: null, adminRefund: true },
          CLIENT,
          at(9),
        ),
      ),
    ).toEqual(['reason:not-allowed-for-actor', 'adminRefund:must-be-null']);
  });

  it('admin cancel chooses the refund; policy-violation and other need a note', () => {
    const job = cancelJob(
      jobIn('in-review'),
      { reason: 'cannot-deliver', note: null, adminRefund: true },
      ADMIN,
      at(9),
    );
    expect(job.cancellation).toMatchObject({
      by: 'admin',
      refundDue: true,
      reason: 'cannot-deliver',
    });
    const noRefund = cancelJob(
      jobIn('in-review'),
      { reason: 'policy-violation', note: 'Fraudulent posting', adminRefund: false },
      ADMIN,
      at(9),
    );
    expect(noRefund.cancellation?.refundDue).toBe(false);
    expect(
      validationIssuesOf(() =>
        cancelJob(
          jobIn('in-review'),
          { reason: 'other', note: null, adminRefund: null },
          ADMIN,
          at(9),
        ),
      ),
    ).toEqual(['note:required', 'adminRefund:required']);
    expect(
      guardViolationsOf(() =>
        cancelJob(
          jobIn('in-review'),
          { reason: 'inconclusive-panel', note: null, adminRefund: true },
          ADMIN,
          at(9),
        ),
      ),
    ).toEqual(['cancel-reason-not-applicable']);
  });

  it('system cancel reasons are only applicable in their situation, always refunded', () => {
    const sysCancel = (job: Job, reason: Parameters<typeof cancelJob>[1]['reason'], now = SETTLE) =>
      cancelJob(job, { reason, note: null, adminRefund: null }, SYS, now);
    expect(
      sysCancel(settling(3, { extensionUsed: true }), 'pool-too-small').cancellation?.refundDue,
    ).toBe(true);
    expect(
      guardViolationsOf(() => sysCancel(settling(4, { extensionUsed: true }), 'pool-too-small')),
    ).toEqual(['cancel-reason-not-applicable']);
    expect(guardViolationsOf(() => sysCancel(jobIn('in-review'), 'pool-too-small'))).toEqual([
      'cancel-reason-not-applicable',
    ]);

    const due = at(20);
    const waiting = jobIn('awaiting-client-decision', { clientDecisionDueAt: due });
    expect(sysCancel(waiting, 'client-decision-timeout', addMinutes(due, 1)).status).toBe(
      'cancelled',
    );
    expect(guardViolationsOf(() => sysCancel(waiting, 'client-decision-timeout', due))).toEqual([
      'cancel-reason-not-applicable',
    ]);
    expect(
      guardViolationsOf(() =>
        sysCancel(jobIn('awaiting-client-decision'), 'client-decision-timeout', due),
      ),
    ).toEqual(['cancel-reason-not-applicable']);
    expect(
      guardViolationsOf(() => sysCancel(jobIn('in-review'), 'client-decision-timeout', due)),
    ).toEqual(['cancel-reason-not-applicable']);

    for (const status of ['in-review', 'expanded-review', 'escalated'] as const) {
      expect(sysCancel(jobIn(status), 'no-available-candidates').status).toBe('cancelled');
    }
    expect(
      guardViolationsOf(() => sysCancel(jobIn('pool-settling'), 'no-available-candidates')),
    ).toEqual(['cancel-reason-not-applicable']);
    expect(validationIssuesOf(() => sysCancel(jobIn('in-review'), 'client-request'))).toEqual([
      'reason:not-allowed-for-actor',
    ]);
  });

  it('cancelling an escalated job resolves its escalation', () => {
    const inconclusive = escalateJob(jobIn('expanded-review'), SYS, at(12));
    const byAdmin = cancelJob(
      inconclusive,
      { reason: 'inconclusive-panel', note: null, adminRefund: true },
      ADMIN,
      at(12),
    );
    expect(byAdmin.cancellation?.refundDue).toBe(true);
    expect(byAdmin.escalation).toMatchObject({ resolvedAt: at(12), resolution: 'cancel' });
    const plain = cancelJob(
      jobIn('in-review', { escalation: null }),
      { reason: 'client-request', note: null, adminRefund: null },
      CLIENT,
      at(9),
    );
    expect(plain.escalation).toBeNull();
  });

  it('non-cancellable states and actors', () => {
    expectIllegalTransition(() =>
      cancelJob(
        jobIn('draft'),
        { reason: 'client-request', note: null, adminRefund: null },
        CLIENT,
        at(1),
      ),
    );
    expectIllegalTransition(() =>
      cancelJob(
        jobIn('delivered'),
        { reason: 'client-request', note: null, adminRefund: null },
        CLIENT,
        at(1),
      ),
    );
    expectActorNotAllowed(
      () =>
        cancelJob(
          jobIn('in-review'),
          { reason: 'client-request', note: null, adminRefund: null },
          REVIEWER,
          at(1),
        ),
      'actor-kind',
    );
  });
});

describe('review outcome and escalation', () => {
  it('resolveConcordant delivers straight away (no reconfirmation)', () => {
    expect(resolveConcordant(jobIn('in-review'), FULL, SYS, at(11))).toMatchObject({
      status: 'delivered',
      deliveredAt: at(11),
      disclosures: [],
    });
    expect(resolveConcordant(jobIn('expanded-review'), FULL, SYS, at(14)).status).toBe('delivered');
  });

  it('expandPanel once', () => {
    const job = expandPanel(jobIn('in-review'), SYS, at(11));
    expect(job).toMatchObject({ status: 'expanded-review', expanded: true, expandedAt: at(11) });
    expectIllegalTransition(() => expandPanel(job, SYS, at(12)));
  });

  it('escalateJob: only an expanded panel escalates (Inconclusive Panel); starts the grace period', () => {
    const job = escalateJob(jobIn('expanded-review'), SYS, at(14));
    expect(job.status).toBe('escalated');
    expect(job.escalation).toEqual({
      startedAt: at(14),
      deadline: addHours(at(14), 24),
      resolvedAt: null,
      resolution: null,
      note: null,
    });
    expectIllegalTransition(() => escalateJob(jobIn('in-review'), SYS, at(11)));
  });

  it('approveEscalatedRanking delivers with the below-threshold disclosure', () => {
    const inconclusive = escalateJob(jobIn('expanded-review'), SYS, at(14));
    const a = approveEscalatedRanking(inconclusive, FULL, ADMIN, at(14));
    expect(a).toMatchObject({
      status: 'delivered',
      deliveredAt: at(14),
      disclosures: ['below-threshold'],
    });
    expect(a.escalation).toMatchObject({ resolvedAt: at(14), resolution: 'approve-ranking' });
    expect(
      invariantOf(() => approveEscalatedRanking(jobIn('escalated'), FULL, ADMIN, at(11))),
    ).toBe('escalated-job-without-escalation');
    expectActorNotAllowed(
      () => approveEscalatedRanking(inconclusive, FULL, SYS, at(14)),
      'actor-kind',
    );
  });

  it('selectEscalatedTrio: reason required', () => {
    const inconclusive = escalateJob(jobIn('expanded-review'), SYS, at(14));
    const job = selectEscalatedTrio(
      inconclusive,
      { reason: 'Reviewer C flagged a conflict', ...FULL },
      ADMIN,
      at(14),
    );
    expect(job).toMatchObject({ status: 'delivered', disclosures: ['below-threshold'] });
    expect(job.escalation).toMatchObject({
      resolution: 'select-trio',
      note: 'Reviewer C flagged a conflict',
    });
    expect(
      validationIssuesOf(() =>
        selectEscalatedTrio(inconclusive, { reason: ' ', ...FULL }, ADMIN, at(14)),
      ),
    ).toEqual(['reason:required']);
  });

  it('expireEscalationGrace: after the deadline', () => {
    const inconclusive = escalateJob(jobIn('expanded-review'), SYS, at(14));
    const deadline = addHours(at(14), 24);
    expect(
      guardViolationsOf(() =>
        expireEscalationGrace(inconclusive, FULL, SYS, addMinutes(deadline, -1)),
      ),
    ).toEqual(['grace-period-running']);
    const job = expireEscalationGrace(inconclusive, FULL, SYS, deadline);
    expect(job).toMatchObject({ status: 'delivered', disclosures: ['below-threshold'] });
    expect(job.escalation?.resolution).toBe('grace-expired');
  });
});

describe('delivery', () => {
  it('a Shortlist larger than the target (tie at the cut-off) is disclosed', () => {
    const job = resolveConcordant(
      jobIn('in-review'),
      { shortlist: { shortlistedCount: 4, target: 3 } },
      SYS,
      at(16),
    );
    expect(job.disclosures).toEqual(['tied-at-cutoff']);
  });

  it('a short Shortlist (ranking exhausted by withdrawals) is disclosed after other disclosures', () => {
    const inconclusive = escalateJob(jobIn('expanded-review'), SYS, at(14));
    const job = approveEscalatedRanking(
      inconclusive,
      { shortlist: { shortlistedCount: 2, target: 3 } },
      ADMIN,
      at(16),
    );
    expect(job.disclosures).toEqual(['below-threshold', 'ranking-exhausted']);
  });

  it('an empty Shortlist cannot be delivered (the system cancels: no-available-candidates)', () => {
    expect(
      guardViolationsOf(() =>
        resolveConcordant(
          jobIn('in-review'),
          { shortlist: { shortlistedCount: 0, target: 3 } },
          SYS,
          at(16),
        ),
      ),
    ).toEqual(['shortlist-empty']);
    expect(shortlistDisclosures({ shortlistedCount: 3, target: 3 })).toEqual([]);
  });

  it('validates the Shortlist summary', () => {
    expect(
      validationIssuesOf(() =>
        resolveConcordant(
          jobIn('in-review'),
          { shortlist: { shortlistedCount: -1, target: 0 } },
          SYS,
          at(16),
        ),
      ),
    ).toEqual(['shortlist.target:out-of-range', 'shortlist.shortlistedCount:out-of-range']);
    expect(
      validationIssuesOf(() =>
        resolveConcordant(
          jobIn('in-review'),
          { shortlist: { shortlistedCount: 1.5, target: 1.5 } },
          SYS,
          at(16),
        ),
      ),
    ).toEqual(['shortlist.target:out-of-range', 'shortlist.shortlistedCount:out-of-range']);
  });
});

describe('Fee Waiver: approval and publication', () => {
  it('approveJob freezes the waiver in force', () => {
    const job = approveJob(
      jobIn('submitted'),
      {
        finalRoleId: ROLE_FSD,
        minimumTier: 'standard',
        method: 'manual',
        confidence: null,
        reason: null,
        approvedQuestionIds: [],
        activeRubricRoleIds: [ROLE_FSD],
        pricingSchedule: PILOT,
        settings: SETTINGS,
      },
      ADMIN,
      at(1),
    );
    expect(job.status).toBe('awaiting-payment');
    expect(job.pricing?.waiver).toEqual({ program: 'pilot' });
    expect(job.pricing?.evaluationFee).toEqual(USD(99_500));
  });

  it('a waived Job publishes with settlement waived', () => {
    const job = publishJob(waived('awaiting-payment'), { settlement: 'waived' }, SYS, at(1));
    expect(job.status).toBe('accepting-applications');
    expect(job.publishedAt).toBe(at(1));
    expect(job.applicationsCloseAt).toBe(addDays(at(1), 7));
  });

  it('settlement must match the frozen pricing', () => {
    expect(
      guardViolationsOf(() =>
        publishJob(jobIn('awaiting-payment'), { settlement: 'waived' }, SYS, at(1)),
      ),
    ).toEqual(['fee-not-waived']);
    expect(
      guardViolationsOf(() =>
        publishJob(waived('awaiting-payment'), { settlement: 'paid' }, SYS, at(1)),
      ),
    ).toEqual(['fee-waived']);
  });

  it('publishing requires frozen pricing', () => {
    expect(
      invariantOf(() =>
        publishJob(
          jobIn('awaiting-payment', { pricing: null }),
          { settlement: 'paid' },
          SYS,
          at(1),
        ),
      ),
    ).toBe('job-pricing-missing');
  });

  it('a waived Job is never expired unpaid', () => {
    expect(
      guardViolationsOf(() => expireUnpaidJob(waived('awaiting-payment'), SYS, at(60))),
    ).toEqual(['fee-waived']);
  });
});

describe('Fee Waiver: cancelJob', () => {
  it('cancelJob records refundDue false; admin may omit the refund choice', () => {
    const byClient = cancelJob(
      waived('accepting-applications'),
      { reason: 'client-request', note: null, adminRefund: null },
      CLIENT,
      at(2),
    );
    expect(byClient.cancellation?.refundDue).toBe(false);
    const byAdmin = cancelJob(
      waived('in-review'),
      { reason: 'cannot-deliver', note: null, adminRefund: null },
      ADMIN,
      at(9),
    );
    expect(byAdmin.cancellation?.refundDue).toBe(false);
    expect(
      validationIssuesOf(() =>
        cancelJob(
          waived('in-review'),
          { reason: 'cannot-deliver', note: null, adminRefund: true },
          ADMIN,
          at(9),
        ),
      ),
    ).toEqual(['adminRefund:fee-waived']);
  });

  it('a paid Job still requires the admin refund choice', () => {
    expect(
      validationIssuesOf(() =>
        cancelJob(
          jobIn('in-review'),
          { reason: 'cannot-deliver', note: null, adminRefund: null },
          ADMIN,
          at(9),
        ),
      ),
    ).toEqual(['adminRefund:required']);
  });
});
