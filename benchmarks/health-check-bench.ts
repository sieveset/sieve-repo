
import { AIReviewerOrchestrator } from '../src/ai/reviewers/orchestrator';
import { AIReviewerInterface, JobRequirements, CandidateProfile, ScoringCriteria, ReviewScore, BatchReviewResult } from '../src/ai/reviewers/types';

class MockReviewer implements AIReviewerInterface {
  id: string;
  name: string;
  model: string = 'mock-model';
  delayMs: number;

  constructor(id: string, delayMs: number) {
    this.id = id;
    this.name = `Mock Reviewer ${id}`;
    this.delayMs = delayMs;
  }

  async isAvailable(): Promise<boolean> {
    await new Promise(resolve => setTimeout(resolve, this.delayMs));
    return true;
  }

  async scoreCandidate(job: JobRequirements, candidate: CandidateProfile, criteria: ScoringCriteria): Promise<ReviewScore> {
    throw new Error('Method not implemented.');
  }
  async scoreCandidates(job: JobRequirements, candidates: CandidateProfile[], criteria: ScoringCriteria): Promise<BatchReviewResult> {
    throw new Error('Method not implemented.');
  }
}

async function runBenchmark() {
  const orchestrator = new AIReviewerOrchestrator();

  // Clear existing reviewers and add mocks
  // Accessing private property 'reviewers' by casting to any
  const reviewersMap = (orchestrator as any).reviewers as Map<string, AIReviewerInterface>;
  reviewersMap.clear();

  const numReviewers = 5;
  const delayMs = 100;

  for (let i = 0; i < numReviewers; i++) {
    const reviewer = new MockReviewer(`mock-${i}`, delayMs);
    reviewersMap.set(reviewer.id, reviewer);
  }

  console.log(`Running healthCheck benchmark with ${numReviewers} reviewers, each taking ${delayMs}ms...`);

  const start = performance.now();
  await orchestrator.healthCheck();
  const end = performance.now();

  console.log(`Time taken: ${(end - start).toFixed(2)}ms`);
}

runBenchmark().catch(console.error);
