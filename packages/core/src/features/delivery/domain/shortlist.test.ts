import { describe, expect, it } from 'vitest';
import { jobIn } from '../../../test-support/job-builders';
import type { ApplicationId } from '../../../shared/domain';
import { invariantOf } from '../../../test-support/assertions';
import { applicationId } from '../../../test-support/fixtures';
import { type RankedApplication } from '../../reviews/domain';
import { buildShortlist } from './index';

const ids = (...xs: string[]): ApplicationId[] => xs.map(applicationId);

/** A ranking entry: only rank matters for Shortlist selection. */
const entry = (id: string, rank: number): RankedApplication => ({
  applicationId: applicationId(id),
  rank,
  panelScore: 100 - rank,
  spread: 0,
  min: 30,
  max: 30,
  tied: false,
});

const SIX = [
  entry('a1', 1),
  entry('a2', 2),
  entry('a3', 3),
  entry('a4', 4),
  entry('a5', 5),
  entry('a6', 6),
];

const job = jobIn('in-review'); // 1 opening → target 3

const memberIds = (r: ReturnType<typeof buildShortlist>) => r.members.map((m) => m.applicationId);

describe('buildShortlist', () => {
  it('the top openings + 2 of the ranking, the rest passed over', () => {
    const r = buildShortlist({ job, ranking: SIX, withdrawnApplicationIds: [] });
    expect(memberIds(r)).toEqual(ids('a1', 'a2', 'a3'));
    expect(r.passedOver.map((m) => m.applicationId)).toEqual(ids('a4', 'a5', 'a6'));
    expect(r.summary).toEqual({ shortlistedCount: 3, target: 3 });
    expect(r.disclosures).toEqual([]);
    expect(
      buildShortlist({
        job: jobIn('in-review', { openings: 3 }),
        ranking: SIX,
        withdrawnApplicationIds: [],
      }).summary,
    ).toEqual({ shortlistedCount: 5, target: 5 });
  });

  it('an Application withdrawn after Panel Start vacates its place; the next-ranked moves up', () => {
    const r = buildShortlist({ job, ranking: SIX, withdrawnApplicationIds: ids('a2') });
    expect(r.members.map((m) => [m.applicationId, m.rank])).toEqual([
      ['a1', 1],
      ['a3', 2],
      ['a4', 3],
    ]);
    expect(r.passedOver.map((m) => [m.applicationId, m.rank])).toEqual([
      ['a5', 4],
      ['a6', 5],
    ]);
  });

  it('every Application tied at the cut-off is included and disclosed (no cap)', () => {
    const ranking = [
      entry('a1', 1),
      entry('a2', 2),
      entry('a3', 3),
      entry('a4', 3),
      entry('a5', 3),
      entry('a6', 6),
    ];
    const r = buildShortlist({ job, ranking, withdrawnApplicationIds: [] });
    expect(memberIds(r)).toEqual(ids('a1', 'a2', 'a3', 'a4', 'a5'));
    expect(r.summary).toEqual({ shortlistedCount: 5, target: 3 });
    expect(r.disclosures).toEqual(['tied-at-cutoff']);
    // ties above the cut-off are just shared ranks
    const above = [entry('a1', 1), entry('a2', 1), entry('a3', 3), entry('a4', 4)];
    expect(
      buildShortlist({ job, ranking: above, withdrawnApplicationIds: [] }).disclosures,
    ).toEqual([]);
  });

  it('withdrawals that empty the ranking leave a short Shortlist (ranking-exhausted) or none', () => {
    const three = SIX.slice(0, 3);
    const short = buildShortlist({ job, ranking: three, withdrawnApplicationIds: ids('a3') });
    expect(short.summary).toEqual({ shortlistedCount: 2, target: 3 });
    expect(short.disclosures).toEqual(['ranking-exhausted']);
    const none = buildShortlist({
      job,
      ranking: three,
      withdrawnApplicationIds: ids('a1', 'a2', 'a3'),
    });
    expect(none.members).toEqual([]);
    expect(none.summary).toEqual({ shortlistedCount: 0, target: 3 });
  });

  it('a withdrawal that breaks a tie clears the tied flag of the Application left behind', () => {
    const tiedEntry = (id: string, rank: number): RankedApplication => ({
      ...entry(id, rank),
      tied: true,
    });
    const ranking = [entry('a1', 1), tiedEntry('a2', 2), tiedEntry('a3', 2), entry('a4', 4)];
    const r = buildShortlist({ job, ranking, withdrawnApplicationIds: ids('a3') });
    expect(r.members.map((m) => [m.applicationId, m.rank, m.tied])).toEqual([
      ['a1', 1, false],
      ['a2', 2, false],
      ['a4', 3, false],
    ]);
    const stillTied = buildShortlist({
      job,
      ranking: [...ranking.slice(0, 3), tiedEntry('a4', 2)],
      withdrawnApplicationIds: ids('a1'),
    });
    expect(stillTied.members.map((m) => [m.applicationId, m.rank, m.tied])).toEqual([
      ['a2', 1, true],
      ['a3', 1, true],
      ['a4', 1, true],
    ]);
  });

  it('a withdrawn id must be in the ranking', () => {
    expect(
      invariantOf(() => buildShortlist({ job, ranking: SIX, withdrawnApplicationIds: ids('zz') })),
    ).toBe('withdrawn-not-in-ranking');
  });
});
