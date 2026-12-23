/**
 * Computes overall concordance correlation coefficient (OCCC) for multiple reviewers
 * @param dt - A 2D array where each row is a sample and each column is a rater/reviewer
 *              Example: [[r1_s1, r2_s1, r3_s1], [r1_s2, r2_s2, r3_s2], ...], 
 *              where ri_sk = score from rater_i on subject_k
 * @returns The overall concordance correlation coefficient (OCCC)
 */
export function multipleReviewersOCCC(dt: number[][]): number {
    // Number of samples (rows)
    const n = dt.length;
    // Number of raters (columns)
    const j = dt[0].length;

    // Initialize values to use
    const multiplier = 1 / n;
    let denominator1 = 0;
    let numerator = 0;
    let denominator2 = 0;

    // Loop through raters to calculate within-rater variance and cross-rater covariance
    for (let u = 0; u < j; u++) {
        // Extract column u (rater u's ratings)
        const col_u = dt.map(row => row[u]);
        const mean_u = col_u.reduce((sum, val) => sum + val, 0) / n;

        // Within-rater variance
        const mean_sum_squares = multiplier * col_u.reduce((sum, val) => sum + Math.pow(val - mean_u, 2), 0);
        denominator1 += mean_sum_squares;

        // Cross-rater covariance calculations
        if (u < j - 1) {
            for (let w = u + 1; w < j; w++) {
                // Extract column w (rater w's ratings) and compute its mean
                const col_w = dt.map(row => row[w]);
                const mean_w = col_w.reduce((sum, val) => sum + val, 0) / n;

                // Covariance between rater u and rater w
                const cov_s1_s2 = multiplier * dt.reduce((sum, row) =>
                    sum + (row[u] - mean_u) * (row[w] - mean_w), 0);

                numerator += cov_s1_s2;
                denominator2 += Math.pow(mean_u - mean_w, 2);
            }
        }
    }

    // Calculate OCCC
    const occc = (2 * numerator) / (((j - 1) * denominator1) + denominator2);

    return occc;
}