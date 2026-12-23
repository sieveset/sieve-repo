/**
 * AI Reviewer Orchestrator
 * Manages all AI reviewers and coordinates scoring
 */

import { GeminiReviewer } from './gemini-reviewer';
import { OpenAIReviewer } from './openai-reviewer';
// import { ClaudeReviewer } from './claude-reviewer';
import { MistralReviewer } from './mistral-reviewer';
import { CohereReviewer } from './cohere-reviewer';
import { DeepSeekReviewer } from './deepseek-reviewer';
import { AI_REVIEWERS, getEnabledReviewers, getReviewerCount } from './config';
import { 
  AIReviewerInterface, 
  JobRequirements, 
  CandidateProfile, 
  ScoringCriteria, 
  ReviewScore, 
  BatchReviewResult 
} from './types';

/**
 * Main orchestrator class
 */
export class AIReviewerOrchestrator {
  private reviewers: Map<string, AIReviewerInterface> = new Map();
  
  constructor() {
    this.initializeReviewers();
  }
  
  /**
   * Initialize all available reviewers
   */
  private initializeReviewers() {
    // Create all reviewer instances
    const allReviewers: AIReviewerInterface[] = [
      new GeminiReviewer(),
      new OpenAIReviewer(),
      // new ClaudeReviewer(),
      new MistralReviewer(),
      new CohereReviewer(),
      new DeepSeekReviewer(),
    ];
    
    // Only keep enabled reviewers
    const enabledConfigs = getEnabledReviewers();
    const enabledIds = new Set(enabledConfigs.map(c => c.provider));
    
    for (const reviewer of allReviewers) {
      if (enabledIds.has(reviewer.id as any)) {
        this.reviewers.set(reviewer.id, reviewer);
        console.log(`✅ [Orchestrator] ${reviewer.name} initialized`);
      } else {
        console.log(`⏭️  [Orchestrator] ${reviewer.name} skipped (disabled in config)`);
      }
    }
    
    console.log(`\n📊 Total active reviewers: ${this.reviewers.size}\n`);
  }
  
  /**
   * Get all active reviewers
   */
  getActiveReviewers(): AIReviewerInterface[] {
    return Array.from(this.reviewers.values());
  }
  
  /**
   * Get specific reviewer by ID
   */
  getReviewer(id: string): AIReviewerInterface | undefined {
    return this.reviewers.get(id);
  }
  
  /**
   * Get count of active reviewers
   */
  getReviewerCount(): number {
    return this.reviewers.size;
  }
  
  /**
   * Health check - verify all reviewers are available
   */
  async healthCheck(): Promise<Map<string, boolean>> {
    const results = new Map<string, boolean>();
    
    const entries = Array.from(this.reviewers.entries());
    const checks = entries.map(async ([id, reviewer]) => {
      const available = await reviewer.isAvailable();
      return { id, reviewer, available };
    });

    const checkResults = await Promise.all(checks);

    for (const { id, reviewer, available } of checkResults) {
      results.set(id, available);
      console.log(`${available ? '✅' : '❌'} [Health] ${reviewer.name}: ${available ? 'Available' : 'Unavailable'}`);
    }
    
    return results;
  }
  
  /**
   * Score all candidates with all AI reviewers (parallel execution)
   * This is the main method you'll call!
   */
  async reviewAllCandidates(
    job: JobRequirements,
    candidates: CandidateProfile[],
    criteria: ScoringCriteria
  ): Promise<{
    success: boolean;
    results: BatchReviewResult[];
    summary: {
      totalReviewers: number;
      successfulReviewers: number;
      failedReviewers: number;
      totalCandidates: number;
      totalProcessingTimeMs: number;
    };
  }> {
    console.log(`\n🚀 [Orchestrator] Starting review for job ${job.id}`);
    console.log(`   Candidates: ${candidates.length}`);
    console.log(`   Reviewers: ${this.reviewers.size}\n`);
    
    const startTime = Date.now();
    
    // Run all reviewers in parallel
    const reviewerPromises = Array.from(this.reviewers.values()).map(reviewer =>
      reviewer.scoreCandidates(job, candidates, criteria)
    );
    
    const results = await Promise.all(reviewerPromises);
    
    // Calculate summary
    const successfulReviewers = results.filter(r => r.success).length;
    const failedReviewers = results.filter(r => !r.success).length;
    
    console.log(`\n✅ [Orchestrator] Review complete!`);
    console.log(`   Successful: ${successfulReviewers}/${this.reviewers.size}`);
    console.log(`   Failed: ${failedReviewers}`);
    console.log(`   Total time: ${Date.now() - startTime}ms\n`);
    
    return {
      success: successfulReviewers > 0,
      results,
      summary: {
        totalReviewers: this.reviewers.size,
        successfulReviewers,
        failedReviewers,
        totalCandidates: candidates.length,
        totalProcessingTimeMs: Date.now() - startTime,
      },
    };
  }
  
  /**
   * Get aggregated scores across all reviewers
   * Returns scores organized by candidate
   */
  aggregateScoresByCandidate(results: BatchReviewResult[]): Map<string, {
    candidateId: string;
    reviewScores: ReviewScore[];
    averageScore: number;
    scoreRange: { min: number; max: number };
  }> {
    const candidateMap = new Map<string, ReviewScore[]>();
    
    // Collect all scores for each candidate
    for (const result of results) {
      if (!result.success) continue;
      
      for (const score of result.candidateScores) {
        if (!candidateMap.has(score.candidateId)) {
          candidateMap.set(score.candidateId, []);
        }
        candidateMap.get(score.candidateId)!.push(score);
      }
    }
    
    // Calculate aggregates
    const aggregated = new Map();
    
    for (const [candidateId, scores] of candidateMap) {
      const overallScores = scores.map(s => s.overallScore);
      const averageScore = overallScores.reduce((a, b) => a + b, 0) / overallScores.length;
      const min = Math.min(...overallScores);
      const max = Math.max(...overallScores);
      
      aggregated.set(candidateId, {
        candidateId,
        reviewScores: scores,
        averageScore: Math.round(averageScore * 100) / 100,
        scoreRange: { min, max },
      });
    }
    
    return aggregated;
  }
  
  /**
   * Get top N candidates based on average AI scores
   */
  getTopCandidates(results: BatchReviewResult[], topN: number = 3): Array<{
    candidateId: string;
    averageScore: number;
    rank: number;
  }> {
    const aggregated = this.aggregateScoresByCandidate(results);
    
    const ranked = Array.from(aggregated.values())
      .sort((a, b) => b.averageScore - a.averageScore)
      .slice(0, topN)
      .map((item, index) => ({
        candidateId: item.candidateId,
        averageScore: item.averageScore,
        rank: index + 1,
      }));
    
    return ranked;
  }
}

/**
 * Singleton instance
 */
let orchestratorInstance: AIReviewerOrchestrator | null = null;

export function getOrchestrator(): AIReviewerOrchestrator {
  if (!orchestratorInstance) {
    orchestratorInstance = new AIReviewerOrchestrator();
  }
  return orchestratorInstance;
}

/**
 * Quick function to review candidates (convenience wrapper)
 */
export async function reviewCandidates(
  job: JobRequirements,
  candidates: CandidateProfile[],
  criteria?: ScoringCriteria
) {
  const orchestrator = getOrchestrator();
  
  // Default criteria if not provided
  const defaultCriteria: ScoringCriteria = criteria || {
    weights: {
      technicalSkills: 0.35,
      experience: 0.30,
      education: 0.15,
      cultureFit: 0.10,
      communication: 0.10,
    },
  };
  
  return orchestrator.reviewAllCandidates(job, candidates, defaultCriteria);
}

