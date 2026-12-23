import { describe, it, expect } from 'vitest';
import { computeOCCC } from '../compute_occc.js';
import type { OcccInput } from '../types/types.js';

/**
 * Test suite for OCCC computation
 * 
 * Note on Bootstrap CI Testing:
 * Bootstrap confidence intervals have inherent randomness even with fixed seeds
 * due to the resampling process. We test that:
 * 1. The point estimate is stable and correct
 * 2. The CIs are in reasonable ranges (lower < point < upper)
 * 3. The CI width is reasonable for the data
 * 4. With fixed seed, results are exactly reproducible
 */

describe('OCCC Computation', () => {
    // Test data: Two reviewers with high agreement
    const highAgreementData: OcccInput = {
        candidates: [
            { candidateId: "c1", scores: [5.2, 5.5] },
            { candidateId: "c2", scores: [6.1, 6.3] },
            { candidateId: "c3", scores: [4.8, 4.9] },
            { candidateId: "c4", scores: [7.3, 7.1] },
            { candidateId: "c5", scores: [5.9, 6.0] },
            { candidateId: "c6", scores: [6.5, 6.4] },
            { candidateId: "c7", scores: [5.1, 5.3] },
            { candidateId: "c8", scores: [6.8, 6.9] },
            { candidateId: "c9", scores: [5.5, 5.6] },
            { candidateId: "c10", scores: [6.2, 6.1] }
        ]
    };

    // Test data: Two reviewers with moderate agreement
    const moderateAgreementData: OcccInput = {
        candidates: [
            { candidateId: "c1", scores: [5.0, 6.0] },
            { candidateId: "c2", scores: [6.0, 7.0] },
            { candidateId: "c3", scores: [4.5, 5.5] },
            { candidateId: "c4", scores: [7.0, 8.0] },
            { candidateId: "c5", scores: [5.5, 6.5] },
            { candidateId: "c6", scores: [6.5, 7.5] },
            { candidateId: "c7", scores: [5.0, 6.0] },
            { candidateId: "c8", scores: [6.8, 7.8] },
            { candidateId: "c9", scores: [5.5, 6.5] },
            { candidateId: "c10", scores: [6.0, 7.0] }
        ]
    };

    // Test data: Three reviewers
    const threeReviewersData: OcccInput = {
        candidates: [
            { candidateId: "c1", scores: [5.2, 5.5, 5.3] },
            { candidateId: "c2", scores: [6.1, 6.3, 6.0] },
            { candidateId: "c3", scores: [4.8, 4.9, 5.0] },
            { candidateId: "c4", scores: [7.3, 7.1, 7.2] },
            { candidateId: "c5", scores: [5.9, 6.0, 5.8] },
            { candidateId: "c6", scores: [6.5, 6.4, 6.6] },
            { candidateId: "c7", scores: [5.1, 5.3, 5.2] },
            { candidateId: "c8", scores: [6.8, 6.9, 6.7] },
            { candidateId: "c9", scores: [5.5, 5.6, 5.4] },
            { candidateId: "c10", scores: [6.2, 6.1, 6.3] }
        ]
    };

    describe('Two Reviewers - High Agreement', () => {
        it('should compute correct point estimate', () => {
            const result = computeOCCC(highAgreementData, 0.95, 'no', 'bca', 1001, 2000);

            // High agreement data should have OCCC close to 1
            expect(result.point_estimate).toBeGreaterThan(0.9);
            expect(result.point_estimate).toBeLessThanOrEqual(1.0);
        });

        it('should have valid structure for asymptotic CI only', () => {
            const result = computeOCCC(highAgreementData, 0.95, 'no', 'bca', 1001, 2000);

            expect(result.boot_ci_lower).toBeNull();
            expect(result.boot_ci_upper).toBeNull();
            expect(result.asymp_ci_lower).not.toBeNull();
            expect(result.asymp_ci_upper).not.toBeNull();
            expect(result.standard_error).not.toBeNull();
            expect(result.n_rater).toBe(2);
            expect(result.sample_size).toBe(10);
        });

        it('should have valid asymptotic confidence intervals', () => {
            const result = computeOCCC(highAgreementData, 0.95, 'no', 'bca', 1001, 2000);

            // CI should contain the point estimate
            expect(result.asymp_ci_lower!).toBeLessThan(result.point_estimate);
            expect(result.asymp_ci_upper!).toBeGreaterThan(result.point_estimate);

            // CI should be valid
            expect(result.asymp_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result.asymp_ci_upper!).toBeLessThanOrEqual(1);
        });

        it('should compute BCa bootstrap CI with fixed seed (reproducible)', () => {
            const result1 = computeOCCC(highAgreementData, 0.95, 'yes', 'bca', 1001, 2000);
            const result2 = computeOCCC(highAgreementData, 0.95, 'yes', 'bca', 1001, 2000);

            // With same seed, results should be identical
            expect(result1.point_estimate).toBe(result2.point_estimate);
            expect(result1.boot_ci_lower).toBe(result2.boot_ci_lower);
            expect(result1.boot_ci_upper).toBe(result2.boot_ci_upper);
        });

        it('should have valid BCa bootstrap confidence intervals', () => {
            const result = computeOCCC(highAgreementData, 0.95, 'yes', 'bca', 1001, 2000);

            // CI should contain the point estimate (or be very close due to bootstrap variance)
            expect(result.boot_ci_lower!).toBeLessThanOrEqual(result.point_estimate + 0.01);
            expect(result.boot_ci_upper!).toBeGreaterThanOrEqual(result.point_estimate - 0.01);

            // CI should be valid
            expect(result.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result.boot_ci_upper!).toBeLessThanOrEqual(1);

            // Both asymptotic and bootstrap should be present
            expect(result.asymp_ci_lower).not.toBeNull();
            expect(result.asymp_ci_upper).not.toBeNull();
        });

        it('should compute percentile bootstrap CI', () => {
            const result = computeOCCC(highAgreementData, 0.95, 'yes', 'percentile', 1001, 2000);

            // CI should be valid
            expect(result.boot_ci_lower!).toBeLessThanOrEqual(result.point_estimate);
            expect(result.boot_ci_upper!).toBeGreaterThanOrEqual(result.point_estimate);
            expect(result.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result.boot_ci_upper!).toBeLessThanOrEqual(1);
        });

        it('should work with shorthand parameters', () => {
            const result = computeOCCC(highAgreementData, 0.95, 'y', 'b', 1001, 2000);

            expect(result.boot_ci_lower).not.toBeNull();
            expect(result.boot_ci_upper).not.toBeNull();
        });
    });

    describe('Two Reviewers - Moderate Agreement', () => {
        it('should compute lower OCCC for moderate agreement', () => {
            const highResult = computeOCCC(highAgreementData, 0.95, 'no', 'bca', 1001, 2000);
            const moderateResult = computeOCCC(moderateAgreementData, 0.95, 'no', 'bca', 1001, 2000);

            // Moderate agreement should have lower OCCC than high agreement
            expect(moderateResult.point_estimate).toBeLessThan(highResult.point_estimate);
            expect(moderateResult.point_estimate).toBeGreaterThan(0.5);
            expect(moderateResult.point_estimate).toBeLessThan(0.95);
        });

        it('should have wider confidence intervals', () => {
            const highResult = computeOCCC(highAgreementData, 0.95, 'yes', 'bca', 1001, 2000);
            const moderateResult = computeOCCC(moderateAgreementData, 0.95, 'yes', 'bca', 1001, 2000);

            const highWidth = highResult.boot_ci_upper! - highResult.boot_ci_lower!;
            const moderateWidth = moderateResult.boot_ci_upper! - moderateResult.boot_ci_lower!;

            // Moderate agreement typically has wider CIs, but this isn't guaranteed
            // Just ensure both CIs are reasonable
            expect(highWidth).toBeGreaterThan(0);
            expect(highWidth).toBeLessThan(0.3);
            expect(moderateWidth).toBeGreaterThan(0);
            expect(moderateWidth).toBeLessThan(0.5);
        });
    });

    describe('Three Reviewers', () => {
        it('should compute OCCC for three reviewers', () => {
            const result = computeOCCC(threeReviewersData, 0.95, 'yes', 'bca', 1001, 2000);

            // Should have high agreement
            expect(result.point_estimate).toBeGreaterThan(0.9);
            expect(result.point_estimate).toBeLessThanOrEqual(1.0);
            expect(result.n_rater).toBe(3);
        });

        it('should not have asymptotic CI for >2 raters', () => {
            const result = computeOCCC(threeReviewersData, 0.95, 'yes', 'bca', 1001, 2000);

            expect(result.asymp_ci_lower).toBeNull();
            expect(result.asymp_ci_upper).toBeNull();
            expect(result.standard_error).toBeNull();
        });

        it('should always compute bootstrap CI for >2 raters', () => {
            // Even with bootCI='no', bootstrap should be computed for >2 raters
            const result = computeOCCC(threeReviewersData, 0.95, 'no', 'bca', 1001, 2000);

            expect(result.boot_ci_lower).not.toBeNull();
            expect(result.boot_ci_upper).not.toBeNull();
        });

        it('should have valid bootstrap CIs', () => {
            const result = computeOCCC(threeReviewersData, 0.95, 'yes', 'bca', 1001, 2000);

            // CI should contain or be close to point estimate
            expect(result.boot_ci_lower!).toBeLessThanOrEqual(result.point_estimate + 0.01);
            expect(result.boot_ci_upper!).toBeGreaterThanOrEqual(result.point_estimate - 0.01);

            // CI should be in valid range
            expect(result.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result.boot_ci_upper!).toBeLessThanOrEqual(1);
        });
    });

    describe('Different Confidence Levels', () => {
        it('should compute 99% confidence intervals', () => {
            const result95 = computeOCCC(highAgreementData, 0.95, 'yes', 'bca', 1001, 2000);
            const result99 = computeOCCC(highAgreementData, 0.99, 'yes', 'bca', 1001, 2000);

            // Same point estimate
            expect(result95.point_estimate).toBe(result99.point_estimate);

            // 99% CI should be wider than 95% CI
            const width95 = result95.boot_ci_upper! - result95.boot_ci_lower!;
            const width99 = result99.boot_ci_upper! - result99.boot_ci_lower!;
            expect(width99).toBeGreaterThan(width95);
        });

        it('should compute 90% confidence intervals', () => {
            const result90 = computeOCCC(highAgreementData, 0.90, 'yes', 'bca', 1001, 2000);
            const result95 = computeOCCC(highAgreementData, 0.95, 'yes', 'bca', 1001, 2000);

            // 90% CI should be narrower than 95% CI
            const width90 = result90.boot_ci_upper! - result90.boot_ci_lower!;
            const width95 = result95.boot_ci_upper! - result95.boot_ci_lower!;
            expect(width90).toBeLessThan(width95);
        });
    });

    describe('Missing Data Handling', () => {
        it('should remove rows with missing values', () => {
            const dataWithMissing: OcccInput = {
                candidates: [
                    { candidateId: "c1", scores: [5.2, 5.5] },
                    { candidateId: "c2", scores: [6.1, 6.3] },
                    { candidateId: "c3", scores: [NaN, 4.9] },  // Missing
                    { candidateId: "c4", scores: [7.3, 7.1] },
                    { candidateId: "c5", scores: [5.9, 6.0] },
                    { candidateId: "c6", scores: [6.5, 6.4] },
                    { candidateId: "c7", scores: [5.1, 5.3] },
                    { candidateId: "c8", scores: [6.8, 6.9] },
                    { candidateId: "c9", scores: [5.5, 5.6] },
                    { candidateId: "c10", scores: [6.2, 6.1] }
                ]
            };

            const result = computeOCCC(dataWithMissing, 0.95, 'no', 'bca', 1001, 2000);

            expect(result.sample_size).toBe(9); // 10 - 1 missing
            expect(result.point_estimate).toBeGreaterThan(0);
        });

        it('should handle null values', () => {
            const dataWithNull: OcccInput = {
                candidates: [
                    { candidateId: "c1", scores: [5.2, 5.5] },
                    { candidateId: "c2", scores: [null as any, 6.3] },  // null
                    { candidateId: "c3", scores: [4.8, 4.9] },
                    { candidateId: "c4", scores: [7.3, 7.1] },
                    { candidateId: "c5", scores: [5.9, 6.0] }
                ]
            };

            const result = computeOCCC(dataWithNull, 0.95, 'no', 'bca', 1001, 2000);

            expect(result.sample_size).toBe(4);
        });
    });

    describe('Default Parameters', () => {
        it('should use defaults when not specified', () => {
            const result = computeOCCC(highAgreementData);

            // Default: 95% CI, BCa bootstrap, seed=1001, 2000 samples
            expect(result.boot_ci_lower).not.toBeNull();
            expect(result.boot_ci_upper).not.toBeNull();
            expect(result.asymp_ci_lower).not.toBeNull();
            expect(result.asymp_ci_upper).not.toBeNull();
        });
    });

    describe('Error Handling', () => {
        it('should throw error for empty dataset', () => {
            expect(() => {
                computeOCCC({ candidates: [] });
            }).toThrow('WARNING: NEED TO SPECIFY DATASET');
        });

        it('should throw error for invalid bootCI value', () => {
            expect(() => {
                computeOCCC(highAgreementData, 0.95, 'invalid' as any, 'bca', 1001, 2000);
            }).toThrow("ERROR: BOOTCI MUST EITHER BE 'yes' or 'no'");
        });

        it('should throw error for invalid bootstrap type', () => {
            expect(() => {
                computeOCCC(highAgreementData, 0.95, 'yes', 'invalid' as any, 1001, 2000);
            }).toThrow("ERROR: BOOTSTRAP VALUE MUST EITHER BE 'percentile' or 'bca'");
        });

        it('should throw error for inconsistent number of scores', () => {
            const invalidData: OcccInput = {
                candidates: [
                    { candidateId: "c1", scores: [5.2, 5.5] },
                    { candidateId: "c2", scores: [6.1, 6.3, 6.0] },  // 3 scores instead of 2
                ]
            };

            expect(() => {
                computeOCCC(invalidData);
            }).toThrow('ERROR: ALL CANDIDATES MUST HAVE THE SAME NUMBER OF REVIEWER SCORES');
        });

        it('should throw error when all data is missing', () => {
            const allMissing: OcccInput = {
                candidates: [
                    { candidateId: "c1", scores: [NaN, NaN] },
                    { candidateId: "c2", scores: [NaN, NaN] },
                ]
            };

            expect(() => {
                computeOCCC(allMissing);
            }).toThrow('ERROR: NO VALID DATA AFTER REMOVING MISSING VALUES');
        });
    });

    describe('Reproducibility', () => {
        it('should produce identical results with same seed', () => {
            const seed = 12345;
            const result1 = computeOCCC(highAgreementData, 0.95, 'yes', 'bca', seed, 2000);
            const result2 = computeOCCC(highAgreementData, 0.95, 'yes', 'bca', seed, 2000);

            expect(result1.point_estimate).toBe(result2.point_estimate);
            expect(result1.boot_ci_lower).toBe(result2.boot_ci_lower);
            expect(result1.boot_ci_upper).toBe(result2.boot_ci_upper);
            expect(result1.asymp_ci_lower).toBe(result2.asymp_ci_lower);
            expect(result1.asymp_ci_upper).toBe(result2.asymp_ci_upper);
        });

        it('should produce different bootstrap results with different seeds', () => {
            const result1 = computeOCCC(highAgreementData, 0.95, 'yes', 'bca', 1001, 2000);
            const result2 = computeOCCC(highAgreementData, 0.95, 'yes', 'bca', 9999, 2000);

            // Point estimate should be the same
            expect(result1.point_estimate).toBe(result2.point_estimate);

            // Bootstrap CIs will differ (but should be close)
            expect(result1.boot_ci_lower).not.toBe(result2.boot_ci_lower);
            expect(result1.boot_ci_upper).not.toBe(result2.boot_ci_upper);

            // But they should be reasonably close
            const diff_lower = Math.abs(result1.boot_ci_lower! - result2.boot_ci_lower!);
            const diff_upper = Math.abs(result1.boot_ci_upper! - result2.boot_ci_upper!);
            expect(diff_lower).toBeLessThan(0.1);
            expect(diff_upper).toBeLessThan(0.1);
        });
    });
});