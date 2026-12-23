import { twoReviewersOOCCC } from '../occc/two_reviewers_occc.js';
import { multipleReviewersOCCC } from '../occc/multiple_reviewers_occc.js';
import type { BootstrapConfidenceInterval } from '../types/types.js';


/**
 * Computes percentile bootstrap confidence intervals for OCCC
 * @param dt - A 2D array where each row is a sample and each column is a rater/reviewer
 * @param bs - Number of bootstrap samples to generate
 * @param alpha - Significance level for confidence intervals (default: 0.05)
 * @param boot_seed1 - Seed for random number generator for reproducibility (default: 123)
 * @returns Object with bootstrap_lower_limit and bootstrap_upper_limit
 */
export function percentileBootstrap(
    dt: number[][],
    bs: number,
    alpha: number = 0.05,
    boot_seed1: number = 123
): BootstrapConfidenceInterval {
    // Set seed for reproducibility using a simple seeded random number generator
    let seed = boot_seed1;
    const seededRandom = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
    };

    const n = dt.length;
    const j = dt[0].length; // Number of raters

    const ccc_bootstrap: number[] = []; // To store bootstrap CCC values

    for (let i = 0; i < bs; i++) {
        // Bootstrap resampling: sample 'n' rows with replacement from 'dt'
        const boot_indices: number[] = [];
        for (let k = 0; k < n; k++) {
            boot_indices.push(Math.floor(seededRandom() * n));
        }

        const boot = boot_indices.map(idx => dt[idx]);

        // Calculate CCC for bootstrap sample
        let ccc_boot: number;
        if (j === 2) {
            // Use two reviewers function (returns just the number when type !== "full")
            ccc_boot = twoReviewersOOCCC(boot, "boot") as number;
        } else if (j > 2) {
            // Use multiple reviewers function
            ccc_boot = multipleReviewersOCCC(boot);
        } else {
            throw new Error('Number of raters must be at least 2');
        }

        // Store CCC result from this bootstrap sample
        ccc_bootstrap.push(ccc_boot);
    }

    // Sort bootstrap CCC values (more efficient to sort outside the loop)
    ccc_bootstrap.sort((a, b) => a - b);

    // Calculate the lower and upper percentile for confidence interval
    const lower = alpha / 2 * bs;
    const lower_int = Math.floor(lower);
    const lower_frac = lower - lower_int;
    const lower_p1 = lower_int + 1;

    const upper = (1 - alpha / 2) * bs;
    const upper_int = Math.floor(upper);
    const upper_frac = upper - upper_int;
    const upper_p1 = upper_int + 1;

    // Calculate Bootstrap Confidence Limits using linear interpolation
    // Note: R uses 1-based indexing, so we need to adjust for 0-based indexing
    const bootstrap_lower_limit = (1 - lower_frac) * ccc_bootstrap[lower_int - 1] + lower_frac * ccc_bootstrap[lower_p1 - 1];
    const bootstrap_upper_limit = (1 - upper_frac) * ccc_bootstrap[upper_int - 1] + upper_frac * ccc_bootstrap[upper_p1 - 1];

    // Return the confidence interval
    return {
        bootstrap_lower_limit,
        bootstrap_upper_limit
    };
}