/**
 * Base AI Reviewer Class
 * All AI reviewers extend this
 */

import { 
  AIReviewerInterface, 
  JobRequirements, 
  CandidateProfile, 
  ScoringCriteria, 
  ReviewScore, 
  BatchReviewResult 
} from './types';

export abstract class BaseAIReviewer implements AIReviewerInterface {
  abstract id: string;
  abstract name: string;
  abstract model: string;
  
  /**
   * Subclasses implement this - call their specific AI model
   */
  protected abstract callModel(prompt: string): Promise<string>;
  
  /**
   * Score a single candidate
   */
  async scoreCandidate(
    job: JobRequirements,
    candidate: CandidateProfile,
    criteria: ScoringCriteria
  ): Promise<ReviewScore> {
    const startTime = Date.now();
    
    try {
      const prompt = this.buildPrompt(job, candidate, criteria);
      const response = await this.callModel(prompt);
      const score = this.parseResponse(response, candidate.id);
      
      return {
        ...score,
        candidateId: candidate.id,
        reviewerId: this.id,
        reviewerName: this.name,
        timestamp: new Date(),
        processingTimeMs: Date.now() - startTime,
      };
    } catch (error) {
      console.error(`[${this.name}] Error scoring candidate ${candidate.id}:`, error);
      throw error;
    }
  }
  
  /**
   * Score multiple candidates (batch)
   */
  async scoreCandidates(
    job: JobRequirements,
    candidates: CandidateProfile[],
    criteria: ScoringCriteria
  ): Promise<BatchReviewResult> {
    const startTime = Date.now();
    
    try {
      const candidateScores = await Promise.all(
        candidates.map(candidate => this.scoreCandidate(job, candidate, criteria))
      );
      
      return {
        jobId: job.id,
        reviewerId: this.id,
        reviewerName: this.name,
        candidateScores,
        totalProcessingTimeMs: Date.now() - startTime,
        success: true,
      };
    } catch (error) {
      return {
        jobId: job.id,
        reviewerId: this.id,
        reviewerName: this.name,
        candidateScores: [],
        totalProcessingTimeMs: Date.now() - startTime,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
  
  /**
   * Build the evaluation prompt
   */
  protected buildPrompt(
    job: JobRequirements,
    candidate: CandidateProfile,
    criteria: ScoringCriteria
  ): string {
    return `You are an expert technical recruiter evaluating a candidate for a job position, acting as a human reviewer would.

**JOB DETAILS:**
Title: ${job.title}
Description: ${job.description}
Required Skills: ${job.requiredSkills.join(', ')}
${job.preferredSkills ? `Preferred Skills: ${job.preferredSkills.join(', ')}` : ''}
Experience Level: ${job.experienceLevel}
${job.minYearsExperience ? `Minimum Years: ${job.minYearsExperience}` : ''}

**CANDIDATE PROFILE:**
Experience: ${candidate.experience.totalYears} years total
Skills: ${candidate.skills.join(', ')}
Education: ${candidate.education.map(e => `${e.degree} in ${e.field || 'N/A'} from ${e.institution}`).join('; ')}
${candidate.assessmentScore ? `Pre-screening Test Score: ${candidate.assessmentScore}/100` : ''}

Resume:
${candidate.resumeText}

${candidate.coverLetter ? `Cover Letter:\n${candidate.coverLetter}\n` : ''}

**SCORING CRITERIA (Human Reviewer Grid):**
You must use the same scoring grid as human reviewers. Please evaluate the candidate across these dimensions (each 0-100):
1. Technical Skills (${Math.round(criteria.weights.technicalSkills * 100)}% weight) - How well do their technical skills match the job requirements?
2. Experience (${Math.round(criteria.weights.experience * 100)}% weight) - Is their experience level and background relevant?
3. Education (${Math.round(criteria.weights.education * 100)}% weight) - Does their educational background fit?
4. Culture Fit (${Math.round(criteria.weights.cultureFit * 100)}% weight) - Based on their communication and presentation, would they fit?
5. Communication (${Math.round(criteria.weights.communication * 100)}% weight) - How well do they articulate their experience and value?

**OUTPUT FORMAT (STRICT JSON):**
Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks):
{
  "overallScore": <number 0-100>,
  "scores": {
    "technicalSkills": <number 0-100>,
    "experience": <number 0-100>,
    "education": <number 0-100>,
    "cultureFit": <number 0-100>,
    "communication": <number 0-100>
  },
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "weaknesses": ["<weakness 1>", "<weakness 2>"],
  "redFlags": ["<any red flags or empty array>"],
  "reasoning": "<2-3 sentence explanation of overall score>",
  "confidence": <number 0.0-1.0>
}

Be objective, fair, and focus on job-relevant qualifications.`;
  }
  
  /**
   * Parse AI response into ReviewScore
   */
  protected parseResponse(response: string, candidateId: string): Omit<ReviewScore, 'candidateId' | 'reviewerId' | 'reviewerName' | 'timestamp' | 'processingTimeMs'> {
    try {
      // Clean up response (remove markdown code blocks if present)
      let cleaned = response.trim();
      if (cleaned.startsWith('```json')) {
        cleaned = cleaned.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/```\n?/g, '');
      }
      
      const parsed = JSON.parse(cleaned);
      
      // Validate and return
      return {
        overallScore: this.clamp(parsed.overallScore, 0, 100),
        scores: {
          technicalSkills: this.clamp(parsed.scores.technicalSkills, 0, 100),
          experience: this.clamp(parsed.scores.experience, 0, 100),
          education: this.clamp(parsed.scores.education, 0, 100),
          cultureFit: this.clamp(parsed.scores.cultureFit, 0, 100),
          communication: this.clamp(parsed.scores.communication, 0, 100),
        },
        strengths: parsed.strengths || [],
        weaknesses: parsed.weaknesses || [],
        redFlags: parsed.redFlags || [],
        reasoning: parsed.reasoning || '',
        confidence: this.clamp(parsed.confidence, 0, 1),
      };
    } catch (error) {
      console.error(`[${this.name}] Failed to parse response:`, error);
      console.error('Raw response:', response);
      throw new Error(`Failed to parse AI response: ${error}`);
    }
  }
  
  /**
   * Clamp number between min and max
   */
  protected clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }
  
  /**
   * Health check - override if needed
   */
  async isAvailable(): Promise<boolean> {
    return true;
  }
}
