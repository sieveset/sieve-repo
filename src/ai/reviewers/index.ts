/**
 * AI Reviewers - Main Export
 * 
 * Quick Start:
 * ```typescript
 * import { reviewCandidates } from '@/ai/reviewers';
 * 
 * const result = await reviewCandidates(job, candidates);
 * console.log('Top 3:', result.getTopCandidates(3));
 * ```
 */

// Main orchestrator
export { AIReviewerOrchestrator, getOrchestrator, reviewCandidates } from './orchestrator';

// Individual reviewers (if you need direct access)
export { GeminiReviewer } from './gemini-reviewer';
export { OpenAIReviewer } from './openai-reviewer';
export { ClaudeReviewer } from './claude-reviewer';
export { MistralReviewer } from './mistral-reviewer';
export { CohereReviewer } from './cohere-reviewer';
export { DeepSeekReviewer } from './deepseek-reviewer';

// Configuration
export { AI_REVIEWERS, getEnabledReviewers, getReviewerCount, validateReviewerCount } from './config';
export type { ReviewerConfig } from './config';

// Types
export type {
  CandidateProfile,
  JobRequirements,
  ScoringCriteria,
  ReviewScore,
  BatchReviewResult,
  AIReviewerInterface,
} from './types';

// Base class (for extending)
export { BaseAIReviewer } from './base-reviewer';

