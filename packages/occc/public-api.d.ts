// Hand-written declaration of the @sieve/occc public API.
// api-conformance.ts proves at compile time that index.ts matches this file exactly.
export interface BootstrapConfidenceInterval {
    bootstrap_lower_limit: number;
    bootstrap_upper_limit: number;
}
export interface CandidateScores {
    candidateId: string;
    scores: number[];
}
export interface OcccInput {
    candidates: CandidateScores[];
}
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
export declare function computeOCCC(
    dataset: OcccInput,
    conf_level?: number,
    bootCI?: BootCIOption,
    bootstrap?: BootstrapType,
    boot_seed?: number,
    boot_sample?: number
): OcccResult;
export declare function multipleReviewersOCCC(dt: number[][]): number;
export declare function twoReviewersOOCCC(
    dt: number[][],
    type?: string,
    alpha?: number
): TwoReviewersResult | number;
export declare function percentileBootstrap(
    dt: number[][],
    bs: number,
    alpha?: number,
    boot_seed1?: number
): BootstrapConfidenceInterval;
export declare function bcaBootstrap(
    dt: number[][],
    bs: number,
    alpha?: number,
    boot_seed1?: number
): BootstrapConfidenceInterval;
