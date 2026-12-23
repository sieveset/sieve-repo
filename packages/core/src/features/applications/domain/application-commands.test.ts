import { describe, expect, it } from 'vitest';
import { applicationIn } from '../../../test-support/application-builders';
import { jobIn } from '../../../test-support/job-builders';
import { SYSTEM_ACTOR, addHours, addMinutes, mulberry32 } from '../../../shared/domain';
import {
  expectActorNotAllowed,
  expectIllegalTransition,
  guardViolationsOf,
  invariantOf,
  validationIssuesOf,
} from '../../../test-support/assertions';
import {
  CLIENT,
  CLIENT_ID,
  OTHER_PRO,
  PRO,
  PRO_ID,
  T0,
  USD,
  applicationId,
  at,
  jobId,
  queueEntryId,
  questionVersionId,
  evidencePackageId,
} from '../../../test-support/fixtures';
import type { Job } from '../../jobs/domain';
import {
  canRevealIdentity,
  passOverApplication,
  shortlistApplication,
  expireScreening,
  releaseToPanel,
  startScreening,
  submitScreening,
  voidApplication,
  withdrawApplication,
  type Application,
  type EligibilityAnswers,
  type IntakeQueueEntry,
  type ScreeningQuestion,
  type StartScreeningInput,
} from './index';

const BANK: ScreeningQuestion[] = Array.from({ length: 12 }, (_, i) => ({
  questionVersionId: questionVersionId(`b${String(i)}`),
  prompt: `Q${String(i)}?`,
  options: ['A', 'B', 'C', 'D'],
  correctOptionIndex: 1,
}));

const open = (intake: Partial<Job['intake']> = {}): Job =>
  jobIn('accepting-applications', {
    intake: { passedCount: 0, runningCount: 0, heldCount: 0, ...intake },
  });

function startInput(overrides: Partial<StartScreeningInput> = {}): StartScreeningInput {
  return {
    applicationId: applicationId('app-1'),
    job: open(),
    hasExistingApplication: false,
    isOnJobReviewerPanel: false,
    heldQueueEntry: null,
    bank: BANK,
    approvedSuggestedQuestions: [],
    rng: mulberry32(11),
    ...overrides,
  };
}

const hold = (overrides: Partial<IntakeQueueEntry> = {}): IntakeQueueEntry => ({
  id: queueEntryId('q-1'),
  jobId: jobId('job-1'),
  professionalId: PRO_ID,
  status: 'offered',
  joinedAt: T0,
  offeredAt: at(1),
  holdExpiresAt: addHours(at(1), 1),
  resolvedAt: null,
  ...overrides,
});

describe('startScreening', () => {
  it('creates a screening Application, reserves a Seat and draws the questions', () => {
    const r = startScreening(startInput(), PRO, at(1));
    expect(r.application).toMatchObject({
      id: 'app-1',
      jobId: 'job-1',
      professionalId: PRO_ID,
      status: 'screening',
      createdAt: at(1),
      screeningFailureReason: null,
      rate: null,
      evidencePackageId: null,
      withdrawnAfterPanelStart: false,
    });
    expect(r.application.screening).toMatchObject({
      startedAt: at(1),
      expiresAt: addMinutes(at(1), 30),
      passMark: 5,
      submittedAt: null,
      knowledgeScore: null,
      failedEligibilityChecks: [],
    });
    expect(r.application.screening.questionVersionIds).toHaveLength(10);
    expect(r.session).toEqual({
      applicationId: 'app-1',
      jobId: 'job-1',
      questions: r.session.questions,
      knowledgeAnswers: null,
      submittedAt: null,
    });
    expect(r.session.questions.map((x) => x.questionVersionId)).toEqual(
      r.application.screening.questionVersionIds,
    );
    expect(r.job.intake).toEqual({ passedCount: 0, runningCount: 1, heldCount: 0 });
    expect(r.queueEntry).toBeNull();
  });

  it("uses and claims the Professional's own Seat Hold", () => {
    const job = open({ passedCount: 11, heldCount: 1 });
    const r = startScreening(startInput({ job, heldQueueEntry: hold() }), PRO, at(1));
    expect(r.job.intake).toEqual({ passedCount: 11, runningCount: 1, heldCount: 0 });
    expect(r.queueEntry).toMatchObject({ status: 'claimed', resolvedAt: at(1) });
  });

  it('reports all eligibility-to-apply violations together', () => {
    expect(
      guardViolationsOf(() =>
        startScreening(
          startInput({
            job: open(),
            hasExistingApplication: true,
            isOnJobReviewerPanel: true,
            heldQueueEntry: hold({ professionalId: CLIENT_ID }),
          }),
          { kind: 'professional', userId: CLIENT_ID },
          at(1),
        ),
      ),
    ).toEqual(['own-job', 'already-applied', 'on-reviewer-panel']);
  });

  it("rejects someone else's, another job's, expired or non-offered holds", () => {
    for (const bad of [
      hold({ professionalId: OTHER_PRO.userId ?? PRO_ID }),
      hold({ jobId: jobId('job-2') }),
      hold({ holdExpiresAt: at(1) }),
      hold({ holdExpiresAt: null }),
      hold({ status: 'waiting' }),
    ]) {
      expect(
        guardViolationsOf(() => startScreening(startInput({ heldQueueEntry: bad }), PRO, at(1))),
      ).toEqual(['hold-not-valid']);
    }
  });

  it('seat and question guards', () => {
    expect(
      guardViolationsOf(() =>
        startScreening(startInput({ job: open({ passedCount: 12 }) }), PRO, at(1)),
      ),
    ).toEqual(['intake-closed']);
    expect(
      guardViolationsOf(() =>
        startScreening(startInput({ job: open({ passedCount: 11, heldCount: 1 }) }), PRO, at(1)),
      ),
    ).toEqual(['no-free-seat']);
    expect(
      guardViolationsOf(() => startScreening(startInput({ bank: BANK.slice(0, 3) }), PRO, at(1))),
    ).toEqual(['question-bank-too-small']);
    expectActorNotAllowed(() => startScreening(startInput(), CLIENT, at(1)), 'actor-kind');
    expect(
      invariantOf(() =>
        startScreening(startInput(), { kind: 'professional', userId: null }, at(1)),
      ),
    ).toBe('actor-without-user');
  });
});

const ELIGIBLE: EligibilityAnswers = {
  availableByStartDate: null,
  withinBudget: true,
  qualifications: [],
  rate: USD(9_000),
};

function started() {
  return startScreening(startInput({ job: open({ passedCount: 3 }) }), PRO, at(1));
}

describe('submitScreening', () => {
  it('passes: qualified, rate and evidence package recorded, seat becomes passed', () => {
    const s = started();
    const r = submitScreening(
      {
        application: s.application,
        job: s.job,
        session: s.session,
        eligibility: ELIGIBLE,
        knowledgeAnswers: s.session.questions.map(() => 1),
        evidencePackageId: evidencePackageId('ev-9'),
      },
      PRO,
      addMinutes(at(1), 10),
    );
    expect(r.application).toMatchObject({
      status: 'qualified',
      rate: USD(9_000),
      evidencePackageId: evidencePackageId('ev-9'),
      qualifiedAt: addMinutes(at(1), 10),
      screeningFailureReason: null,
    });
    expect(r.application.screening).toMatchObject({
      knowledgeScore: 10,
      submittedAt: addMinutes(at(1), 10),
      failedEligibilityChecks: [],
    });
    expect(r.job.intake).toEqual({ passedCount: 4, runningCount: 0, heldCount: 0 });
    expect(r.session.knowledgeAnswers).toHaveLength(10);
    expect(r.session.submittedAt).toBe(addMinutes(at(1), 10));
  });

  it('passes exactly at the pass mark and at the expiry instant', () => {
    const s = started();
    const answers = s.session.questions.map((_, i) => (i < 5 ? 1 : 0));
    const r = submitScreening(
      {
        application: s.application,
        job: s.job,
        session: s.session,
        eligibility: ELIGIBLE,
        knowledgeAnswers: answers,
        evidencePackageId: evidencePackageId('ev'),
      },
      PRO,
      s.application.screening.expiresAt,
    );
    expect(r.application.status).toBe('qualified');
    expect(r.application.screening.knowledgeScore).toBe(5);
  });

  it('fails on knowledge (4/10) and releases the seat', () => {
    const s = started();
    const answers = s.session.questions.map((_, i) => (i < 4 ? 1 : 0));
    const r = submitScreening(
      {
        application: s.application,
        job: s.job,
        session: s.session,
        eligibility: ELIGIBLE,
        knowledgeAnswers: answers,
        evidencePackageId: evidencePackageId('ev'),
      },
      PRO,
      at(1),
    );
    expect(r.application).toMatchObject({
      status: 'screening-failed',
      screeningFailureReason: 'knowledge',
      evidencePackageId: null,
    });
    expect(r.job.intake).toEqual({ passedCount: 3, runningCount: 0, heldCount: 0 });
  });

  it('fails on eligibility even with a perfect knowledge score', () => {
    const s = started();
    const r = submitScreening(
      {
        application: s.application,
        job: s.job,
        session: s.session,
        eligibility: { ...ELIGIBLE, withinBudget: false },
        knowledgeAnswers: s.session.questions.map(() => 1),
        evidencePackageId: evidencePackageId('ev'),
      },
      PRO,
      at(1),
    );
    expect(r.application.screeningFailureReason).toBe('eligibility');
    expect(r.application.screening.failedEligibilityChecks).toEqual(['within-budget']);
    expect(r.application.qualifiedAt).toBeNull();
  });

  it('guards: expired, owner, mismatch, evidence package, only once', () => {
    const s = started();
    const input = {
      application: s.application,
      job: s.job,
      session: s.session,
      eligibility: ELIGIBLE,
      knowledgeAnswers: s.session.questions.map(() => 1),
      evidencePackageId: evidencePackageId('ev'),
    };
    expect(
      guardViolationsOf(() =>
        submitScreening(input, PRO, addMinutes(s.application.screening.expiresAt, 1)),
      ),
    ).toEqual(['screening-expired']);
    expectActorNotAllowed(() => submitScreening(input, OTHER_PRO, at(1)), 'not-owner');
    expect(
      invariantOf(() =>
        submitScreening(
          { ...input, session: { ...s.session, applicationId: applicationId('x') } },
          PRO,
          at(1),
        ),
      ),
    ).toBe('session-mismatch');
    expect(
      invariantOf(() =>
        submitScreening({ ...input, job: { ...s.job, id: jobId('other') } }, PRO, at(1)),
      ),
    ).toBe('session-mismatch');
    const done = submitScreening(input, PRO, at(1));
    expectIllegalTransition(() =>
      submitScreening({ ...input, application: done.application }, PRO, at(1)),
    );
  });
});

describe('expireScreening and releaseToPanel', () => {
  it('expireScreening only after expiry; releases the seat', () => {
    const s = started();
    expect(
      guardViolationsOf(() =>
        expireScreening(
          { application: s.application, job: s.job },
          SYSTEM_ACTOR,
          s.application.screening.expiresAt,
        ),
      ),
    ).toEqual(['screening-still-running']);
    const r = expireScreening(
      { application: s.application, job: s.job },
      SYSTEM_ACTOR,
      addMinutes(s.application.screening.expiresAt, 1),
    );
    expect(r.application).toMatchObject({
      status: 'screening-failed',
      screeningFailureReason: 'expired',
    });
    expect(r.job.intake.runningCount).toBe(0);
  });

  it('releaseToPanel', () => {
    expect(releaseToPanel(applicationIn('qualified'), SYSTEM_ACTOR, at(8)).status).toBe(
      'in-review',
    );
  });
});

describe('shortlistApplication and passOverApplication', () => {
  it('shortlist: in-review → shortlisted with rank and Panel Score; identity revealable', () => {
    const app = shortlistApplication(
      applicationIn('in-review'),
      { rank: 2, panelScore: 96 },
      SYSTEM_ACTOR,
      at(16),
    );
    expect(app).toMatchObject({
      status: 'shortlisted',
      rank: 2,
      panelScore: 96,
      deliveredAt: at(16),
    });
    expect(canRevealIdentity(app)).toBe(true);
    expect(canRevealIdentity(applicationIn('in-review'))).toBe(false);
  });

  it('pass-over: in-review → not-shortlisted, stays anonymous', () => {
    const app = passOverApplication(
      applicationIn('in-review'),
      { rank: 7, panelScore: 26.5 },
      SYSTEM_ACTOR,
      at(16),
    );
    expect(app).toMatchObject({ status: 'not-shortlisted', rank: 7, panelScore: 26.5 });
    expect(canRevealIdentity(app)).toBe(false);
  });

  it('validates rank (integer >= 1) and Panel Score (finite, > 0)', () => {
    const issues = (rank: number, panelScore: number) =>
      validationIssuesOf(() =>
        shortlistApplication(
          applicationIn('in-review'),
          { rank, panelScore },
          SYSTEM_ACTOR,
          at(16),
        ),
      );
    expect(issues(0, 0)).toEqual(['rank:out-of-range', 'panelScore:out-of-range']);
    expect(issues(1.5, Number.NaN)).toEqual(['rank:out-of-range', 'panelScore:out-of-range']);
    expect(issues(1, Number.POSITIVE_INFINITY)).toEqual(['panelScore:out-of-range']);
    expect(
      validationIssuesOf(() =>
        passOverApplication(
          applicationIn('in-review'),
          { rank: 0, panelScore: 1 },
          SYSTEM_ACTOR,
          at(16),
        ),
      ),
    ).toEqual(['rank:out-of-range']);
  });

  it('only from in-review, by the system', () => {
    expectIllegalTransition(() =>
      shortlistApplication(
        applicationIn('qualified'),
        { rank: 1, panelScore: 9 },
        SYSTEM_ACTOR,
        at(16),
      ),
    );
    expectActorNotAllowed(
      () =>
        passOverApplication(applicationIn('in-review'), { rank: 1, panelScore: 9 }, PRO, at(16)),
      'actor-kind',
    );
  });
});

describe('withdraw and void', () => {
  it('withdrawing during screening frees the running seat', () => {
    const s = started();
    const r = withdrawApplication({ application: s.application, job: s.job }, PRO, at(1));
    expect(r.application).toMatchObject({
      status: 'withdrawn',
      withdrawnAt: at(1),
      withdrawnAfterPanelStart: false,
    });
    expect(r.job.intake).toEqual({ passedCount: 3, runningCount: 0, heldCount: 0 });
  });

  it('withdrawing a qualified Application before Panel Start frees its seat', () => {
    const job = open({ passedCount: 5 });
    const r = withdrawApplication({ application: applicationIn('qualified'), job }, PRO, at(2));
    expect(r.job.intake.passedCount).toBe(4);
  });

  it('after Panel Start the pool is frozen; the withdrawal is recorded', () => {
    const job = jobIn('in-review');
    const r = withdrawApplication({ application: applicationIn('in-review'), job }, PRO, at(9));
    expect(r.job).toBe(job);
    expect(r.application.withdrawnAfterPanelStart).toBe(true);
    const escalated = withdrawApplication(
      { application: applicationIn('in-review'), job: jobIn('escalated') },
      PRO,
      at(13),
    );
    expect(escalated.application.status).toBe('withdrawn');
  });

  it('owner only; not from terminal states', () => {
    expectActorNotAllowed(
      () =>
        withdrawApplication(
          { application: applicationIn('qualified'), job: open({ passedCount: 1 }) },
          OTHER_PRO,
          at(2),
        ),
      'not-owner',
    );
    expectIllegalTransition(() =>
      withdrawApplication(
        { application: applicationIn('shortlisted'), job: jobIn('delivered') },
        PRO,
        at(20),
      ),
    );
  });

  it('voidApplication when the Job is cancelled', () => {
    expect(voidApplication(applicationIn('in-review'), SYSTEM_ACTOR, at(9))).toMatchObject({
      status: 'voided',
      voidedAt: at(9),
    });
    expectIllegalTransition(() =>
      voidApplication(applicationIn('screening-failed'), SYSTEM_ACTOR, at(9)),
    );
  });
});

export type { Application };
