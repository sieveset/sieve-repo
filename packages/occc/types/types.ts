/**
 * Common type definitions for OCCC computation
 */

// Bootstrap confidence interval result
export interface BootstrapConfidenceInterval {
    bootstrap_lower_limit: number;
    bootstrap_upper_limit: number;
}

export interface CandidateScores {
    candidateId: string;
    scores: number[];  // scores[i] is the score from reviewer i
}

export interface OcccInput {
    candidates: CandidateScores[];
}

// Result from two reviewers occc computation, comes with the 
// asymptotic confidence intervals
export interface TwoReviewersResult {
    occc: number;
    standard_error: number;
    lower_limit: number;
    upper_limit: number;
}

export interface OcccResult {
    point_estimate: number;
    boot_ci_lower: number | null;
    boot_ci_upper: number | null;
    asymp_ci_lower: number | null;
    asymp_ci_upper: number | null;
    standard_error: number | null;
    n_rater: number;
    sample_size: number;
}

export type BootstrapType = 'percentile' | 'p' | 'bca' | 'b';
export type BootCIOption = 'yes' | 'y' | 'no' | 'n';