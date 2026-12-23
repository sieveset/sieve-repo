/**
 * Real AI Review Test
 * 
 * This actually calls the AI models to review a sample candidate
 * Run: npx tsx src/ai/reviewers/test-real-review.ts
 */

// Load environment variables
import * as dotenv from 'dotenv';
import * as path from 'path';
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

import { reviewCandidates, getOrchestrator } from './index';
import type { JobRequirements, CandidateProfile } from './types';

async function testRealReview() {
  console.log('🚀 Testing AI Reviewer with Real Candidate\n');
  
  // Sample job posting
  const job: JobRequirements = {
    id: 'job-test-001',
    title: 'Senior Full Stack Developer',
    description: 'We are looking for an experienced full-stack developer to join our team. Must have strong experience with React, Node.js, and TypeScript.',
    requiredSkills: ['JavaScript', 'React', 'Node.js', 'TypeScript', 'PostgreSQL'],
    preferredSkills: ['Next.js', 'Docker', 'AWS', 'GraphQL'],
    experienceLevel: 'senior',
    minYearsExperience: 5,
    responsibilities: [
      'Build and maintain scalable web applications',
      'Lead technical architecture decisions',
      'Mentor junior developers',
      'Collaborate with product team',
    ],
    education: ['Bachelor\'s degree in Computer Science or related field'],
  };
  
  // Sample candidate (strong profile)
  const candidate1: CandidateProfile = {
    id: 'candidate-001',
    name: 'John Doe',
    resumeText: `
PROFESSIONAL SUMMARY
Senior Full Stack Developer with 7 years of experience building scalable web applications.
Expert in React, Node.js, and TypeScript. Led development teams and mentored junior developers.

WORK EXPERIENCE

Senior Full Stack Developer | Tech Corp | 2021 - Present
- Built high-performance React applications serving 1M+ users
- Designed and implemented microservices architecture using Node.js
- Migrated legacy codebase to TypeScript, improving code quality by 40%
- Led team of 5 developers on major product redesign
- Implemented CI/CD pipelines with Docker and AWS

Full Stack Developer | StartupXYZ | 2018 - 2021
- Developed customer-facing web application using React and Node.js
- Integrated PostgreSQL database with GraphQL API
- Reduced page load time by 60% through optimization
- Mentored 3 junior developers

Junior Developer | Web Agency | 2017 - 2018
- Built client websites using JavaScript and React
- Collaborated with design team on UI/UX implementation

TECHNICAL SKILLS
Frontend: React, Next.js, TypeScript, JavaScript, HTML/CSS, Redux
Backend: Node.js, Express, GraphQL, REST APIs
Database: PostgreSQL, MongoDB, Redis
DevOps: Docker, AWS, CI/CD, Git
    `,
    coverLetter: `
Dear Hiring Manager,

I am excited to apply for the Senior Full Stack Developer position. With 7 years of experience 
in both frontend and backend development, I believe I would be a great fit for your team.

I have extensive experience with your required tech stack - React, Node.js, TypeScript, and PostgreSQL. 
In my current role at Tech Corp, I lead a team building scalable applications that serve over a million users. 
I'm particularly proud of our recent migration to TypeScript and microservices architecture.

I'm passionate about mentoring junior developers and have helped onboard and train 8 developers 
throughout my career. I'd love to bring this experience to your team.

Looking forward to discussing how I can contribute to your company.

Best regards,
John Doe
    `,
    experience: {
      totalYears: 7,
      relevantYears: 7,
      positions: [
        {
          title: 'Senior Full Stack Developer',
          company: 'Tech Corp',
          duration: '2021 - Present',
          description: 'Leading development of scalable web applications',
        },
        {
          title: 'Full Stack Developer',
          company: 'StartupXYZ',
          duration: '2018 - 2021',
          description: 'Built customer-facing applications',
        },
      ],
    },
    education: [
      {
        degree: 'Bachelor of Science',
        institution: 'MIT',
        field: 'Computer Science',
        year: '2017',
      },
    ],
    skills: [
      'JavaScript',
      'TypeScript',
      'React',
      'Next.js',
      'Node.js',
      'Express',
      'PostgreSQL',
      'MongoDB',
      'GraphQL',
      'Docker',
      'AWS',
      'Git',
    ],
    assessmentScore: 92, // Pre-screening test
  };
  
  // Run the AI review!
  console.log('📝 Job: ' + job.title);
  console.log('👤 Candidate: ' + candidate1.name);
  console.log('⏳ Sending to AI reviewers...\n');
  
  const startTime = Date.now();
  
  try {
    const result = await reviewCandidates(job, [candidate1]);
    
    const totalTime = Date.now() - startTime;
    
    if (result.success) {
      console.log('\n✅ Review Complete!\n');
      console.log('⏱️  Total processing time:', (totalTime / 1000).toFixed(2), 'seconds\n');
      
      // Get orchestrator for detailed results
      const orchestrator = getOrchestrator();
      const aggregated = orchestrator.aggregateScoresByCandidate(result.results);
      const candidateScores = aggregated.get('candidate-001');
      
      if (candidateScores) {
        console.log('📊 CANDIDATE EVALUATION RESULTS\n');
        console.log('━'.repeat(60));
        console.log(`Average Score: ${candidateScores.averageScore.toFixed(1)}/100`);
        console.log(`Score Range: ${candidateScores.scoreRange.min} - ${candidateScores.scoreRange.max}`);
        console.log('━'.repeat(60));
        console.log('');
        
        // Show each AI reviewer's assessment
        candidateScores.reviewScores.forEach((score, index) => {
          console.log(`\n🤖 ${score.reviewerName.toUpperCase()}`);
          console.log('─'.repeat(60));
          console.log(`Overall Score: ${score.overallScore}/100`);
          console.log(`\nBreakdown:`);
          console.log(`  • Technical Skills:  ${score.scores.technicalSkills}/100`);
          console.log(`  • Experience:        ${score.scores.experience}/100`);
          console.log(`  • Education:         ${score.scores.education}/100`);
          console.log(`  • Culture Fit:       ${score.scores.cultureFit}/100`);
          console.log(`  • Communication:     ${score.scores.communication}/100`);
          console.log(`\n✨ Strengths:`);
          score.strengths.forEach(s => console.log(`  • ${s}`));
          console.log(`\n⚠️  Weaknesses:`);
          score.weaknesses.forEach(w => console.log(`  • ${w}`));
          if (score.redFlags && score.redFlags.length > 0) {
            console.log(`\n🚩 Red Flags:`);
            score.redFlags.forEach(r => console.log(`  • ${r}`));
          }
          console.log(`\n💭 Reasoning: ${score.reasoning}`);
          console.log(`\n🎯 Confidence: ${(score.confidence * 100).toFixed(0)}%`);
          console.log(`⏱️  Processing time: ${score.processingTimeMs}ms`);
        });
        
        console.log('\n' + '═'.repeat(60));
        console.log(`\n🏆 FINAL VERDICT: ${candidateScores.averageScore >= 80 ? '✅ STRONG CANDIDATE' : candidateScores.averageScore >= 60 ? '⚠️ MODERATE CANDIDATE' : '❌ WEAK CANDIDATE'}`);
        console.log('═'.repeat(60) + '\n');
      }
    } else {
      console.error('❌ Review failed!');
      console.error('Results:', result);
    }
  } catch (error) {
    console.error('❌ Error during review:', error);
    throw error;
  }
}

// Run test
if (require.main === module) {
  testRealReview()
    .then(() => {
      console.log('\n✅ Test completed successfully!\n');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n❌ Test failed:', error);
      process.exit(1);
    });
}

export { testRealReview };

