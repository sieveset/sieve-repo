import {
  GuardViolationError,
  InvariantViolationError,
  isBefore,
  type Instant,
} from '../../../shared/domain';
import { requirePolicy, type Job, type JobIntake } from './job';

/**
 * Seat accounting for the capped Qualified Pool. A Seat is occupied by a passed Application,
 * a running screening session, or an active Seat Hold. These helpers never change `status`;
 * they only update `job.intake` (and `updatedAt`).
 */
export function occupiedSeats(job: Job): number {
  return job.intake.passedCount + job.intake.runningCount + job.intake.heldCount;
}

export function freeSeats(job: Job): number {
  return requirePolicy(job).maxPanelPool - occupiedSeats(job);
}

/** Intake is open while the Job accepts applications, before its close time, and the pool is not full. */
export function isIntakeOpen(job: Job, now: Instant): boolean {
  return (
    job.status === 'accepting-applications' &&
    job.applicationsCloseAt !== null &&
    isBefore(now, job.applicationsCloseAt) &&
    job.intake.passedCount < requirePolicy(job).maxPanelPool
  );
}

/** True when the pool is full, so the Panel can start immediately (Job `start-panel` from accepting-applications). */
export function isPoolFull(job: Job): boolean {
  return job.intake.passedCount >= requirePolicy(job).maxPanelPool;
}

function withIntake(job: Job, intake: JobIntake, now: Instant): Job {
  if (intake.passedCount < 0 || intake.runningCount < 0 || intake.heldCount < 0) {
    throw new InvariantViolationError('seat-count-negative');
  }
  return { ...job, intake, updatedAt: now };
}

/**
 * A screening session starts and occupies a Seat.
 * - usingHold=true: converts one held Seat into a running one (the caller verified the hold is theirs).
 * - usingHold=false: needs a free Seat.
 * Throws GuardViolationError: 'intake-closed' | 'no-free-seat'.
 */
export function reserveSeat(job: Job, input: { readonly usingHold: boolean }, now: Instant): Job {
  if (!isIntakeOpen(job, now)) {
    throw new GuardViolationError(['intake-closed']);
  }
  if (input.usingHold) {
    return withIntake(
      job,
      {
        ...job.intake,
        heldCount: job.intake.heldCount - 1,
        runningCount: job.intake.runningCount + 1,
      },
      now,
    );
  }
  if (freeSeats(job) <= 0) {
    throw new GuardViolationError(['no-free-seat']);
  }
  return withIntake(job, { ...job.intake, runningCount: job.intake.runningCount + 1 }, now);
}

/** A running session ended without passing (failed, expired, or withdrawn): its Seat is released. */
export function releaseRunningSeat(job: Job, now: Instant): Job {
  return withIntake(job, { ...job.intake, runningCount: job.intake.runningCount - 1 }, now);
}

/** A running session passed: its Seat now belongs to a qualified Application. */
export function convertRunningSeatToPassed(job: Job, now: Instant): Job {
  return withIntake(
    job,
    {
      ...job.intake,
      runningCount: job.intake.runningCount - 1,
      passedCount: job.intake.passedCount + 1,
    },
    now,
  );
}

/** A qualified Application was withdrawn before Panel Start: its Seat is released. */
export function releasePassedSeat(job: Job, now: Instant): Job {
  if (job.panelStartedAt !== null) {
    throw new InvariantViolationError('pool-frozen-after-panel-start');
  }
  return withIntake(job, { ...job.intake, passedCount: job.intake.passedCount - 1 }, now);
}

/** A Seat Hold is offered to the head of the Intake Queue. Throws GuardViolationError: 'intake-closed' | 'no-free-seat'. */
export function holdSeat(job: Job, now: Instant): Job {
  if (!isIntakeOpen(job, now)) {
    throw new GuardViolationError(['intake-closed']);
  }
  if (freeSeats(job) <= 0) {
    throw new GuardViolationError(['no-free-seat']);
  }
  return withIntake(job, { ...job.intake, heldCount: job.intake.heldCount + 1 }, now);
}

/** A Seat Hold lapsed, was declined, or was closed out: its Seat is released. */
export function releaseHeldSeat(job: Job, now: Instant): Job {
  return withIntake(job, { ...job.intake, heldCount: job.intake.heldCount - 1 }, now);
}
