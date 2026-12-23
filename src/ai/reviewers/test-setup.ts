/**
 * Quick Test Script - Verify AI Reviewer Setup
 * 
 * Run this to check if your AI reviewers are configured correctly:
 * ```bash
 * npx tsx src/ai/reviewers/test-setup.ts
 * ```
 */

// Load environment variables from .env.local
import * as dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';

// Try to load .env.local first, then fall back to .env
const envPath = path.resolve(process.cwd(), '.env.local');
dotenv.config({ path: envPath });

import { getOrchestrator, validateReviewerCount } from './index';

async function testSetup() {
  console.log('🔍 Testing AI Reviewer Setup...\n');
  
  // Step 1: Check reviewer count
  console.log('📊 Step 1: Checking enabled reviewers...');
  const validation = validateReviewerCount();
  console.log(`   ${validation.valid ? '✅' : '⚠️'} ${validation.message}\n`);
  
  // Step 2: Initialize orchestrator
  console.log('🚀 Step 2: Initializing orchestrator...');
  const orchestrator = getOrchestrator();
  console.log(`   ✅ Orchestrator created\n`);
  
  // Step 3: List active reviewers
  console.log('📋 Step 3: Active reviewers:');
  const reviewers = orchestrator.getActiveReviewers();
  if (reviewers.length === 0) {
    console.log('   ❌ No reviewers active! Check your config.ts\n');
    return;
  }
  
  reviewers.forEach((reviewer, index) => {
    console.log(`   ${index + 1}. ${reviewer.name}`);
    console.log(`      Model: ${reviewer.model}`);
    console.log(`      ID: ${reviewer.id}`);
  });
  console.log('');
  
  // Step 4: Health check
  console.log('🏥 Step 4: Running health check...');
  const health = await orchestrator.healthCheck();
  console.log('');
  
  const allHealthy = Array.from(health.values()).every(status => status);
  
  // Step 5: Summary
  console.log('📝 Summary:');
  console.log(`   Total reviewers: ${reviewers.length}`);
  console.log(`   Available: ${Array.from(health.values()).filter(v => v).length}`);
  console.log(`   Unavailable: ${Array.from(health.values()).filter(v => !v).length}`);
  console.log(`   Status: ${allHealthy ? '✅ All systems go!' : '⚠️ Some reviewers unavailable'}\n`);
  
  if (!allHealthy) {
    console.log('💡 Tip: Check that API keys are set in your .env.local file\n');
  }
  
  // Step 6: Next steps
  console.log('✨ Next Steps:');
  if (validation.valid && allHealthy) {
    console.log('   ✅ Setup complete! You can now use the AI reviewers.');
    console.log('   📚 See example-usage.ts for usage examples');
    console.log('   🔗 Import with: import { reviewCandidates } from "@/ai/reviewers";\n');
  } else if (validation.valid) {
    console.log('   ⚠️  Some reviewers unavailable but you can still proceed');
    console.log('   💡 Add missing API keys to .env.local to enable them\n');
  } else {
    console.log('   ❌ Enable at least 3 reviewers in config.ts');
    console.log('   📝 Edit src/ai/reviewers/config.ts\n');
  }
  
  return {
    valid: validation.valid,
    healthy: allHealthy,
    reviewerCount: reviewers.length,
  };
}

// Run if executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  testSetup()
    .then(result => {
      process.exit(result?.valid && result?.healthy ? 0 : 1);
    })
    .catch(error => {
      console.error('\n❌ Error during setup test:', error);
      process.exit(1);
    });
}

export { testSetup };

