import { twoReviewersOOCCC } from '../occc/two_reviewers_occc.js';
import { multipleReviewersOCCC } from '../occc/multiple_reviewers_occc.js';
import jstat from 'jstat';
import type { BootstrapConfidenceInterval } from '../types/types.js';

/**
 * Computes BCa (Bias-Corrected and Accelerated) bootstrap confidence intervals for OCCC
 * @param dt - A 2D array where each row is a sample and each column is a rater/reviewer
 * @param bs - Number of bootstrap samples to generate
 * @param alpha - Significance level for confidence intervals (default: 0.05)
 * @param boot_seed1 - Seed for random number generator for reproducibility (default: 123)
 * @returns Object with bootstrap_lower_limit and bootstrap_upper_limit
 */
export function bcaBootstrap(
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

    // Step 1: Bootstrap Resampling and CCC Calculation
    const ccc_bootstrap: number[] = [];

    for (let i = 0; i < bs; i++) {
        // Bootstrap resampling: sample 'n' rows with replacement from 'temp'
        const boot_indices: number[] = [];
        for (let k = 0; k < n; k++) {
            boot_indices.push(Math.floor(seededRandom() * n));
        }

        const boot = boot_indices.map(idx => dt[idx]);

        // Calculate CCC for bootstrap sample
        let ccc_boot: number;
        if (j === 2) {
            ccc_boot = twoReviewersOOCCC(boot, "boot") as number;
        } else if (j > 2) {
            ccc_boot = multipleReviewersOCCC(boot);
        } else {
            throw new Error('Number of raters must be at least 2');
        }

        // Store CCC result from this bootstrap sample
        ccc_bootstrap.push(ccc_boot);
    }

    // Step 2: Jackknife Estimation
    const ccc_jackknife: number[] = [];

    for (let m = 0; m < n; m++) {
        // Leave-one-out jackknife sample (exclude row m)
        const jack = dt.filter((_, idx) => idx !== m);

        // Calculate CCC for jackknife sample
        let ccc_jack: number;
        if (j === 2) {
            ccc_jack = twoReviewersOOCCC(jack, "boot") as number;
        } else if (j > 2) {
            ccc_jack = multipleReviewersOCCC(jack);
        } else {
            throw new Error('Number of raters must be at least 2');
        }

        ccc_jackknife.push(ccc_jack);
    }

    // Step 3: Bias and Acceleration Calculation
    const mean_ccc = ccc_jackknife.reduce((sum, val) => sum + val, 0) / n;

    const diff_sq = ccc_jackknife.map(val => Math.pow(mean_ccc - val, 2));
    const diff_cubed = ccc_jackknife.map(val => Math.pow(mean_ccc - val, 3));

    const num_jack = diff_cubed.reduce((sum, val) => sum + val, 0);
    const den_jack = diff_sq.reduce((sum, val) => sum + val, 0);

    const a_hat = num_jack / (6 * Math.pow(den_jack, 3 / 2));

    // Step 4: Bias-Corrected Quantile Calculation
    ccc_bootstrap.sort((a, b) => a - b);

    let ccc: number;
    if (j === 2) {
        ccc = twoReviewersOOCCC(dt, "boot") as number;
    } else if (j > 2) {
        ccc = multipleReviewersOCCC(dt);
    } else {
        throw new Error('Number of raters must be at least 2');
    }

    // Count how many bootstrap CCCs are less than the original CCC
    const ind_boot = ccc_bootstrap.map(val => val < ccc);
    const sum_boot = ind_boot.filter(val => val).length;

    // Bias correction factor (z0-hat)
    const zhat_0 = jstat.normal.inv(sum_boot / bs, 0, 1) as number;

    // Critical values from standard normal distribution
    const z_alpha = jstat.normal.inv(alpha / 2, 0, 1) as number;
    const z_1m_alpha = jstat.normal.inv(1 - alpha / 2, 0, 1) as number;

    // Adjusted alpha levels (BCa correction)
    const alpha1 = jstat.normal.cdf(
        zhat_0 + ((zhat_0 + z_alpha) / (1 - (a_hat * (zhat_0 + z_alpha)))),
        0,
        1
    ) as number;
    const alpha2 = jstat.normal.cdf(
        zhat_0 + ((zhat_0 + z_1m_alpha) / (1 - (a_hat * (zhat_0 + z_1m_alpha)))),
        0,
        1
    ) as number;

    // Step 5: Percentile Calculations for Confidence Interval
    const lower = alpha1 * bs;
    const lower_int = Math.floor(lower);
    const lower_frac = lower - lower_int;
    const lower_p1 = lower_int + 1;

    const upper = alpha2 * bs;
    const upper_int = Math.floor(upper);
    const upper_frac = upper - upper_int;
    const upper_p1 = upper_int + 1;

    // Linear interpolation for confidence limits (adjust for 0-based indexing)
    const bootstrap_lower_limit = (1 - lower_frac) * ccc_bootstrap[lower_int - 1] + lower_frac * ccc_bootstrap[lower_p1 - 1];
    const bootstrap_upper_limit = (1 - upper_frac) * ccc_bootstrap[upper_int - 1] + upper_frac * ccc_bootstrap[upper_p1 - 1];

    // Return the BCa Bootstrap Confidence Interval
    return {
        bootstrap_lower_limit,
        bootstrap_upper_limit
    };
}