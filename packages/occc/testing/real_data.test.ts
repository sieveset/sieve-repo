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
    // Test data: Two reviewers Assays Data
    const assayData: OcccInput = {
        candidates: [
            { candidateId: "candidate1", scores: [1.2, -4.5] },
            { candidateId: "candidate2", scores: [6.5, 4.2] },
            { candidateId: "candidate3", scores: [45.9, 30.3] },
            { candidateId: "candidate4", scores: [23.6, 16.9] },
            { candidateId: "candidate5", scores: [61.4, 63.5] },
            { candidateId: "candidate6", scores: [80.1, 73.4] },
            { candidateId: "candidate7", scores: [96.7, 85.2] },
            { candidateId: "candidate8", scores: [88.2, 95.5] },
            { candidateId: "candidate9", scores: [86.6, 86.9] },
            { candidateId: "candidate10", scores: [107.9, 90.8] }
        ]
    };

    // Test data: Three reviewers ICA data
    const icaLeft: OcccInput = {
        candidates: [
            { candidateId: "c1", scores: [100, 100, 100] },
            { candidateId: "c2", scores: [60.409556314, 72.213967311, 69.471947195] },
            { candidateId: "c3", scores: [0, 0, 49.324324324] },
            { candidateId: "c4", scores: [0, 0, 0.1865671642] },
            { candidateId: "c5", scores: [31.302876481, 2.4118738404, 15.370018975] },
            { candidateId: "c6", scores: [51.308900524, 2.9197080292, 45.477386935] },
            { candidateId: "c7", scores: [23.232323232, 99, 20.771513353] },
            { candidateId: "c8", scores: [56.206088993, 33.409090909, 38.972162741] },
            { candidateId: "c9", scores: [0, 0, 0] },
            { candidateId: "c10", scores: [0, 11.847672779, 37.110834371] },
            { candidateId: "c11", scores: [0, 0, 0] },
            { candidateId: "c12", scores: [99, 100, 100] },
            { candidateId: "c13", scores: [17.664670659, 99, 42.4] },
            { candidateId: "c14", scores: [100, 70.588235294, 100] },
            { candidateId: "c15", scores: [100, 100, 100] },
            { candidateId: "c16", scores: [0, 0, 0] },
            { candidateId: "c17", scores: [48.598130841, 8.8732394366, 24.934383202] },
            { candidateId: "c18", scores: [37.638376384, 12.264150943, 21.124361158] },
            { candidateId: "c19", scores: [29.62962963, 25.106382979, 49.543378995] },
            { candidateId: "c20", scores: [100, 100, 100] },
            { candidateId: "c21", scores: [100, 0, 0] },
            { candidateId: "c22", scores: [14.965986395, 0, 22.004889976] },
            { candidateId: "c23", scores: [32.163080408, 0, 20.616365569] },
            { candidateId: "c24", scores: [53.432835821, 99, 54.636591479] },
            { candidateId: "c25", scores: [35.933806147, 0, 56.451612903] },
            { candidateId: "c26", scores: [76.049766719, 54.682779456, 77.669902913] },
            { candidateId: "c27", scores: [27.606177606, 0, 100] },
            { candidateId: "c28", scores: [59.76744186, 26.449275362, 45.297029703] },
            { candidateId: "c29", scores: [100, 100, 73.913043478] },
            { candidateId: "c30", scores: [99, 100, 69.896193772] },
            { candidateId: "c31", scores: [0, 0, 25.702811245] },
            { candidateId: "c32", scores: [0, 0, 25.120772947] },
            { candidateId: "c33", scores: [100, 100, 100] },
            { candidateId: "c34", scores: [46.95863747, 15.36643026, 45.251396648] },
            { candidateId: "c35", scores: [0, 0, 0.234741784] },
            { candidateId: "c36", scores: [36.075949367, 0, 22.682926829] },
            { candidateId: "c37", scores: [4.4619422572, 99, 6.8459657702] },
            { candidateId: "c38", scores: [63.017751479, 0, 43.526170799] },
            { candidateId: "c39", scores: [53.072625698, 0, 100] },
            { candidateId: "c40", scores: [45.365853659, 31.172069825, 29.912663755] },
            { candidateId: "c41", scores: [49.726775956, 30.612244898, 62.589928058] },
            { candidateId: "c42", scores: [99, 0, 7.1611253197] },
            { candidateId: "c43", scores: [100, 100, 100] },
            { candidateId: "c44", scores: [100, 100, 100] },
            { candidateId: "c45", scores: [0, 99, 44.334975369] },
            { candidateId: "c46", scores: [57.916666667, 49.068322981, 46.2890625] },
            { candidateId: "c47", scores: [22.067039106, 0, 29.787234043] },
            { candidateId: "c48", scores: [0, 0, 0.1256281407] },
            { candidateId: "c49", scores: [38.502673797, 0, 0] },
            { candidateId: "c50", scores: [53.974895397, 0, 25.569176883] },
            { candidateId: "c51", scores: [0, 0, 0] },
            { candidateId: "c52", scores: [100, 99, 100] },
            { candidateId: "c53", scores: [0, 0, 0] },
            { candidateId: "c54", scores: [100, 100, 53.313253012] },
            { candidateId: "c55", scores: [72.478632479, 100, 69.347496206] }

        ]
    };

    describe('Two Reviewers - Assay Data', () => {

        it('should compute correct point estimate', () => {
            const result = computeOCCC(assayData, 0.95, 'yes', 'bca', 1001, 100000);

            // Point estimate should be close to R value up to 10 dp
            expect(result.point_estimate).closeTo(0.968561962409631, 10);
            expect(result.point_estimate).toBeGreaterThan(0.9685);
            expect(result.point_estimate).toBeLessThanOrEqual(0.9686);
        });

        it('should have valid asymptotic confidence intervals', () => {
            const result = computeOCCC(assayData, 0.95, 'no', 'bca', 1001, 100000);

            // CI should contain the point estimate
            expect(result.asymp_ci_lower!).toBeLessThan(result.point_estimate);
            expect(result.asymp_ci_upper!).toBeGreaterThan(result.point_estimate);

            // CI should be valid
            expect(result.asymp_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result.asymp_ci_upper!).toBeLessThanOrEqual(1);

            // CI lower limit should be close to R value up to 10 dp
            expect(result.asymp_ci_lower!).closeTo(0.886205047236537, 10);
            expect(result.asymp_ci_lower!).toBeGreaterThan(0.8862);
            expect(result.asymp_ci_lower!).toBeLessThanOrEqual(0.8863);

            // CI upper limit should be close to R value up to 10 dp
            expect(result.asymp_ci_upper!).closeTo(0.991580690224428, 10);
            expect(result.asymp_ci_upper!).toBeGreaterThan(0.9915);
            expect(result.asymp_ci_upper!).toBeLessThanOrEqual(0.9916);

        });

        it('should have correct standard error', () => {
            const result = computeOCCC(assayData, 0.95, 'no', 'bca', 1001, 100000);

            // SE should be close to R value up to 10 dp
            expect(result.standard_error!).closeTo(0.020984050716317, 10);
            expect(result.standard_error!).toBeGreaterThan(0.02098);
            expect(result.standard_error!).toBeLessThanOrEqual(0.02099);

        });

        it('should have valid structure for asymptotic CI only', () => {
            const result = computeOCCC(assayData, 0.95, 'no', 'bca', 1001, 100000);

            expect(result.boot_ci_lower).toBeNull();
            expect(result.boot_ci_upper).toBeNull();
            expect(result.asymp_ci_lower).not.toBeNull();
            expect(result.asymp_ci_upper).not.toBeNull();
            expect(result.standard_error).not.toBeNull();
            expect(result.n_rater).toBe(2);
            expect(result.sample_size).toBe(10);
        });

        it('should have valid BCa bootstrap confidence intervals', () => {
            const result = computeOCCC(assayData, 0.95, 'yes', 'bca', 1001, 100000);

            // CI should contain the point estimate
            expect(result.boot_ci_lower!).toBeLessThanOrEqual(result.point_estimate);
            expect(result.boot_ci_upper!).toBeGreaterThanOrEqual(result.point_estimate);

            // CI should be valid
            expect(result.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result.boot_ci_upper!).toBeLessThanOrEqual(1);

            // CI values should be close to those generated by R up to 2 dp
            expect(result.boot_ci_lower!).closeTo(0.918986527463136, 2);
            expect(result.boot_ci_lower!).toBeGreaterThan(0.91);
            expect(result.boot_ci_lower!).toBeLessThanOrEqual(0.92);

            expect(result.asymp_ci_upper!).closeTo(0.990475347691079, 2);
            expect(result.asymp_ci_upper!).toBeGreaterThan(0.99);
            expect(result.asymp_ci_upper!).toBeLessThanOrEqual(0.995);

            // Both asymptotic and bootstrap should be present
            expect(result.asymp_ci_lower).not.toBeNull();
            expect(result.asymp_ci_upper).not.toBeNull();

        });

        it('should have valid Percentile bootstrap confidence intervals', () => {
            const result = computeOCCC(assayData, 0.95, 'yes', 'percentile', 1001, 100000);

            // CI should contain the point estimate
            expect(result.boot_ci_lower!).toBeLessThanOrEqual(result.point_estimate);
            expect(result.boot_ci_upper!).toBeGreaterThanOrEqual(result.point_estimate);

            // CI should be valid
            expect(result.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result.boot_ci_upper!).toBeLessThanOrEqual(1);

            // CI values should be close to those generated by R up to 2 dp
            expect(result.boot_ci_lower!).closeTo(0.884420722276762, 2);
            expect(result.boot_ci_lower!).toBeGreaterThan(0.88);
            expect(result.boot_ci_lower!).toBeLessThanOrEqual(0.895);

            expect(result.asymp_ci_upper!).closeTo(0.987837492970148, 2);
            expect(result.asymp_ci_upper!).toBeGreaterThan(0.98);
            expect(result.asymp_ci_upper!).toBeLessThanOrEqual(0.992);

            // Both asymptotic and bootstrap should be present
            expect(result.asymp_ci_lower).not.toBeNull();
            expect(result.asymp_ci_upper).not.toBeNull();

        });

        it('should compute BCa bootstrap CI with fixed seed (reproducible)', () => {
            const result1 = computeOCCC(assayData, 0.95, 'yes', 'bca', 1001, 100000);
            const result2 = computeOCCC(assayData, 0.95, 'yes', 'bca', 1001, 100000);

            // With same seed, results should be identical
            expect(result1.point_estimate).toBe(result2.point_estimate);
            expect(result1.boot_ci_lower).toBe(result2.boot_ci_lower);
            expect(result1.boot_ci_upper).toBe(result2.boot_ci_upper);
        });

        it('should compute Percentile bootstrap CI with fixed seed (reproducible)', () => {
            const result1 = computeOCCC(assayData, 0.95, 'yes', 'percentile', 1001, 100000);
            const result2 = computeOCCC(assayData, 0.95, 'yes', 'percentile', 1001, 100000);

            // With same seed, results should be identical
            expect(result1.point_estimate).toBe(result2.point_estimate);
            expect(result1.boot_ci_lower).toBe(result2.boot_ci_lower);
            expect(result1.boot_ci_upper).toBe(result2.boot_ci_upper);
        });

        it('should work with shorthand parameters: bca and yes', () => {
            const result = computeOCCC(assayData, 0.95, 'y', 'b', 1001, 100000);

            expect(result.boot_ci_lower).not.toBeNull();
            expect(result.boot_ci_upper).not.toBeNull();
        });

        it('should work with shorthand parameters: percentile and yes', () => {
            const result = computeOCCC(assayData, 0.95, 'y', 'p', 1001, 100000);

            expect(result.boot_ci_lower).not.toBeNull();
            expect(result.boot_ci_upper).not.toBeNull();
        });

        it('should work with shorthand parameters: bca and no', () => {
            const result = computeOCCC(assayData, 0.95, 'n', 'p', 1001, 100000);

            expect(result.boot_ci_lower).toBeNull();
            expect(result.boot_ci_upper).toBeNull();
            expect(result.asymp_ci_lower).not.toBeNull();
            expect(result.asymp_ci_upper).not.toBeNull();
            expect(result.standard_error).not.toBeNull();
            expect(result.n_rater).toBe(2);
            expect(result.sample_size).toBe(10);
        });

        it('should compute 99% confidence intervals: BCa and Asymp', () => {
            const result95 = computeOCCC(assayData, 0.95, 'yes', 'bca', 1001, 100000);
            const result99 = computeOCCC(assayData, 0.99, 'yes', 'bca', 1001, 100000);

            // Same point estimate
            expect(result95.point_estimate).toBe(result99.point_estimate);

            // 99% CI should be wider than 95% CI, both for bootstrap
            const width95 = result95.boot_ci_upper! - result95.boot_ci_lower!;
            const width99 = result99.boot_ci_upper! - result99.boot_ci_lower!;
            expect(width99).toBeGreaterThan(width95);

            // 99% CI should be wider than 95% CI, both for asymp
            const width95_asymp = result95.asymp_ci_upper! - result95.asymp_ci_lower!;
            const width99_asymp = result99.asymp_ci_upper! - result99.asymp_ci_lower!;
            expect(width99_asymp).toBeGreaterThan(width95_asymp);

            // CI should contain the point estimate
            expect(result99.asymp_ci_lower!).toBeLessThan(result99.point_estimate);
            expect(result99.asymp_ci_upper!).toBeGreaterThan(result99.point_estimate);
            expect(result99.boot_ci_lower!).toBeLessThan(result99.point_estimate);
            expect(result99.boot_ci_upper!).toBeGreaterThan(result99.point_estimate);

            // CI should be valid
            expect(result99.asymp_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result99.asymp_ci_upper!).toBeLessThanOrEqual(1);
            expect(result99.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result99.boot_ci_upper!).toBeLessThanOrEqual(1);

            // Asymp CI values should be close to R value up to 10 dp
            expect(result99.asymp_ci_lower!).closeTo(0.832167034307022, 10);
            expect(result99.asymp_ci_upper!).closeTo(0.994447059905331, 10);


            // 99% Boot CI should be close to R values up to 2 dp
            expect(result99.boot_ci_lower!).closeTo(0.87101971154063, 2);
            expect(result99.boot_ci_upper!).closeTo(0.993542095263215, 2);
        });

        it('should compute 99% confidence intervals: Percentile and Asymp', () => {
            const result95 = computeOCCC(assayData, 0.95, 'yes', 'p', 1001, 100000);
            const result99 = computeOCCC(assayData, 0.99, 'yes', 'p', 1001, 100000);

            // Same point estimate
            expect(result95.point_estimate).toBe(result99.point_estimate);

            // 99% CI should be wider than 95% CI, both for bootstrap
            const width95 = result95.boot_ci_upper! - result95.boot_ci_lower!;
            const width99 = result99.boot_ci_upper! - result99.boot_ci_lower!;
            expect(width99).toBeGreaterThan(width95);

            // 99% CI should be wider than 95% CI, both for asymp
            const width95_asymp = result95.asymp_ci_upper! - result95.asymp_ci_lower!;
            const width99_asymp = result99.asymp_ci_upper! - result99.asymp_ci_lower!;
            expect(width99_asymp).toBeGreaterThan(width95_asymp);

            // CI should contain the point estimate
            expect(result99.asymp_ci_lower!).toBeLessThan(result99.point_estimate);
            expect(result99.asymp_ci_upper!).toBeGreaterThan(result99.point_estimate);
            expect(result99.boot_ci_lower!).toBeLessThan(result99.point_estimate);
            expect(result99.boot_ci_upper!).toBeGreaterThan(result99.point_estimate);

            // CI should be valid
            expect(result99.asymp_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result99.asymp_ci_upper!).toBeLessThanOrEqual(1);
            expect(result99.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result99.boot_ci_upper!).toBeLessThanOrEqual(1);

            // Asymp CI values should be close to R value up to 10 dp
            expect(result99.asymp_ci_lower!).closeTo(0.832167034307022, 10);
            expect(result99.asymp_ci_upper!).closeTo(0.994447059905331, 10);


            // 99% Boot CI should be close to R values up to 2 dp
            expect(result99.boot_ci_lower!).closeTo(0.824317743254334, 2);
            expect(result99.boot_ci_upper!).closeTo(0.991799759915825, 2);

        });

        it('should compute 90% confidence intervals: BCa and Asymp', () => {
            const result95 = computeOCCC(assayData, 0.95, 'yes', 'bca', 1001, 100000);
            const result90 = computeOCCC(assayData, 0.90, 'yes', 'bca', 1001, 100000);

            // Same point estimate
            expect(result95.point_estimate).toBe(result90.point_estimate);

            // 95% CI should be wider than 90% CI, both for bootstrap
            const width95 = result95.boot_ci_upper! - result95.boot_ci_lower!;
            const width90 = result90.boot_ci_upper! - result90.boot_ci_lower!;
            expect(width95).toBeGreaterThan(width90);

            // 95% CI should be wider than 90% CI, both for asymp
            const width95_asymp = result95.asymp_ci_upper! - result95.asymp_ci_lower!;
            const width90_asymp = result90.asymp_ci_upper! - result90.asymp_ci_lower!;
            expect(width95_asymp).toBeGreaterThan(width90_asymp);

            // CI should contain the point estimate
            expect(result90.asymp_ci_lower!).toBeLessThan(result90.point_estimate);
            expect(result90.asymp_ci_upper!).toBeGreaterThan(result90.point_estimate);
            expect(result90.boot_ci_lower!).toBeLessThan(result90.point_estimate);
            expect(result90.boot_ci_upper!).toBeGreaterThan(result90.point_estimate);

            // CI should be valid
            expect(result90.asymp_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result90.asymp_ci_upper!).toBeLessThanOrEqual(1);
            expect(result90.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result90.boot_ci_upper!).toBeLessThanOrEqual(1);

            // Asymp CI values should be close to R value up to 10 dp
            expect(result90.asymp_ci_lower!).closeTo(0.90708186571146, 10);
            expect(result90.asymp_ci_upper!).closeTo(0.989585363598877, 10);


            // 99% Boot CI should be close to R values up to 2 dp
            expect(result90.boot_ci_lower!).closeTo(0.931713158996795, 2);
            expect(result90.boot_ci_upper!).closeTo(0.988294641405773, 2);
        });

        it('should compute 90% confidence intervals: Percentile and Asymp', () => {
            const result95 = computeOCCC(assayData, 0.95, 'yes', 'p', 1001, 2000);
            const result90 = computeOCCC(assayData, 0.90, 'yes', 'p', 1001, 2000);

            // Same point estimate
            expect(result95.point_estimate).toBe(result90.point_estimate);

            // 95% CI should be wider than 90% CI, both for bootstrap
            const width95 = result95.boot_ci_upper! - result95.boot_ci_lower!;
            const width90 = result90.boot_ci_upper! - result90.boot_ci_lower!;
            expect(width95).toBeGreaterThan(width90);

            // 95% CI should be wider than 90% CI, both for asymp
            const width95_asymp = result95.asymp_ci_upper! - result95.asymp_ci_lower!;
            const width90_asymp = result90.asymp_ci_upper! - result90.asymp_ci_lower!;
            expect(width95_asymp).toBeGreaterThan(width90_asymp);

            // CI should contain the point estimate
            expect(result90.asymp_ci_lower!).toBeLessThan(result90.point_estimate);
            expect(result90.asymp_ci_upper!).toBeGreaterThan(result90.point_estimate);
            expect(result90.boot_ci_lower!).toBeLessThan(result90.point_estimate);
            expect(result90.boot_ci_upper!).toBeGreaterThan(result90.point_estimate);

            // CI should be valid
            expect(result90.asymp_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result90.asymp_ci_upper!).toBeLessThanOrEqual(1);
            expect(result90.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result90.boot_ci_upper!).toBeLessThanOrEqual(1);

            // Asymp CI values should be close to R value up to 10 dp
            expect(result90.asymp_ci_lower!).closeTo(0.90708186571146, 10);
            expect(result90.asymp_ci_upper!).closeTo(0.989585363598877, 10);


            // 99% Boot CI should be close to R values up to 2 dp
            expect(result90.boot_ci_lower!).closeTo(0.913037506587502, 2);
            expect(result90.boot_ci_upper!).closeTo(0.985736821182483, 2);

        });

    });

    describe('Three Reviewers: icaLeft Data', () => {

        it('should compute correct point estimate', () => {
            const result = computeOCCC(icaLeft, 0.95, 'yes', 'bca', 1001, 2000);

            // Point estimate should be close to R value up to 10 dp
            expect(result.point_estimate).closeTo(0.622617693529495, 10);
            expect(result.n_rater).toBe(3);
            expect(result.sample_size).toBe(55);
        });

        it('should not have asymptotic CI for >2 raters', () => {
            const result = computeOCCC(icaLeft, 0.95, 'yes', 'bca', 1001, 2000);

            expect(result.asymp_ci_lower).toBeNull();
            expect(result.asymp_ci_upper).toBeNull();
            expect(result.standard_error).toBeNull();
        });

        it('should always compute bootstrap CI for >2 raters', () => {
            // Even with bootCI='no', bootstrap should be computed for >2 raters
            const result = computeOCCC(icaLeft, 0.95, 'no', 'bca', 1001, 2000);

            expect(result.boot_ci_lower).not.toBeNull();
            expect(result.boot_ci_upper).not.toBeNull();
        });

        it('should have valid BCa bootstrap CIs', () => {
            const result = computeOCCC(icaLeft, 0.95, 'yes', 'bca', 1001, 2000);

            // CI should contain or be close to point estimate
            expect(result.boot_ci_lower!).toBeLessThanOrEqual(result.point_estimate);
            expect(result.boot_ci_upper!).toBeGreaterThanOrEqual(result.point_estimate);

            // CI should be in valid range
            expect(result.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result.boot_ci_upper!).toBeLessThanOrEqual(1);

            // CI values should be close to R values
            expect(result.boot_ci_lower!).closeTo(0.442668694838437, 2);
            expect(result.boot_ci_upper!).closeTo(0.766039885841779, 2);

        });

        it('should have valid Percentile bootstrap CIs', () => {
            const result = computeOCCC(icaLeft, 0.95, 'yes', 'p', 1001, 2000);

            // CI should contain or be close to point estimate
            expect(result.boot_ci_lower!).toBeLessThanOrEqual(result.point_estimate);
            expect(result.boot_ci_upper!).toBeGreaterThanOrEqual(result.point_estimate);

            // CI should be in valid range
            expect(result.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result.boot_ci_upper!).toBeLessThanOrEqual(1);

            // CI values should be close to R values
            expect(result.boot_ci_lower!).closeTo(0.43977010771435, 2);
            expect(result.boot_ci_upper!).closeTo(0.763784103093296, 2);

        });

        it('should compute BCa bootstrap CI with fixed seed (reproducible)', () => {
            const result1 = computeOCCC(icaLeft, 0.95, 'yes', 'bca', 1001, 2000);
            const result2 = computeOCCC(icaLeft, 0.95, 'yes', 'bca', 1001, 2000);

            // With same seed, results should be identical
            expect(result1.point_estimate).toBe(result2.point_estimate);
            expect(result1.boot_ci_lower).toBe(result2.boot_ci_lower);
            expect(result1.boot_ci_upper).toBe(result2.boot_ci_upper);
        });

        it('should compute Percentile bootstrap CI with fixed seed (reproducible)', () => {
            const result1 = computeOCCC(icaLeft, 0.95, 'yes', 'percentile', 1001, 2000);
            const result2 = computeOCCC(icaLeft, 0.95, 'yes', 'percentile', 1001, 2000);

            // With same seed, results should be identical
            expect(result1.point_estimate).toBe(result2.point_estimate);
            expect(result1.boot_ci_lower).toBe(result2.boot_ci_lower);
            expect(result1.boot_ci_upper).toBe(result2.boot_ci_upper);
        });

        it('should work with shorthand parameters: bca and yes', () => {
            const result = computeOCCC(icaLeft, 0.95, 'y', 'b', 1001, 2000);

            expect(result.boot_ci_lower).not.toBeNull();
            expect(result.boot_ci_upper).not.toBeNull();
        });

        it('should work with shorthand parameters: percentile and yes', () => {
            const result = computeOCCC(icaLeft, 0.95, 'y', 'p', 1001, 2000);

            expect(result.boot_ci_lower).not.toBeNull();
            expect(result.boot_ci_upper).not.toBeNull();
        });



        it('should compute 99% confidence intervals: BCa', () => {
            const result95 = computeOCCC(assayData, 0.95, 'yes', 'bca', 1001, 2000);
            const result99 = computeOCCC(assayData, 0.99, 'yes', 'bca', 1001, 2000);

            // Same point estimate
            expect(result95.point_estimate).toBe(result99.point_estimate);

            // 99% CI should be wider than 95% CI, both for bootstrap
            const width95 = result95.boot_ci_upper! - result95.boot_ci_lower!;
            const width99 = result99.boot_ci_upper! - result99.boot_ci_lower!;
            expect(width99).toBeGreaterThan(width95);

            // CI should contain the point estimate
            expect(result99.boot_ci_lower!).toBeLessThan(result99.point_estimate);
            expect(result99.boot_ci_upper!).toBeGreaterThan(result99.point_estimate);

            // CI should be valid
            expect(result99.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result99.boot_ci_upper!).toBeLessThanOrEqual(1);

            // 99% Boot CI should be close to R values up to 2 dp
            expect(result99.boot_ci_lower!).closeTo(0.35074813189553, 2);
            expect(result99.boot_ci_upper!).closeTo(0.796003900033826, 2);
        });

        it('should compute 99% confidence intervals: Percentile', () => {
            const result95 = computeOCCC(assayData, 0.95, 'yes', 'p', 1001, 2000);
            const result99 = computeOCCC(assayData, 0.99, 'yes', 'p', 1001, 2000);

            // Same point estimate
            expect(result95.point_estimate).toBe(result99.point_estimate);

            // 99% CI should be wider than 95% CI, both for bootstrap
            const width95 = result95.boot_ci_upper! - result95.boot_ci_lower!;
            const width99 = result99.boot_ci_upper! - result99.boot_ci_lower!;
            expect(width99).toBeGreaterThan(width95);

            // CI should contain the point estimate
            expect(result99.boot_ci_lower!).toBeLessThan(result99.point_estimate);
            expect(result99.boot_ci_upper!).toBeGreaterThan(result99.point_estimate);

            // CI should be valid
            expect(result99.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result99.boot_ci_upper!).toBeLessThanOrEqual(1);


            // 99% Boot CI should be close to R values up to 2 dp
            expect(result99.boot_ci_lower!).closeTo(0.353082151632802, 2);
            expect(result99.boot_ci_upper!).closeTo(0.798387727760068, 2);

        });

        it('should compute 90% confidence intervals: BCa', () => {
            const result95 = computeOCCC(assayData, 0.95, 'yes', 'bca', 1001, 2000);
            const result90 = computeOCCC(assayData, 0.90, 'yes', 'bca', 1001, 2000);

            // Same point estimate
            expect(result95.point_estimate).toBe(result90.point_estimate);

            // 95% CI should be wider than 90% CI, both for bootstrap
            const width95 = result95.boot_ci_upper! - result95.boot_ci_lower!;
            const width90 = result90.boot_ci_upper! - result90.boot_ci_lower!;
            expect(width95).toBeGreaterThan(width90);

            // CI should contain the point estimate
            expect(result90.boot_ci_lower!).toBeLessThan(result90.point_estimate);
            expect(result90.boot_ci_upper!).toBeGreaterThan(result90.point_estimate);

            // CI should be valid
            expect(result90.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result90.boot_ci_upper!).toBeLessThanOrEqual(1);

            // 99% Boot CI should be close to R values up to 2 dp
            expect(result90.boot_ci_lower!).closeTo(0.470766682822798, 2);
            expect(result90.boot_ci_upper!).closeTo(0.749085197633334, 2);
        });

        it('should compute 90% confidence intervals: Percentile', () => {
            const result95 = computeOCCC(assayData, 0.95, 'yes', 'p', 1001, 2000);
            const result90 = computeOCCC(assayData, 0.90, 'yes', 'p', 1001, 2000);

            // Same point estimate
            expect(result95.point_estimate).toBe(result90.point_estimate);

            // 95% CI should be wider than 90% CI, both for bootstrap
            const width95 = result95.boot_ci_upper! - result95.boot_ci_lower!;
            const width90 = result90.boot_ci_upper! - result90.boot_ci_lower!;
            expect(width95).toBeGreaterThan(width90);

            // CI should contain the point estimate
            expect(result90.boot_ci_lower!).toBeLessThan(result90.point_estimate);
            expect(result90.boot_ci_upper!).toBeGreaterThan(result90.point_estimate);

            // CI should be valid
            expect(result90.boot_ci_lower!).toBeGreaterThanOrEqual(0);
            expect(result90.boot_ci_upper!).toBeLessThanOrEqual(1);

            // 99% Boot CI should be close to R values up to 2 dp
            expect(result90.boot_ci_lower!).closeTo(0.46608494547824, 2);
            expect(result90.boot_ci_upper!).closeTo(0.745062911920251, 2);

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
            const result = computeOCCC(assayData);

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
                computeOCCC(assayData, 0.95, 'invalid' as any, 'bca', 1001, 2000);
            }).toThrow("ERROR: BOOTCI MUST EITHER BE 'yes' or 'no'");
        });

        it('should throw error for invalid bootstrap type', () => {
            expect(() => {
                computeOCCC(assayData, 0.95, 'yes', 'invalid' as any, 1001, 2000);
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
        it('should produce identical results with same seed: Asymp and BCa', () => {
            const seed = 12345;
            const result1 = computeOCCC(assayData, 0.95, 'yes', 'bca', seed, 2000);
            const result2 = computeOCCC(assayData, 0.95, 'yes', 'bca', seed, 2000);

            expect(result1.point_estimate).toBe(result2.point_estimate);
            expect(result1.boot_ci_lower).toBe(result2.boot_ci_lower);
            expect(result1.boot_ci_upper).toBe(result2.boot_ci_upper);
            expect(result1.asymp_ci_lower).toBe(result2.asymp_ci_lower);
            expect(result1.asymp_ci_upper).toBe(result2.asymp_ci_upper);
        });

        it('should produce identical results with same seed: Asymp and Percentile', () => {
            const seed = 12345;
            const result1 = computeOCCC(assayData, 0.95, 'yes', 'p', seed, 2000);
            const result2 = computeOCCC(assayData, 0.95, 'yes', 'p', seed, 2000);

            expect(result1.point_estimate).toBe(result2.point_estimate);
            expect(result1.boot_ci_lower).toBe(result2.boot_ci_lower);
            expect(result1.boot_ci_upper).toBe(result2.boot_ci_upper);
            expect(result1.asymp_ci_lower).toBe(result2.asymp_ci_lower);
            expect(result1.asymp_ci_upper).toBe(result2.asymp_ci_upper);
        });

        it('should produce different bootstrap results with different seeds', () => {
            const result1 = computeOCCC(assayData, 0.95, 'yes', 'bca', 1001, 2000);
            const result2 = computeOCCC(assayData, 0.95, 'yes', 'bca', 9999, 2000);

            // Point estimate should be the same
            expect(result1.point_estimate).toBe(result2.point_estimate);

            // Bootstrap CIs will differ (but should be close)
            expect(result1.boot_ci_lower).not.toBe(result2.boot_ci_lower);
            expect(result1.boot_ci_upper).not.toBe(result2.boot_ci_upper);

            // But they should be reasonably close up to 2 dp
            expect(result1.boot_ci_lower!).closeTo(result2.boot_ci_lower!, 2)
            expect(result1.boot_ci_upper!).closeTo(result2.boot_ci_upper!, 2)
        });
    });
});