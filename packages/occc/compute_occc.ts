import { twoReviewersOOCCC } from './occc/two_reviewers_occc.js';
import { multipleReviewersOCCC } from './occc/multiple_reviewers_occc.js';
import { percentileBootstrap } from './bootstrap/percentile_bootstrap.js';
import { bcaBootstrap } from './bootstrap/bca_bootstrap.js';
import type {
    BootstrapConfidenceInterval,
    OcccInput,
    OcccResult,
    BootstrapType,
    BootCIOption
} from './types/types.js';

/**
 * Computes Overall Concordance Correlation Coefficient (OCCC) with confidence intervals
 * @param dataset - Input data (OcccInput) with candidate scores from multiple reviewers
 *                  Each candidate has scores array where scores[i] is from reviewer i
 * @param conf_level - Confidence level (default: 0.95 for 95% CI)
 * @param bootCI - Whether to compute bootstrap CI: 'yes'/'y' or 'no'/'n' (default: 'y'). 
 *                 Bootstrap CI is ALWAYS computed when n_raters > 2 (regardless of what 
 *                 BootCI is set to) since asymptotic CI is not available for this case.
 * @param bootstrap - Bootstrap type: 'percentile'/'p' or 'bca'/'b' (default: 'b')
 * @param boot_seed - Random seed for bootstrap (default: 1001)
 * @param boot_sample - Number of bootstrap samples (default: 2000)
 * @returns Object containing OCCC estimate and confidence intervals
 */
export function computeOCCC(
    dataset: OcccInput,
    conf_level: number = 0.95,
    bootCI: BootCIOption = 'y',
    bootstrap: BootstrapType = 'b',
    boot_seed: number = 1001,
    boot_sample: number = 2000
): OcccResult {
    // Validate input
    if (!dataset || !dataset.candidates || dataset.candidates.length === 0) {
        throw new Error('WARNING: NEED TO SPECIFY DATASET');
    }

    // Transform input data to 2D array format
    // Each row is a candidate/sample, each column is a reviewer
    const rater_data = transformToMatrix(dataset);

    // Remove rows with missing values (NaN, null, undefined)
    const cleaned_data = removeRowsWithMissingValues(rater_data);

    if (cleaned_data.length === 0) {
        throw new Error('ERROR: NO VALID DATA AFTER REMOVING MISSING VALUES');
    }

    // Number of raters (columns) and samples (rows)
    const n_raters = cleaned_data[0].length;
    const n = cleaned_data.length;

    if (n_raters < 2) {
        throw new Error('ERROR: DATA MUST HAVE AT LEAST TWO COLUMNS');
    }

    const alpha = 1 - conf_level;
    const bootCILower = bootCI.toLowerCase();
    const bootstrapLower = bootstrap.toLowerCase();

    // Two reviewers case
    if (n_raters === 2) {
        const ccc_result = twoReviewersOOCCC(cleaned_data, 'full', alpha);

        if (typeof ccc_result === 'number') {
            throw new Error('ERROR: Expected full result object for two reviewers');
        }

        // No bootstrap CI requested
        if (bootCILower === 'n' || bootCILower === 'no') {
            return {
                point_estimate: ccc_result.occc,
                boot_ci_lower: null,
                boot_ci_upper: null,
                asymp_ci_lower: ccc_result.lower_limit,
                asymp_ci_upper: ccc_result.upper_limit,
                standard_error: ccc_result.standard_error,
                n_rater: n_raters,
                sample_size: n
            };
        }
        // Bootstrap CI requested
        else if (bootCILower === 'y' || bootCILower === 'yes') {
            let bootstrap_result: BootstrapConfidenceInterval;

            if (bootstrapLower === 'p' || bootstrapLower === 'percentile') {
                // Percentile Bootstrap
                bootstrap_result = percentileBootstrap(
                    cleaned_data,
                    boot_sample,
                    alpha,
                    boot_seed
                );
            } else if (bootstrapLower === 'b' || bootstrapLower === 'bca') {
                // BCa Bootstrap
                bootstrap_result = bcaBootstrap(
                    cleaned_data,
                    boot_sample,
                    alpha,
                    boot_seed
                );
            } else {
                throw new Error("ERROR: BOOTSTRAP VALUE MUST EITHER BE 'percentile' or 'bca'");
            }

            return {
                point_estimate: ccc_result.occc,
                boot_ci_lower: bootstrap_result.bootstrap_lower_limit,
                boot_ci_upper: bootstrap_result.bootstrap_upper_limit,
                asymp_ci_lower: ccc_result.lower_limit,
                asymp_ci_upper: ccc_result.upper_limit,
                standard_error: ccc_result.standard_error,
                n_rater: n_raters,
                sample_size: n
            };
        } else {
            throw new Error("ERROR: BOOTCI MUST EITHER BE 'yes' or 'no'");
        }
    }
    // Multiple reviewers case 
    else {
        const ccc_result = multipleReviewersOCCC(cleaned_data);

        let bootstrap_result: BootstrapConfidenceInterval;

        if (bootstrapLower === 'p' || bootstrapLower === 'percentile') {
            // Percentile Bootstrap
            bootstrap_result = percentileBootstrap(
                cleaned_data,
                boot_sample,
                alpha,
                boot_seed
            );
        } else if (bootstrapLower === 'b' || bootstrapLower === 'bca') {
            // BCa Bootstrap
            bootstrap_result = bcaBootstrap(
                cleaned_data,
                boot_sample,
                alpha,
                boot_seed
            );
        } else {
            throw new Error("ERROR: BOOTSTRAP VALUE MUST EITHER BE 'percentile' or 'bca'");
        }

        return {
            point_estimate: ccc_result,
            boot_ci_lower: bootstrap_result.bootstrap_lower_limit,
            boot_ci_upper: bootstrap_result.bootstrap_upper_limit,
            asymp_ci_lower: null,
            asymp_ci_upper: null,
            standard_error: null,
            n_rater: n_raters,
            sample_size: n
        };
    }
}

/**
 * Transform OcccInput format to 2D array matrix
 * Input: candidates with scores array where scores[i] is from reviewer i
 * Output: matrix where rows = candidates, columns = reviewers
 * Example: 
 *   Input: [{candidateId: "c1", scores: [r1_score, r2_score]}, ...]
 *   Output: [[r1_c1, r2_c1], [r1_c2, r2_c2], ...]
 */
function transformToMatrix(input: OcccInput): number[][] {
    const candidates = input.candidates;

    // Validate all candidates have the same number of scores (reviewers)
    const firstLength = candidates[0].scores.length;
    for (const candidate of candidates) {
        if (candidate.scores.length !== firstLength) {
            throw new Error('ERROR: ALL CANDIDATES MUST HAVE THE SAME NUMBER OF REVIEWER SCORES');
        }
    }

    // Each candidate.scores already represents [reviewer1_score, reviewer2_score, ...]
    // So we just need to extract the scores array from each candidate
    const matrix: number[][] = candidates.map(candidate => [...candidate.scores]);

    return matrix;
}

/**
 * Remove rows that contain any missing values (NaN, null, undefined)
 */
function removeRowsWithMissingValues(matrix: number[][]): number[][] {
    return matrix.filter(row =>
        row.every(val =>
            val !== null &&
            val !== undefined &&
            !isNaN(val)
        )
    );
}