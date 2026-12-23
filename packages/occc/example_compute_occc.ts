import { computeOCCC } from './compute_occc.js';


// Example 1: Two reviewers with bootstrap BCa CI
console.log("=== Example 1: Assays Data Two Reviewers with BCa Bootstrap ===");
const assay_data = {
    candidates: [
        { candidateId: "candidate1", scores: [1.2, -4.5] },  // [reviewer1_score, reviewer2_score]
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

const result1 = computeOCCC(
    assay_data,
    0.95,           // 95% confidence level
    'yes',          // compute bootstrap CI
    'bca',          // use BCa bootstrap
    1001,           // random seed
    2000            // 2000 bootstrap samples
);

console.log("Point Estimate (OCCC):", result1.point_estimate?.toFixed(4));
console.log("Bootstrap Lower CI:", result1.boot_ci_lower?.toFixed(4));
console.log("Bootstrap Upper CI:", result1.boot_ci_upper?.toFixed(4));
console.log("Asymptotic Lower CI:", result1.asymp_ci_lower?.toFixed(4));
console.log("Asymptotic Upper CI:", result1.asymp_ci_upper?.toFixed(4));
console.log("Standard Error:", result1.standard_error?.toFixed(4));
console.log("Number of Raters:", result1.n_rater);
console.log("Sample Size:", result1.sample_size);
console.log();

// Example 2: Two reviewers with percentile bootstrap CI
console.log("=== Example 2: Assays Data Two Reviewers with Percentile Bootstrap ===");
const result2 = computeOCCC(
    assay_data,
    0.95,
    'y',            // shorthand for 'yes'
    'p',            // shorthand for 'percentile'
    1001,
    2000
);

console.log("Point Estimate (OCCC):", result2.point_estimate.toFixed(4));
console.log("Bootstrap Lower CI:", result2.boot_ci_lower?.toFixed(4));
console.log("Bootstrap Upper CI:", result2.boot_ci_upper?.toFixed(4));
console.log("Asymptotic Lower CI:", result2.asymp_ci_lower?.toFixed(4));
console.log("Asymptotic Upper CI:", result2.asymp_ci_upper?.toFixed(4));
console.log("Standard Error:", result2.standard_error?.toFixed(4));
console.log("Number of Raters:", result2.n_rater);
console.log("Sample Size:", result2.sample_size);
console.log();

// Example 3: Two reviewers without bootstrap CI (asymptotic CI only)
console.log("=== Example 3: Assays Data Two Reviewers without Bootstrap CI ===");
const result3 = computeOCCC(
    assay_data,
    0.95,
    'n',            // shorthand for 'no'
    'p',            // shorthand for 'percentile'
    1001,
    2000
);

console.log("Point Estimate (OCCC):", result3.point_estimate.toFixed(4));
console.log("Bootstrap Lower CI:", result3.boot_ci_lower?.toFixed(4));
console.log("Bootstrap Upper CI:", result3.boot_ci_upper?.toFixed(4));
console.log("Asymptotic Lower CI:", result3.asymp_ci_lower?.toFixed(4));
console.log("Asymptotic Upper CI:", result3.asymp_ci_upper?.toFixed(4));
console.log("Standard Error:", result3.standard_error?.toFixed(4));
console.log("Number of Raters:", result3.n_rater);
console.log("Sample Size:", result3.sample_size);
console.log();


// Example 4: Two reviewers with BCa bootstrap CI @ 99%
console.log("=== Example 4: Assays Data Two Reviewers with BCa @ 99% ===");
const result4 = computeOCCC(
    assay_data,
    0.99,
    'y',
    'bca',
    1001,
    2000
);

console.log("Point Estimate (OCCC):", result4.point_estimate.toFixed(4));
console.log("Bootstrap Lower CI:", result4.boot_ci_lower?.toFixed(4));
console.log("Bootstrap Upper CI:", result4.boot_ci_upper?.toFixed(4));
console.log("Asymptotic Lower CI:", result4.asymp_ci_lower?.toFixed(4));
console.log("Asymptotic Upper CI:", result4.asymp_ci_upper?.toFixed(4));
console.log("Standard Error:", result4.standard_error?.toFixed(4));
console.log("Number of Raters:", result4.n_rater);
console.log("Sample Size:", result4.sample_size);
console.log();

// Example 5: Two reviewers with Percentile bootstrap CI @ 99%
console.log("=== Example 5: Assays Data Two Reviewers with Percentile @ 99% ===");
const result5 = computeOCCC(
    assay_data,
    0.99,
    'y',
    'p',
    1001,
    2000
);

console.log("Point Estimate (OCCC):", result5.point_estimate.toFixed(4));
console.log("Bootstrap Lower CI:", result5.boot_ci_lower?.toFixed(4));
console.log("Bootstrap Upper CI:", result5.boot_ci_upper?.toFixed(4));
console.log("Asymptotic Lower CI:", result5.asymp_ci_lower?.toFixed(4));
console.log("Asymptotic Upper CI:", result5.asymp_ci_upper?.toFixed(4));
console.log("Standard Error:", result5.standard_error?.toFixed(4));
console.log("Number of Raters:", result5.n_rater);
console.log("Sample Size:", result5.sample_size);
console.log();


// Example 6: Two reviewers with BCa bootstrap CI @ 90%
console.log("=== Example 4: Assays Data Two Reviewers with BCa @ 90% ===");
const result6 = computeOCCC(
    assay_data,
    0.9,
    'y',
    'bca',
    1001,
    2000
);

console.log("Point Estimate (OCCC):", result6.point_estimate.toFixed(4));
console.log("Bootstrap Lower CI:", result6.boot_ci_lower?.toFixed(4));
console.log("Bootstrap Upper CI:", result6.boot_ci_upper?.toFixed(4));
console.log("Asymptotic Lower CI:", result6.asymp_ci_lower?.toFixed(4));
console.log("Asymptotic Upper CI:", result6.asymp_ci_upper?.toFixed(4));
console.log("Standard Error:", result6.standard_error?.toFixed(4));
console.log("Number of Raters:", result6.n_rater);
console.log("Sample Size:", result6.sample_size);
console.log();

// Example 7: Two reviewers with Percentile bootstrap CI @ 90%
console.log("=== Example 5: Assays Data Two Reviewers with Percentile @ 99% ===");
const result7 = computeOCCC(
    assay_data,
    0.9,
    'y',
    'p',
    1001,
    2000
);

console.log("Point Estimate (OCCC):", result7.point_estimate.toFixed(4));
console.log("Bootstrap Lower CI:", result7.boot_ci_lower?.toFixed(4));
console.log("Bootstrap Upper CI:", result7.boot_ci_upper?.toFixed(4));
console.log("Asymptotic Lower CI:", result7.asymp_ci_lower?.toFixed(4));
console.log("Asymptotic Upper CI:", result7.asymp_ci_upper?.toFixed(4));
console.log("Standard Error:", result7.standard_error?.toFixed(4));
console.log("Number of Raters:", result7.n_rater);
console.log("Sample Size:", result7.sample_size);
console.log();



// Example 8: Three reviewers (bootstrap required, no asymptotic CI available)
console.log("=== Example 8: Three Reviewers with BCa Bootstrap ===");
const ica_data = {
    candidates: [
        { candidateId: "candidate1", scores: [5.2, 5.5, 5.3] },  // [r1, r2, r3]
        { candidateId: "candidate2", scores: [6.1, 6.3, 6.0] },
        { candidateId: "candidate3", scores: [4.8, 4.9, 5.0] },
        { candidateId: "candidate4", scores: [7.3, 7.1, 7.2] },
        { candidateId: "candidate5", scores: [5.9, 6.0, 5.8] },
        { candidateId: "candidate6", scores: [6.5, 6.4, 6.6] },
        { candidateId: "candidate7", scores: [5.1, 5.3, 5.2] },
        { candidateId: "candidate8", scores: [6.8, 6.9, 6.7] },
        { candidateId: "candidate9", scores: [5.5, 5.6, 5.4] },
        { candidateId: "candidate10", scores: [6.2, 6.1, 6.3] }
    ]
};

const result8 = computeOCCC(
    ica_data,
    0.95,
    'yes',
    'bca',
    1001,
    2000
);

console.log("Point Estimate (OCCC):", result8.point_estimate);
console.log("Bootstrap Lower CI:", result8.boot_ci_lower);
console.log("Bootstrap Upper CI:", result8.boot_ci_upper);
console.log("Asymptotic Lower CI:", result8.asymp_ci_lower);  // null (not available for >2 raters)
console.log("Asymptotic Upper CI:", result8.asymp_ci_upper);  // null
console.log("Standard Error:", result8.standard_error);       // null
console.log("Number of Raters:", result8.n_rater);
console.log("Sample Size:", result8.sample_size);
console.log();


// Example 9: Three reviewers (bootstrap required, no asymptotic CI available)
console.log("=== Example 8: Three Reviewers with no Bootstrap ===");
// Expected to compute the bootstrap CI regardless of if no is specified or not
const result9 = computeOCCC(
    ica_data,
    0.95,
    'no',
    'bca',
    1001,
    2000
);

console.log("Point Estimate (OCCC):", result9.point_estimate);
console.log("Bootstrap Lower CI:", result9.boot_ci_lower);
console.log("Bootstrap Upper CI:", result9.boot_ci_upper);
console.log("Asymptotic Lower CI:", result9.asymp_ci_lower);  // null
console.log("Asymptotic Upper CI:", result9.asymp_ci_upper);  // null
console.log("Standard Error:", result9.standard_error);       // null
console.log("Number of Raters:", result9.n_rater);
console.log("Sample Size:", result9.sample_size);
console.log();

// Example 10: Three reviewers (bootstrap required, no asymptotic CI available)
console.log("=== Example 10: Three Reviewers with no Bootstrap ===");
// Expected to compute the bootstrap CI regardless of if no is specified or not
const result10 = computeOCCC(
    ica_data,
    0.95,
    'no',
    'p',
    1001,
    2000
);

console.log("Point Estimate (OCCC):", result10.point_estimate);
console.log("Bootstrap Lower CI:", result10.boot_ci_lower);
console.log("Bootstrap Upper CI:", result10.boot_ci_upper);
console.log("Asymptotic Lower CI:", result10.asymp_ci_lower);
console.log("Asymptotic Upper CI:", result10.asymp_ci_upper);
console.log("Standard Error:", result10.standard_error);
console.log("Number of Raters:", result10.n_rater);
console.log("Sample Size:", result10.sample_size);
console.log();


// // Example 5: Data with missing values
// console.log("=== Example 5: Data with Missing Values ===");
// const dataWithMissing = {
//     candidates: [
//         { candidateId: "candidate1", scores: [5.2, 5.5] },
//         { candidateId: "candidate2", scores: [6.1, 6.3] },
//         { candidateId: "candidate3", scores: [NaN, 4.9] },  // Missing value for reviewer 1
//         { candidateId: "candidate4", scores: [7.3, 7.1] },
//         { candidateId: "candidate5", scores: [5.9, 6.0] },
//         { candidateId: "candidate6", scores: [6.5, 6.4] },
//         { candidateId: "candidate7", scores: [5.1, 5.3] },
//         { candidateId: "candidate8", scores: [6.8, 6.9] },
//         { candidateId: "candidate9", scores: [5.5, 5.6] },
//         { candidateId: "candidate10", scores: [6.2, 6.1] }
//     ]
// };

// const result5 = computeOCCC(
//     dataWithMissing,
//     0.95,
//     'yes',
//     'bca',
//     1001,
//     2000
// );

// console.log("Point Estimate (OCCC):", result5.point_estimate);
// console.log("Sample Size (after removing missing):", result5.sample_size); // Should be 9
// console.log();

// // Example 6: Using default parameters
// console.log("=== Example 6: Using Default Parameters ===");
// const result6 = computeOCCC(data2Reviewers);  // All defaults: 95% CI, BCa bootstrap, seed=1001, 2000 samples

// console.log("Point Estimate (OCCC):", result6.point_estimate);
// console.log("Bootstrap Lower CI:", result6.boot_ci_lower);
// console.log("Bootstrap Upper CI:", result6.boot_ci_upper);
// console.log();

// // Example 7: 99% confidence interval
// console.log("=== Example 7: 99% Confidence Interval ===");
// const result7 = computeOCCC(
//     data2Reviewers,
//     0.99,           // 99% confidence level
//     'yes',
//     'bca',
//     1001,
//     2000
// );

// console.log("Point Estimate (OCCC):", result7.point_estimate);
// console.log("Bootstrap Lower CI (99%):", result7.boot_ci_lower);
// console.log("Bootstrap Upper CI (99%):", result7.boot_ci_upper);
// console.log("Asymptotic Lower CI (99%):", result7.asymp_ci_lower);
// console.log("Asymptotic Upper CI (99%):", result7.asymp_ci_upper);