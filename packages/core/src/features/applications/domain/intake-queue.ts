import {
  GuardViolationError,
  addMinutes,
  assertCommandActor,
  assertOwner,
  assertTransition,
  requireUserId,
  defineMachine,
  earliest,
  isAtOrAfter,
  isBefore,
  type Actor,
  type Instant,
  type IntakeQueueEntryId,
  type JobId,
  type UserId,
} from '../../../shared/domain';
import { freeSeats, holdSeat, isIntakeOpen, releaseHeldSeat, type Job } from '../../jobs/domain';

export const INTAKE_QUEUE_STATES = [
  'waiting',
  'offered',
  'claimed',
  'lapsed',
  'closed-out',
  'left',
] as const;
export type IntakeQueueStatus = (typeof INTAKE_QUEUE_STATES)[number];

export const INTAKE_QUEUE_EVENTS = ['offer', 'claim', 'lapse', 'close-out', 'leave'] as const;
export type IntakeQueueEvent = (typeof INTAKE_QUEUE_EVENTS)[number];

export const INTAKE_QUEUE_MACHINE = defineMachine<IntakeQueueStatus, IntakeQueueEvent>({
  name: 'IntakeQueueEntry',
  states: INTAKE_QUEUE_STATES,
  events: INTAKE_QUEUE_EVENTS,
  terminal: ['claimed', 'lapsed', 'closed-out', 'left'],
  transitions: [
    { from: ['waiting'], event: 'offer', to: 'offered', actors: ['system'] },
    { from: ['offered'], event: 'claim', to: 'claimed', actors: ['professional'] },
    { from: ['offered'], event: 'lapse', to: 'lapsed', actors: ['system'] },
    { from: ['waiting', 'offered'], event: 'close-out', to: 'closed-out', actors: ['system'] },
    { from: ['waiting', 'offered'], event: 'leave', to: 'left', actors: ['professional'] },
  ],
});

export interface IntakeQueueEntry {
  readonly id: IntakeQueueEntryId;
  readonly jobId: JobId;
  readonly professionalId: UserId;
  readonly status: IntakeQueueStatus;
  readonly joinedAt: Instant;
  readonly offeredAt: Instant | null;
  readonly holdExpiresAt: Instant | null;
  readonly resolvedAt: Instant | null;
}

/** A Job and a queue entry updated together (Seat counters live on the Job). */
export interface QueueEntryWithJob {
  readonly entry: IntakeQueueEntry;
  readonly job: Job;
}

/**
 * A Professional joins the Intake Queue of a Job whose Seats are all occupied.
 * ActorNotAllowedError (command 'join', reason 'actor-kind') unless a professional.
 * GuardViolationError (all reported together): 'own-job',
 * 'already-applied', 'already-queued', 'intake-closed', 'seat-available' (a Seat is free — start
 * screening instead of queueing).
 */
export function joinIntakeQueue(
  input: {
    readonly id: IntakeQueueEntryId;
    readonly job: Job;
    readonly hasApplication: boolean;
    readonly hasActiveQueueEntry: boolean;
  },
  actor: Actor,
  now: Instant,
): IntakeQueueEntry {
  assertCommandActor(INTAKE_QUEUE_MACHINE, 'join', actor, ['professional']);
  const professionalId = requireUserId(actor);
  const violations: string[] = [];
  if (professionalId === input.job.clientId) violations.push('own-job');
  if (input.hasApplication) violations.push('already-applied');
  if (input.hasActiveQueueEntry) violations.push('already-queued');
  if (!isIntakeOpen(input.job, now)) {
    violations.push('intake-closed');
  } else if (freeSeats(input.job) > 0) {
    violations.push('seat-available');
  }
  if (violations.length > 0) {
    throw new GuardViolationError(violations);
  }
  return {
    id: input.id,
    jobId: input.job.id,
    professionalId,
    status: 'waiting',
    joinedAt: now,
    offeredAt: null,
    holdExpiresAt: null,
    resolvedAt: null,
  };
}

/** The waiting entry to offer the next freed Seat to: earliest joinedAt, ties by id ascending. Null if none. */
export function nextQueueEntryToOffer(
  entries: readonly IntakeQueueEntry[],
): IntakeQueueEntry | null {
  const waiting = entries
    .filter((e) => e.status === 'waiting')
    .sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1));
  return waiting[0] ?? null;
}

/**
 * waiting → offered (system): holds a free Seat for the entrant until
 * min(now + seatHoldMinutes, job.applicationsCloseAt). seatHoldMinutes is a live platform setting.
 * Seat errors from holdSeat: 'intake-closed' | 'no-free-seat'.
 */
export function offerSeatHold(
  entry: IntakeQueueEntry,
  job: Job,
  input: { readonly seatHoldMinutes: number },
  actor: Actor,
  now: Instant,
): QueueEntryWithJob {
  const to = assertTransition(INTAKE_QUEUE_MACHINE, entry.status, 'offer', actor);
  const updatedJob = holdSeat(job, now);
  // holdSeat succeeded, so intake is open and applicationsCloseAt is set.
  const closeAt = job.applicationsCloseAt as Instant;
  return {
    entry: {
      ...entry,
      status: to,
      offeredAt: now,
      holdExpiresAt: earliest(addMinutes(now, input.seatHoldMinutes), closeAt),
    },
    job: updatedJob,
  };
}

/** True when `entry` is an unexpired hold offered to `professionalId` on `jobId`. */
export function isValidHoldFor(
  entry: IntakeQueueEntry,
  professionalId: UserId,
  jobId: JobId,
  now: Instant,
): boolean {
  return (
    entry.status === 'offered' &&
    entry.professionalId === professionalId &&
    entry.jobId === jobId &&
    entry.holdExpiresAt !== null &&
    isBefore(now, entry.holdExpiresAt)
  );
}

/**
 * offered → claimed (professional owner). Called by startScreening when the Professional uses the hold.
 * Guard 'hold-expired' when now >= holdExpiresAt. The Seat itself is converted by reserveSeat.
 */
export function claimSeatHold(
  entry: IntakeQueueEntry,
  actor: Actor,
  now: Instant,
): IntakeQueueEntry {
  const to = assertTransition(INTAKE_QUEUE_MACHINE, entry.status, 'claim', actor);
  assertOwner(actor.userId === entry.professionalId, INTAKE_QUEUE_MACHINE, 'claim', actor);
  if (entry.holdExpiresAt === null || !isBefore(now, entry.holdExpiresAt)) {
    throw new GuardViolationError(['hold-expired']);
  }
  return { ...entry, status: to, resolvedAt: now };
}

/** offered → lapsed (system) once now >= holdExpiresAt (guard 'hold-still-valid'). Releases the held Seat. */
export function lapseSeatHold(
  entry: IntakeQueueEntry,
  job: Job,
  actor: Actor,
  now: Instant,
): QueueEntryWithJob {
  const to = assertTransition(INTAKE_QUEUE_MACHINE, entry.status, 'lapse', actor);
  if (entry.holdExpiresAt !== null && !isAtOrAfter(now, entry.holdExpiresAt)) {
    throw new GuardViolationError(['hold-still-valid']);
  }
  return { entry: { ...entry, status: to, resolvedAt: now }, job: releaseHeldSeat(job, now) };
}

/** waiting|offered → left (professional owner). Releases the held Seat when the entry was offered. */
export function leaveIntakeQueue(
  entry: IntakeQueueEntry,
  job: Job,
  actor: Actor,
  now: Instant,
): QueueEntryWithJob {
  const to = assertTransition(INTAKE_QUEUE_MACHINE, entry.status, 'leave', actor);
  assertOwner(actor.userId === entry.professionalId, INTAKE_QUEUE_MACHINE, 'leave', actor);
  const updatedJob = entry.status === 'offered' ? releaseHeldSeat(job, now) : job;
  return { entry: { ...entry, status: to, resolvedAt: now }, job: updatedJob };
}

/**
 * waiting|offered → closed-out (system) when intake has closed for good (guard 'intake-still-open').
 * Releases the held Seat when the entry was offered.
 */
export function closeOutQueueEntry(
  entry: IntakeQueueEntry,
  job: Job,
  actor: Actor,
  now: Instant,
): QueueEntryWithJob {
  const to = assertTransition(INTAKE_QUEUE_MACHINE, entry.status, 'close-out', actor);
  if (isIntakeOpen(job, now)) {
    throw new GuardViolationError(['intake-still-open']);
  }
  const updatedJob = entry.status === 'offered' ? releaseHeldSeat(job, now) : job;
  return { entry: { ...entry, status: to, resolvedAt: now }, job: updatedJob };
}
