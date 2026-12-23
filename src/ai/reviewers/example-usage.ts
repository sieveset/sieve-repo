/**
 * Example Usage of AI Reviewer System
 * 
 * This file shows how to use the AI reviewers in your application.
 * Delete this file once you understand how it works!
 */

import { reviewCandidates, getOrchestrator, validateReviewerCount } from './index';
import type { JobRequirements, CandidateProfile, ScoringCriteria } from './types';

/**
 * Example 1: Simple review with default settings
 */
export async function simpleReview() {
  // Check if we have enough reviewers
  const validation = validateReviewerCount();
  console.log(validation.message);
  
  if (!validation.valid) {
    throw new Error('Not enough AI reviewers enabled!');
  }
  
  // Sample job
  const job: JobRequirements = {
    id: 'job-123',
    title: 'Senior Full Stack Developer',
    description: 'We are looking for an experienced full-stack developer...',
    requiredSkills: ['JavaScript', 'React', 'Node.js', 'TypeScript', 'PostgreSQL'],
    preferredSkills: ['Next.js', 'Docker', 'AWS'],
    experienceLevel: 'senior',
    minYearsExperience: 5,
    responsibilities: [
      'Build scalable web applications',
      'Lead technical decisions',
      'Mentor junior developers',
    ],
  };
  
  // Sample candidates
  const candidates: CandidateProfile[] = [
    {
      id: 'candidate-1',
      name: 'John Doe',
      resumeText: 'Experienced full-stack developer with 7 years of experience in React and Node.js...',
      experience: {
        totalYears: 7,
        relevantYears: 7,
      },
      education: [
        {
          degree: 'Bachelor of Science',
          institution: 'MIT',
          field: 'Computer Science',
          year: '2016',
        },
      ],
      skills: ['JavaScript', 'React', 'Node.js', 'TypeScript', 'MongoDB', 'Next.js'],
      assessmentScore: 85,
    },
    {
      id: 'candidate-2',
      name: 'Jane Smith',
      resumeText: 'Frontend specialist with strong React and TypeScript skills...',
      experience: {
        totalYears: 4,
        relevantYears: 4,
      },
      education: [
        {
          degree: 'Bachelor of Engineering',
          institution: 'Stanford',
          field: 'Software Engineering',
          year: '2019',
        },
      ],
      skills: ['JavaScript', 'React', 'TypeScript', 'CSS', 'HTML'],
      assessmentScore: 78,
    },
    // Add more candidates...
  ];
  
  // Run the review!
  const result = await reviewCandidates(job, candidates);
  
  // Check results
  if (result.success) {
    console.log('\n✅ Review completed successfully!');
    console.log(`   Total reviewers: ${result.summary.successfulReviewers}`);
    console.log(`   Processing time: ${result.summary.totalProcessingTimeMs}ms`);
    
    // Get top 3 candidates
    const orchestrator = getOrchestrator();
    const topCandidates = orchestrator.getTopCandidates(result.results, 3);
    
    console.log('\n🏆 Top 3 Candidates:');
    topCandidates.forEach(candidate => {
      console.log(`   ${candidate.rank}. Candidate ${candidate.candidateId}: ${candidate.averageScore.toFixed(1)}/100`);
    });
    
    // Get detailed scores for a specific candidate
    const aggregated = orchestrator.aggregateScoresByCandidate(result.results);
    const candidate1Details = aggregated.get('candidate-1');
    
    if (candidate1Details) {
      console.log(`\n📊 Detailed scores for Candidate 1:`);
      console.log(`   Average: ${candidate1Details.averageScore}`);
      console.log(`   Range: ${candidate1Details.scoreRange.min} - ${candidate1Details.scoreRange.max}`);
      
      candidate1Details.reviewScores.forEach(score => {
        console.log(`\n   ${score.reviewerName}:`);
        console.log(`      Overall: ${score.overallScore}/100`);
        console.log(`      Technical: ${score.scores.technicalSkills}/100`);
        console.log(`      Experience: ${score.scores.experience}/100`);
        console.log(`      Reasoning: ${score.reasoning}`);
      });
    }
  } else {
    console.error('❌ Review failed!');
  }
  
  return result;
}

/**
 * Example 2: Custom scoring criteria
 */
export async function customCriteriaReview(
  job: JobRequirements,
  candidates: CandidateProfile[]
) {
  // Custom weights - prioritize technical skills heavily
  const customCriteria: ScoringCriteria = {
    weights: {
      technicalSkills: 0.50,  // 50% weight
      experience: 0.25,       // 25% weight
      education: 0.10,        // 10% weight
      cultureFit: 0.10,       // 10% weight
      communication: 0.05,    // 5% weight
    },
    mustHaveSkills: ['React', 'TypeScript'],
    dealBreakers: ['Less than 3 years experience'],
  };
  
  return reviewCandidates(job, candidates, customCriteria);
}

/**
 * Example 3: Health check before running review
 */
export async function reviewWithHealthCheck(
  job: JobRequirements,
  candidates: CandidateProfile[]
) {
  const orchestrator = getOrchestrator();
  
  // Check if all reviewers are available
  console.log('🔍 Running health check...');
  const healthStatus = await orchestrator.healthCheck();
  
  const allHealthy = Array.from(healthStatus.values()).every(status => status);
  
  if (!allHealthy) {
    console.warn('⚠️  Some reviewers are unavailable, but continuing...');
  }
  
  // Run review
  return reviewCandidates(job, candidates);
}

/**
 * Example 4: Get individual reviewer details
 */
export function inspectReviewers() {
  const orchestrator = getOrchestrator();
  
  console.log('\n📋 Active AI Reviewers:');
  const reviewers = orchestrator.getActiveReviewers();
  
  reviewers.forEach((reviewer, index) => {
    console.log(`   ${index + 1}. ${reviewer.name} (${reviewer.model})`);
  });
  
  console.log(`\nTotal: ${orchestrator.getReviewerCount()} reviewers`);
}

/**
 * Main function - run this to test
 */
export async function runExample() {
  console.log('🚀 AI Reviewer System - Example Usage\n');
  
  // Inspect reviewers
  inspectReviewers();
  
  // Run simple review
  // await simpleReview();
}

// Uncomment to test:
// runExample().catch(console.error);

