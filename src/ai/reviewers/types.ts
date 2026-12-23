/**
 * Types for AI Reviewer System
 */

export interface CandidateProfile {
  id: string;
  name?: string; // May be anonymized
  resumeText: string;
  coverLetter?: string;
  assessmentScore?: number; // Pre-screening test score
  experience: {
    totalYears: number;
    relevantYears?: number;
    positions?: Array<{
      title: string;
      company: string;
      duration: string;
      description?: string;
    }>;
  };
  education: Array<{
    degree: string;
    institution: string;
    year?: string;
    field?: string;
  }>;
  skills: string[];
  portfolio?: string[];
  linkedIn?: string;
  github?: string;
}

export interface JobRequirements {
  id: string;
  title: string;
  description: string;
  requiredSkills: string[];
  preferredSkills?: string[];
  experienceLevel: 'entry' | 'mid' | 'senior' | 'lead';
  minYearsExperience?: number;
  education?: string[];
  responsibilities: string[];
  companyInfo?: {
    name?: string;
    industry?: string;
    size?: string;
    culture?: string;
  };
}

export interface ScoringCriteria {
  weights: {
    technicalSkills: number;    // 0-1 (e.g., 0.35 = 35%)
    experience: number;          // 0-1
    education: number;           // 0-1
    cultureFit: number;          // 0-1
    communication: number;       // 0-1
  };
  mustHaveSkills?: string[];
  dealBreakers?: string[];
}

export interface ReviewScore {
  candidateId: string;
  reviewerId: string;
  reviewerName: string;
  
  // Overall score (0-100)
  overallScore: number;
  
  // Breakdown scores (0-100 each)
  scores: {
    technicalSkills: number;
    experience: number;
    education: number;
    cultureFit: number;
    communication: number;
  };
  
  // Detailed analysis
  strengths: string[];
  weaknesses: string[];
  redFlags?: string[];
  
  // AI reasoning
  reasoning: string;
  
  // Confidence level (0-1)
  confidence: number;
  
  // Metadata
  timestamp: Date;
  processingTimeMs: number;
}

export interface BatchReviewResult {
  jobId: string;
  reviewerId: string;
  reviewerName: string;
  candidateScores: ReviewScore[];
  totalProcessingTimeMs: number;
  success: boolean;
  error?: string;
}

export interface AIReviewerInterface {
  id: string;
  name: string;
  model: string;
  
  /**
   * Score a single candidate
   */
  scoreCandidate(
    job: JobRequirements,
    candidate: CandidateProfile,
    criteria: ScoringCriteria
  ): Promise<ReviewScore>;
  
  /**
   * Score multiple candidates (batch processing)
   */
  scoreCandidates(
    job: JobRequirements,
    candidates: CandidateProfile[],
    criteria: ScoringCriteria
  ): Promise<BatchReviewResult>;
  
  /**
   * Health check
   */
  isAvailable(): Promise<boolean>;
}

