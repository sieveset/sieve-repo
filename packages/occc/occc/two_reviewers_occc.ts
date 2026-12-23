import jstat from 'jstat';
import type { TwoReviewersResult } from '../types/types.js';
/**
 * Computes concordance correlation coefficient (OCCC) and related statistics for two reviewers
 * @param dt - A 2D array where each row contains two measurements [r1_s1, r2_s2]
 * @param type - Either "full" for full statistics or other value for bootstrap CCC only
 * @param alpha - Significance level for confidence intervals (default: 0.05)
 * @returns Object with occc, standard_error, lower_limit, upper_limit if type="full", otherwise just the occc value
 */

export function twoReviewersOOCCC(
    dt: number[][],
    type: string = "full",
    alpha: number = 0.05
): TwoReviewersResult | number {
    const n = dt.length;

    // Extract columns
    const col1 = dt.map(row => row[0]);
    const col2 = dt.map(row => row[1]);

    // Calculate means
    const mean1 = col1.reduce((sum, val) => sum + val, 0) / n;
    const mean2 = col2.reduce((sum, val) => sum + val, 0) / n;

    // Calculate sum of squares
    const sum_square1 = col1.reduce((sum, val) => sum + Math.pow(val - mean1, 2), 0) / n;
    const sum_square2 = col2.reduce((sum, val) => sum + Math.pow(val - mean2, 2), 0) / n;

    // Calculate covariance term
    const covariance_s1_s2 = dt.reduce((sum, row) => sum + (row[0] - mean1) * (row[1] - mean2), 0) / n;

    // Concordance Correlation Coefficient
    const occc = (2 * covariance_s1_s2) / (sum_square1 + sum_square2 + Math.pow(mean1 - mean2, 2));

    if (type === "full") {
        const vhat = Math.sqrt(sum_square1) / Math.sqrt(sum_square2);
        const uhat = (mean1 - mean2) / Math.sqrt(Math.sqrt(sum_square1) * Math.sqrt(sum_square2));
        const cb = 1 / ((vhat + (1 / vhat) + Math.pow(uhat, 2)) / 2);
        const pearson = occc / cb;

        // Standard Error
        const standard_error = Math.sqrt(
            (1 / (n - 2)) *
            (
                ((1 - Math.pow(pearson, 2)) * Math.pow(occc, 2) * (1 - Math.pow(occc, 2)) / Math.pow(pearson, 2)) +
                (2 * Math.pow(occc, 3) * (1 - occc) * Math.pow(uhat, 2) / pearson) -
                (Math.pow(occc, 4) * Math.pow(uhat, 4) / (2 * Math.pow(pearson, 2)))
            )
        );

        // Fisher's Z transformation
        const zhat = 0.5 * Math.log((1 + occc) / (1 - occc));

        const var_zhat = (1 / (n - 2)) *
            (
                (((1 - Math.pow(pearson, 2)) * Math.pow(occc, 2)) /
                    ((1 - Math.pow(occc, 2)) * Math.pow(pearson, 2))) +
                ((2 * Math.pow(occc, 3) * (1 - occc) * Math.pow(uhat, 2)) /
                    (pearson * Math.pow(1 - Math.pow(occc, 2), 2))) -
                ((Math.pow(occc, 4) * Math.pow(uhat, 4)) /
                    (2 * Math.pow(pearson, 2) * Math.pow(1 - Math.pow(occc, 2), 2)))
            );

        // qnorm(1 - alpha/2) is the (1 - alpha/2) quantile of standard normal distribution
        // In jstat, this is jstat.normal.inv(1 - alpha/2, 0, 1)
        const zCritical = jstat.normal.inv(1 - alpha / 2, 0, 1);

        const lower_limit = Math.tanh(zhat - zCritical * Math.sqrt(var_zhat));
        const upper_limit = Math.tanh(zhat + zCritical * Math.sqrt(var_zhat));

        return { occc, standard_error, lower_limit, upper_limit };
    }

    return occc;

}