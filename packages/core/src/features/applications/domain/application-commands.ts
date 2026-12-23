import {
  GuardViolationError,
  InvariantViolationError,
  addMinutes,
  assertCommandActor,
  assertOwner,
  assertTransition,
  isAfter,
  requireUserId,
  throwIfIssues,
  type Actor,
  type ApplicationId,
  type EvidencePackageId,
  type Instant,
  type Rng,
  type ValidationIssue,
} from '../../../shared/domain';
import {
  convertRunningSeatToPassed,
  releasePassedSeat,
  releaseRunningSeat,
  requirePolicy,
  reserveSeat,
  type Job,
} from '../../jobs/domain';
import type { Application, ScreeningSession } from './application';
import { APPLICATION_MACHINE, type ApplicationEvent } from './application-machine';
import { claimSeatHold, isValidHoldFor, type IntakeQueueEntry } from './intake-queue';
import {
  drawScreeningQuestions,
  gradeEligibility,
  gradeKnowledgeCheck,
  type EligibilityAnswers,
  type ScreeningQuestion,
} from './screening';

function assertApplicationOwner(app: Application, event: ApplicationEvent, actor: Actor): void {
  assertOwner(actor.userId === app.professionalId, APPLICATION_MACHINE, event, actor);
}

export interface StartScreeningInput {
  readonly applicationId: ApplicationId;
  readonly job: Job;
  /** True if this Professional already has an Application (in any status) for this Job. */
  readonly hasExistingApplication: boolean;
  /** True if this Professional holds any Review Assignment on this Job. */
  readonly isOnJobReviewerPanel: boolean;
  /** The Professional's offered Seat Hold on this Job, if they are using one. */
  readonly heldQueueEntry: IntakeQueueEntry | null;
  readonly bank: readonly ScreeningQuestion[];
  readonly approvedSuggestedQuestions: readonly ScreeningQuestion[];
  readonly rng: Rng;
}

export interface StartScreeningResult {
  readonly application: Application;
  readonly job: Job;
  readonly session: ScreeningSession;
  /** The claimed queue entry when a hold was used, otherwise null. */
  readonly queueEntry: IntakeQueueEntry | null;
}

/**
 * Creates an Application in status 'screening' and reserves a Seat (applying IS starting screening).
 * ActorNotAllowedError (command 'apply', reason 'actor-kind') unless a professional.
 * GuardViolationError: all of 'own-job',
 * 'already-applied', 'on-reviewer-panel', 'hold-not-valid' together; then Seat guards
 * 'intake-closed' | 'no-free-seat'; then question-draw guards.
 */
export function startScreening(
  input: StartScreeningInput,
  actor: Actor,
  now: Instant,
): StartScreeningResult {
  assertCommandActor(APPLICATION_MACHINE, 'apply', actor, ['professional']);
  const professionalId = requireUserId(actor);
  const { job } = input;
  const violations: string[] = [];
  if (professionalId === job.clientId) violations.push('own-job');
  if (input.hasExistingApplication) violations.push('already-applied');
  if (input.isOnJobReviewerPanel) violations.push('on-reviewer-panel');
  const hold = input.heldQueueEntry;
  if (hold !== null && !isValidHoldFor(hold, professionalId, job.id, now)) {
    violations.push('hold-not-valid');
  }
  if (violations.length > 0) {
    throw new GuardViolationError(violations);
  }
  const policy = requirePolicy(job);
  const updatedJob = reserveSeat(job, { usingHold: hold !== null }, now);
  const questions = drawScreeningQuestions({
    bank: input.bank,
    approvedSuggested: input.approvedSuggestedQuestions,
    count: policy.questionCount,
    rng: input.rng,
  });
  const application: Application = {
    id: input.applicationId,
    jobId: job.id,
    professionalId,
    status: 'screening',
    createdAt: now,
    updatedAt: now,
    screening: {
      startedAt: now,
      expiresAt: addMinutes(now, policy.screeningSessionMinutes),
      questionVersionIds: questions.map((q) => q.questionVersionId),
      passMark: policy.passMark,
      submittedAt: null,
      knowledgeScore: null,
      failedEligibilityChecks: [],
    },
    screeningFailureReason: null,
    rate: null,
    evidencePackageId: null,
    qualifiedAt: null,
    rank: null,
    panelScore: null,
    withdrawnAt: null,
    withdrawnAfterPanelStart: false,
    deliveredAt: null,
    voidedAt: null,
  };
  return {
    application,
    job: updatedJob,
    session: {
      applicationId: input.applicationId,
      jobId: job.id,
      questions,
      knowledgeAnswers: null,
      submittedAt: null,
    },
    queueEntry: hold === null ? null : claimSeatHold(hold, actor, now),
  };
}

export interface SubmitScreeningInput {
  readonly application: Application;
  readonly job: Job;
  readonly session: ScreeningSession;
  readonly eligibility: EligibilityAnswers;
  /** Chosen option index per question, in session.questions order. */
  readonly knowledgeAnswers: readonly number[];
  /** The Evidence Package the service froze for this Application (used only when it passes). */
  readonly evidencePackageId: EvidencePackageId;
}

export interface ApplicationWithJob {
  readonly application: Application;
  readonly job: Job;
}

/**
 * screening → qualified ('pass') or screening-failed ('fail'), by the owning Professional.
 * Pass requires every eligibility check to pass AND knowledgeScore >= passMark.
 * failure reason: 'eligibility' if any eligibility check failed, else 'knowledge'.
 * Guard 'screening-expired' when now > expiresAt. Grading validation errors.
 * InvariantViolationError 'session-mismatch'.
 * Seats: pass converts the running Seat to passed; fail releases it.
 */
export function submitScreening(
  input: SubmitScreeningInput,
  actor: Actor,
  now: Instant,
): ApplicationWithJob & { readonly session: ScreeningSession } {
  const app = input.application;
  assertTransition(APPLICATION_MACHINE, app.status, 'pass', actor);
  assertApplicationOwner(app, 'pass', actor);
  if (input.session.applicationId !== app.id || input.job.id !== app.jobId) {
    throw new InvariantViolationError('session-mismatch');
  }
  if (isAfter(now, app.screening.expiresAt)) {
    throw new GuardViolationError(['screening-expired']);
  }
  const eligibility = gradeEligibility(input.job, input.eligibility);
  const score = gradeKnowledgeCheck(input.session.questions, input.knowledgeAnswers);
  const passed = eligibility.passed && score >= app.screening.passMark;
  const to = assertTransition(APPLICATION_MACHINE, app.status, passed ? 'pass' : 'fail', actor);
  const screening = {
    ...app.screening,
    submittedAt: now,
    knowledgeScore: score,
    failedEligibilityChecks: eligibility.failedChecks,
  };
  const session: ScreeningSession = {
    ...input.session,
    knowledgeAnswers: input.knowledgeAnswers,
    submittedAt: now,
  };
  if (passed) {
    return {
      application: {
        ...app,
        status: to,
        screening,
        rate: input.eligibility.rate,
        evidencePackageId: input.evidencePackageId,
        qualifiedAt: now,
        updatedAt: now,
      },
      job: convertRunningSeatToPassed(input.job, now),
      session,
    };
  }
  return {
    application: {
      ...app,
      status: to,
      screening,
      rate: input.eligibility.rate,
      screeningFailureReason: eligibility.passed ? 'knowledge' : 'eligibility',
      updatedAt: now,
    },
    job: releaseRunningSeat(input.job, now),
    session,
  };
}

/** screening → screening-failed (system) once now > expiresAt (guard 'screening-still-running'). Releases the Seat. */
export function expireScreening(
  input: ApplicationWithJob,
  actor: Actor,
  now: Instant,
): ApplicationWithJob {
  const app = input.application;
  const to = assertTransition(APPLICATION_MACHINE, app.status, 'expire', actor);
  if (!isAfter(now, app.screening.expiresAt)) {
    throw new GuardViolationError(['screening-still-running']);
  }
  return {
    application: { ...app, status: to, screeningFailureReason: 'expired', updatedAt: now },
    job: releaseRunningSeat(input.job, now),
  };
}

/** qualified → in-review (system) at the Job's Panel Start. */
export function releaseToPanel(app: Application, actor: Actor, now: Instant): Application {
  const to = assertTransition(APPLICATION_MACHINE, app.status, 'release-to-panel', actor);
  return { ...app, status: to, updatedAt: now };
}

/** Where an Application landed in the final ranking (D32): its delivered rank and Panel Score. */
export interface DeliveryPlacement {
  readonly rank: number;
  readonly panelScore: number;
}

function deliverWith(
  app: Application,
  event: 'shortlist' | 'pass-over',
  input: DeliveryPlacement,
  actor: Actor,
  now: Instant,
): Application {
  const to = assertTransition(APPLICATION_MACHINE, app.status, event, actor);
  const issues: ValidationIssue[] = [];
  if (!Number.isSafeInteger(input.rank) || input.rank < 1) {
    issues.push({ path: 'rank', code: 'out-of-range' });
  }
  if (!Number.isFinite(input.panelScore) || input.panelScore <= 0) {
    issues.push({ path: 'panelScore', code: 'out-of-range' });
  }
  throwIfIssues(issues);
  return {
    ...app,
    status: to,
    rank: input.rank,
    panelScore: input.panelScore,
    deliveredAt: now,
    updatedAt: now,
  };
}

/**
 * At Delivery (system): in-review → shortlisted, recording the delivered rank and Panel Score; the
 * Application becomes revealable to the Client. ValidationError rank:out-of-range (integer >= 1),
 * panelScore:out-of-range (finite and > 0).
 */
export function shortlistApplication(
  app: Application,
  input: DeliveryPlacement,
  actor: Actor,
  now: Instant,
): Application {
  return deliverWith(app, 'shortlist', input, actor, now);
}

/** At Delivery (system): in-review → not-shortlisted (stays anonymous). Same validation as shortlist. */
export function passOverApplication(
  app: Application,
  input: DeliveryPlacement,
  actor: Actor,
  now: Instant,
): Application {
  return deliverWith(app, 'pass-over', input, actor, now);
}

/**
 * Any open state → withdrawn (professional owner).
 * Seats: 'screening' releases the running Seat; 'qualified' before Panel Start releases the passed Seat;
 * otherwise the Job is unchanged. `withdrawnAfterPanelStart` records whether Panel Start had happened.
 */
export function withdrawApplication(
  input: ApplicationWithJob,
  actor: Actor,
  now: Instant,
): ApplicationWithJob {
  const app = input.application;
  const to = assertTransition(APPLICATION_MACHINE, app.status, 'withdraw', actor);
  assertApplicationOwner(app, 'withdraw', actor);
  let job = input.job;
  if (app.status === 'screening') {
    job = releaseRunningSeat(job, now);
  } else if (app.status === 'qualified' && job.panelStartedAt === null) {
    job = releasePassedSeat(job, now);
  }
  return {
    application: {
      ...app,
      status: to,
      withdrawnAt: now,
      withdrawnAfterPanelStart: job.panelStartedAt !== null,
      updatedAt: now,
    },
    job,
  };
}

/** Any open state → voided (system) because the Job was cancelled. */
export function voidApplication(app: Application, actor: Actor, now: Instant): Application {
  const to = assertTransition(APPLICATION_MACHINE, app.status, 'void', actor);
  return { ...app, status: to, voidedAt: now, updatedAt: now };
}

/** Identity, rate and contact details may be revealed to the Client only for shortlisted Applications. */
export function canRevealIdentity(app: Application): boolean {
  return app.status === 'shortlisted';
}
