import { describe, expect, it } from 'vitest';
import { jobIn } from '../../../test-support/job-builders';
import { addDays, addMinutes } from '../../../shared/domain';
import { guardViolationsOf, invariantOf } from '../../../test-support/assertions';
import { T0, at } from '../../../test-support/fixtures';
import {
  convertRunningSeatToPassed,
  freeSeats,
  holdSeat,
  isIntakeOpen,
  isPoolFull,
  occupiedSeats,
  releaseHeldSeat,
  releasePassedSeat,
  releaseRunningSeat,
  reserveSeat,
  type Job,
  type JobIntake,
} from './index';

const CLOSE = addDays(T0, 7);
const open = (intake: Partial<JobIntake> = {}): Job =>
  jobIn('accepting-applications', {
    intake: { passedCount: 0, runningCount: 0, heldCount: 0, ...intake },
  });

describe('seats', () => {
  it('counts occupied and free seats (cap 12)', () => {
    const job = open({ passedCount: 5, runningCount: 3, heldCount: 1 });
    expect(occupiedSeats(job)).toBe(9);
    expect(freeSeats(job)).toBe(3);
  });

  it('intake is open only while accepting, before close, and pool not full', () => {
    expect(isIntakeOpen(open(), at(1))).toBe(true);
    expect(isIntakeOpen(open(), CLOSE)).toBe(false);
    expect(isIntakeOpen(open({ passedCount: 12 }), at(1))).toBe(false);
    expect(isIntakeOpen(jobIn('pool-settling'), at(1))).toBe(false);
    expect(
      isIntakeOpen(jobIn('accepting-applications', { applicationsCloseAt: null }), at(1)),
    ).toBe(false);
    expect(isPoolFull(open({ passedCount: 12 }))).toBe(true);
    expect(isPoolFull(open({ passedCount: 11 }))).toBe(false);
  });

  it("reserveSeat takes a free seat, or converts the caller's hold", () => {
    const job = reserveSeat(open({ passedCount: 2 }), { usingHold: false }, at(1));
    expect(job.intake).toEqual({ passedCount: 2, runningCount: 1, heldCount: 0 });
    expect(job.updatedAt).toBe(at(1));
    const withHold = reserveSeat(
      open({ passedCount: 11, heldCount: 1 }),
      { usingHold: true },
      at(1),
    );
    expect(withHold.intake).toEqual({ passedCount: 11, runningCount: 1, heldCount: 0 });
  });

  it('reserveSeat refuses when intake is closed or no seat is free', () => {
    expect(
      guardViolationsOf(() =>
        reserveSeat(open({ passedCount: 11, heldCount: 1 }), { usingHold: false }, at(1)),
      ),
    ).toEqual(['no-free-seat']);
    expect(guardViolationsOf(() => reserveSeat(open(), { usingHold: false }, CLOSE))).toEqual([
      'intake-closed',
    ]);
    expect(
      guardViolationsOf(() => reserveSeat(open({ passedCount: 12 }), { usingHold: true }, at(1))),
    ).toEqual(['intake-closed']);
  });

  it('session outcomes move seats', () => {
    const running = open({ passedCount: 3, runningCount: 2 });
    expect(convertRunningSeatToPassed(running, at(1)).intake).toEqual({
      passedCount: 4,
      runningCount: 1,
      heldCount: 0,
    });
    expect(releaseRunningSeat(running, at(1)).intake).toEqual({
      passedCount: 3,
      runningCount: 1,
      heldCount: 0,
    });
    expect(releasePassedSeat(running, at(1)).intake).toEqual({
      passedCount: 2,
      runningCount: 2,
      heldCount: 0,
    });
  });

  it('holds', () => {
    const held = holdSeat(open({ passedCount: 3 }), at(1));
    expect(held.intake.heldCount).toBe(1);
    expect(releaseHeldSeat(held, at(1)).intake.heldCount).toBe(0);
    expect(guardViolationsOf(() => holdSeat(open({ passedCount: 12 }), at(1)))).toEqual([
      'intake-closed',
    ]);
    expect(
      guardViolationsOf(() => holdSeat(open({ passedCount: 6, runningCount: 6 }), at(1))),
    ).toEqual(['no-free-seat']);
    expect(guardViolationsOf(() => holdSeat(open(), addMinutes(CLOSE, 1)))).toEqual([
      'intake-closed',
    ]);
  });

  it('counters never go negative and the pool is frozen after Panel Start', () => {
    expect(invariantOf(() => releaseRunningSeat(open(), at(1)))).toBe('seat-count-negative');
    expect(invariantOf(() => releaseHeldSeat(open(), at(1)))).toBe('seat-count-negative');
    expect(invariantOf(() => releasePassedSeat(open(), at(1)))).toBe('seat-count-negative');
    expect(invariantOf(() => releasePassedSeat(jobIn('in-review'), at(9)))).toBe(
      'pool-frozen-after-panel-start',
    );
    expect(invariantOf(() => freeSeats(jobIn('draft')))).toBe('job-policy-missing');
  });
});
