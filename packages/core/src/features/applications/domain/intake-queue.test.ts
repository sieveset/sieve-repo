import { describe, expect, it } from 'vitest';
import { jobIn } from '../../../test-support/job-builders';
import { SYSTEM_ACTOR, addDays, addHours, addMinutes } from '../../../shared/domain';
import {
  expectActorNotAllowed,
  guardViolationsOf,
  invariantOf,
} from '../../../test-support/assertions';
import {
  CLIENT,
  CLIENT_ID,
  OTHER_PRO,
  PRO,
  PRO_ID,
  T0,
  at,
  jobId,
  queueEntryId,
} from '../../../test-support/fixtures';
import { describeMachineTable } from '../../../test-support/machine-harness';
import type { Job } from '../../jobs/domain';
import {
  INTAKE_QUEUE_MACHINE,
  claimSeatHold,
  closeOutQueueEntry,
  isValidHoldFor,
  joinIntakeQueue,
  lapseSeatHold,
  leaveIntakeQueue,
  nextQueueEntryToOffer,
  offerSeatHold,
  type IntakeQueueEntry,
} from './index';

describeMachineTable('IntakeQueueEntry machine table', INTAKE_QUEUE_MACHINE, {
  states: ['waiting', 'offered', 'claimed', 'lapsed', 'closed-out', 'left'],
  events: ['offer', 'claim', 'lapse', 'close-out', 'leave'],
  terminal: ['claimed', 'lapsed', 'closed-out', 'left'],
  rows: [
    { from: 'waiting', event: 'offer', to: 'offered', actors: ['system'] },
    { from: 'offered', event: 'claim', to: 'claimed', actors: ['professional'] },
    { from: 'offered', event: 'lapse', to: 'lapsed', actors: ['system'] },
    { from: 'waiting', event: 'close-out', to: 'closed-out', actors: ['system'] },
    { from: 'offered', event: 'close-out', to: 'closed-out', actors: ['system'] },
    { from: 'waiting', event: 'leave', to: 'left', actors: ['professional'] },
    { from: 'offered', event: 'leave', to: 'left', actors: ['professional'] },
  ],
});

const CLOSE = addDays(T0, 7);
const job = (intake: Partial<Job['intake']> = {}): Job =>
  jobIn('accepting-applications', {
    intake: { passedCount: 0, runningCount: 0, heldCount: 0, ...intake },
  });
const FULL = job({ passedCount: 10, runningCount: 2 });
const entry = (overrides: Partial<IntakeQueueEntry> = {}): IntakeQueueEntry => ({
  id: queueEntryId('q-1'),
  jobId: jobId('job-1'),
  professionalId: PRO_ID,
  status: 'waiting',
  joinedAt: at(1),
  offeredAt: null,
  holdExpiresAt: null,
  resolvedAt: null,
  ...overrides,
});

describe('intake queue commands', () => {
  it('joinIntakeQueue only when every seat is occupied', () => {
    const e = joinIntakeQueue(
      { id: queueEntryId('q-9'), job: FULL, hasApplication: false, hasActiveQueueEntry: false },
      PRO,
      at(1),
    );
    expect(e).toEqual({
      id: 'q-9',
      jobId: 'job-1',
      professionalId: PRO_ID,
      status: 'waiting',
      joinedAt: at(1),
      offeredAt: null,
      holdExpiresAt: null,
      resolvedAt: null,
    });
    expect(
      guardViolationsOf(() =>
        joinIntakeQueue(
          { id: queueEntryId('q'), job: job(), hasApplication: true, hasActiveQueueEntry: true },
          { kind: 'professional', userId: CLIENT_ID },
          at(1),
        ),
      ),
    ).toEqual(['own-job', 'already-applied', 'already-queued', 'seat-available']);
    expect(
      guardViolationsOf(() =>
        joinIntakeQueue(
          { id: queueEntryId('q'), job: FULL, hasApplication: false, hasActiveQueueEntry: false },
          PRO,
          CLOSE,
        ),
      ),
    ).toEqual(['intake-closed']);
    expectActorNotAllowed(
      () =>
        joinIntakeQueue(
          { id: queueEntryId('q'), job: FULL, hasApplication: false, hasActiveQueueEntry: false },
          CLIENT,
          at(1),
        ),
      'actor-kind',
    );
    expect(
      invariantOf(() =>
        joinIntakeQueue(
          { id: queueEntryId('q'), job: FULL, hasApplication: false, hasActiveQueueEntry: false },
          { kind: 'professional', userId: null },
          at(1),
        ),
      ),
    ).toBe('actor-without-user');
  });

  it('nextQueueEntryToOffer: earliest waiting, ties by id', () => {
    expect(nextQueueEntryToOffer([])).toBeNull();
    const a = entry({ id: queueEntryId('b'), joinedAt: at(2) });
    const b = entry({ id: queueEntryId('c'), joinedAt: at(1) });
    const c = entry({ id: queueEntryId('a'), joinedAt: at(1) });
    const offered = entry({ id: queueEntryId('0'), joinedAt: T0, status: 'offered' });
    expect(nextQueueEntryToOffer([a, b, c, offered])?.id).toBe('a');
    expect(nextQueueEntryToOffer([a, b])?.id).toBe('c');
    expect(nextQueueEntryToOffer([b, c])?.id).toBe('a');
    expect(nextQueueEntryToOffer([c, b])?.id).toBe('a');
    expect(nextQueueEntryToOffer([offered])).toBeNull();
  });

  it('offerSeatHold holds a seat until min(now + holdMinutes, close)', () => {
    const freed = job({ passedCount: 10, runningCount: 1 });
    const r = offerSeatHold(entry(), freed, { seatHoldMinutes: 60 }, SYSTEM_ACTOR, at(2));
    expect(r.entry).toMatchObject({
      status: 'offered',
      offeredAt: at(2),
      holdExpiresAt: addHours(at(2), 1),
    });
    expect(r.job.intake.heldCount).toBe(1);
    const late = offerSeatHold(
      entry(),
      freed,
      { seatHoldMinutes: 60 },
      SYSTEM_ACTOR,
      addMinutes(CLOSE, -10),
    );
    expect(late.entry.holdExpiresAt).toBe(CLOSE);
    expect(
      guardViolationsOf(() =>
        offerSeatHold(entry(), FULL, { seatHoldMinutes: 60 }, SYSTEM_ACTOR, at(2)),
      ),
    ).toEqual(['no-free-seat']);
  });

  it('isValidHoldFor', () => {
    const e = entry({ status: 'offered', holdExpiresAt: at(3) });
    expect(isValidHoldFor(e, PRO_ID, jobId('job-1'), at(2))).toBe(true);
    expect(isValidHoldFor(e, PRO_ID, jobId('job-1'), at(3))).toBe(false);
    expect(isValidHoldFor(e, CLIENT_ID, jobId('job-1'), at(2))).toBe(false);
    expect(isValidHoldFor(e, PRO_ID, jobId('job-2'), at(2))).toBe(false);
    expect(isValidHoldFor(entry({ holdExpiresAt: at(3) }), PRO_ID, jobId('job-1'), at(2))).toBe(
      false,
    );
    expect(isValidHoldFor(entry({ status: 'offered' }), PRO_ID, jobId('job-1'), at(2))).toBe(false);
  });

  it('claimSeatHold before expiry, owner only', () => {
    const e = entry({ status: 'offered', holdExpiresAt: at(3) });
    expect(claimSeatHold(e, PRO, at(2))).toMatchObject({ status: 'claimed', resolvedAt: at(2) });
    expect(guardViolationsOf(() => claimSeatHold(e, PRO, at(3)))).toEqual(['hold-expired']);
    expect(
      guardViolationsOf(() => claimSeatHold(entry({ status: 'offered' }), PRO, at(2))),
    ).toEqual(['hold-expired']);
    expectActorNotAllowed(() => claimSeatHold(e, OTHER_PRO, at(2)), 'not-owner');
  });

  it('lapseSeatHold after expiry releases the seat', () => {
    const e = entry({ status: 'offered', holdExpiresAt: at(3) });
    const held = job({ passedCount: 10, heldCount: 1 });
    expect(guardViolationsOf(() => lapseSeatHold(e, held, SYSTEM_ACTOR, at(2)))).toEqual([
      'hold-still-valid',
    ]);
    const r = lapseSeatHold(e, held, SYSTEM_ACTOR, at(3));
    expect(r.entry).toMatchObject({ status: 'lapsed', resolvedAt: at(3) });
    expect(r.job.intake.heldCount).toBe(0);
    expect(
      lapseSeatHold(entry({ status: 'offered' }), held, SYSTEM_ACTOR, at(3)).entry.status,
    ).toBe('lapsed');
  });

  it('leaveIntakeQueue releases a held seat only when offered', () => {
    const held = job({ passedCount: 10, heldCount: 1 });
    const fromOffer = leaveIntakeQueue(
      entry({ status: 'offered', holdExpiresAt: at(3) }),
      held,
      PRO,
      at(2),
    );
    expect(fromOffer.entry.status).toBe('left');
    expect(fromOffer.job.intake.heldCount).toBe(0);
    const fromWaiting = leaveIntakeQueue(entry(), FULL, PRO, at(2));
    expect(fromWaiting.job).toBe(FULL);
    expectActorNotAllowed(() => leaveIntakeQueue(entry(), FULL, OTHER_PRO, at(2)), 'not-owner');
  });

  it('closeOutQueueEntry only once intake has closed for good', () => {
    expect(guardViolationsOf(() => closeOutQueueEntry(entry(), FULL, SYSTEM_ACTOR, at(2)))).toEqual(
      ['intake-still-open'],
    );
    const closed = jobIn('pool-settling', {
      intake: { passedCount: 10, runningCount: 0, heldCount: 1 },
    });
    const r = closeOutQueueEntry(
      entry({ status: 'offered', holdExpiresAt: CLOSE }),
      closed,
      SYSTEM_ACTOR,
      CLOSE,
    );
    expect(r.entry).toMatchObject({ status: 'closed-out', resolvedAt: CLOSE });
    expect(r.job.intake.heldCount).toBe(0);
    const w = closeOutQueueEntry(entry(), closed, SYSTEM_ACTOR, CLOSE);
    expect(w.job).toBe(closed);
  });
});
