import fc from 'fast-check';
import { computeOCCC, multipleReviewersOCCC } from '@sieve/occc';
import { describe, expect, it } from 'vitest';
import { invariantOf } from '../../../../test-support/assertions';
import { occcConfidenceInterval, occcPointEstimate } from '../index';

// Three-reviewer fixture from the ported library's own test-suite (compute_occc.test.ts).
const THREE = [
  [5.2, 5.5, 5.3],
  [6.1, 6.3, 6.0],
  [4.8, 4.9, 5.0],
  [7.3, 7.1, 7.2],
  [5.9, 6.0, 5.8],
  [6.5, 6.4, 6.6],
  [5.1, 5.3, 5.2],
  [6.8, 6.9, 6.7],
  [5.5, 5.6, 5.4],
  [6.2, 6.1, 6.3],
];

describe('OCCC wrapper', () => {
  it('equals the library point estimate (no bootstrap)', () => {
    const expected = computeOCCC({
      candidates: THREE.map((scores, i) => ({ candidateId: `c${String(i)}`, scores })),
    }).point_estimate;
    const r = occcPointEstimate(THREE);
    expect(r.flags).toEqual([]);
    expect(r.value).toBeCloseTo(expected, 12);
    expect(r.value).toBe(multipleReviewersOCCC(THREE.map((row) => [...row])));
  });

  it('a trio taken from a 5-column matrix equals the OCCC of the extracted columns', () => {
    const five = THREE.map((row, i) => [...row, (row[0] ?? 0) + (i % 3), 10 - (row[1] ?? 0)]);
    const trio = five.map((row) => [row[0] ?? 0, row[3] ?? 0, row[4] ?? 0]);
    expect(occcPointEstimate(trio).value).toBe(multipleReviewersOCCC(trio));
  });

  it('all-equal cells → null with no-variance', () => {
    expect(
      occcPointEstimate([
        [3, 3, 3],
        [3, 3, 3],
        [3, 3, 3],
      ]),
    ).toEqual({ value: null, flags: ['no-variance'] });
  });

  it('rejects malformed matrices', () => {
    expect(invariantOf(() => occcPointEstimate([[1, 2, 3]]))).toBe('occc-matrix-too-few-rows');
    expect(
      invariantOf(() =>
        occcPointEstimate([
          [1, 2],
          [3, 4],
        ]),
      ),
    ).toBe('occc-matrix-must-have-3-columns');
    expect(
      invariantOf(() =>
        occcPointEstimate([
          [1, 2, 3],
          [3, 4],
        ]),
      ),
    ).toBe('occc-matrix-not-rectangular');
    expect(
      invariantOf(() =>
        occcPointEstimate([
          [1, 2, 3],
          [3, 4, Number.NaN],
        ]),
      ),
    ).toBe('occc-matrix-non-finite');
    expect(invariantOf(() => occcConfidenceInterval([[1, 2, 3]]))).toBe('occc-matrix-too-few-rows');
  });

  it('property: invariant under row and column permutations', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.tuple(
            fc.integer({ min: 1, max: 5 }),
            fc.integer({ min: 1, max: 5 }),
            fc.integer({ min: 1, max: 5 }),
          ),
          { minLength: 3, maxLength: 12 },
        ),
        (rows) => {
          const base = occcPointEstimate(rows).value;
          const reversedRows = occcPointEstimate([...rows].reverse()).value;
          const swappedCols = occcPointEstimate(rows.map(([a, b, c]) => [c, a, b])).value;
          if (base === null) {
            expect(reversedRows).toBeNull();
            expect(swappedCols).toBeNull();
          } else {
            expect(reversedRows).toBeCloseTo(base, 9);
            expect(swappedCols).toBeCloseTo(base, 9);
          }
        },
      ),
    );
  });

  it('confidence interval: BCa, reproducible for the same seed, brackets the estimate', () => {
    const a = occcConfidenceInterval(THREE, { seed: 1001, resamples: 500 });
    const b = occcConfidenceInterval(THREE, { seed: 1001, resamples: 500 });
    expect(a).toEqual(b);
    const point = occcPointEstimate(THREE).value ?? 0;
    expect(a.lower).not.toBeNull();
    expect(a.lower ?? 1).toBeLessThanOrEqual(point);
    expect(a.upper ?? 0).toBeGreaterThanOrEqual(point);
    const lib = computeOCCC(
      { candidates: THREE.map((scores, i) => ({ candidateId: `r${String(i)}`, scores })) },
      0.9,
      'y',
      'bca',
      7,
      300,
    );
    expect(occcConfidenceInterval(THREE, { seed: 7, resamples: 300, confLevel: 0.9 })).toEqual({
      lower: lib.boot_ci_lower,
      upper: lib.boot_ci_upper,
    });
    const defaults = computeOCCC(
      { candidates: THREE.map((scores, i) => ({ candidateId: `r${String(i)}`, scores })) },
      0.95,
      'y',
      'bca',
      1001,
      2000,
    );
    expect(occcConfidenceInterval(THREE)).toEqual({
      lower: defaults.boot_ci_lower,
      upper: defaults.boot_ci_upper,
    });
  });

  it('non-finite interval limits become null', () => {
    const flat = [
      [2, 2, 2],
      [2, 2, 2],
      [2, 2, 2],
    ];
    expect(occcConfidenceInterval(flat, { resamples: 50 })).toEqual({ lower: null, upper: null });
  });
});

describe('occcPointEstimate scale invariance', () => {
  it('OCCC is unchanged when every cell is multiplied by one constant (total vs mean scale)', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.tuple(
            fc.integer({ min: 8, max: 40 }),
            fc.integer({ min: 8, max: 40 }),
            fc.integer({ min: 8, max: 40 }),
          ),
          { minLength: 4, maxLength: 12 },
        ),
        (rows) => {
          const totals = rows.map((r) => [...r]);
          const means = totals.map((r) => r.map((x) => x / 8));
          const a = occcPointEstimate(totals).value;
          const b = occcPointEstimate(means).value;
          return a === null ? b === null : b !== null && Math.abs(a - b) < 1e-9;
        },
      ),
    );
  });
});
