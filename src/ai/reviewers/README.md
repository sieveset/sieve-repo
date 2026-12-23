# AI Reviewer System

A flexible, multi-AI review system for candidate evaluation. Easily switch between different AI models and scale your review process.

## 🚀 Quick Start

```typescript
import { reviewCandidates } from '@/ai/reviewers';

// Review candidates with all enabled AI models
const result = await reviewCandidates(job, candidates);

// Get top 3 candidates
const topCandidates = result.getTopCandidates(3);
console.log('Top candidates:', topCandidates);
```

## 📋 Currently Enabled Reviewers

By default, these reviewers are **enabled** (configured in `config.ts`):

- ✅ **Gemini AI** (Google) - Free tier available
- ✅ **OpenAI GPT-4o-mini** - Low cost
- ✅ **Mistral Small** - Low cost
- ✅ **Cohere Command-R** - Medium cost

**Disabled** (no API key):
- ⏸️ **Claude Haiku** (Anthropic) - Get API key from https://console.anthropic.com/

## 🔧 Switching Models On/Off

Edit `src/ai/reviewers/config.ts`:

```typescript
export const AI_REVIEWERS = {
  gemini: {
    enabled: true,  // ← Toggle here!
    // ...
  },
  openai: {
    enabled: false, // ← Disable if too expensive
    // ...
  },
  // ...
};
```

Changes take effect immediately - no need to rebuild!

## 💰 Cost Comparison

| Model | Cost per 1M tokens | Free Tier | Recommendation |
|-------|-------------------|-----------|----------------|
| **Gemini Flash** | $0.075 / $0.30 | ✅ 1500 req/day | Best for testing |
| **GPT-4o-mini** | $0.15 / $0.60 | ❌ | Good balance |
| **Claude Haiku** | $0.25 / $1.25 | ❌ | Fast & cheap |
| **Mistral Small** | ~$0.20 / $0.60 | ❌ | EU option |
| **Cohere Command** | $0.50 / $1.50 | ⚠️ Trial | Good for search |

## 📖 Usage Examples

### Basic Review

```typescript
import { reviewCandidates } from '@/ai/reviewers';

const result = await reviewCandidates(job, candidates);

if (result.success) {
  console.log(`Reviewed by ${result.summary.successfulReviewers} AI models`);
  console.log(`Processing time: ${result.summary.totalProcessingTimeMs}ms`);
}
```

### Custom Scoring Weights

```typescript
const customCriteria = {
  weights: {
    technicalSkills: 0.50,  // 50% - prioritize technical skills
    experience: 0.30,
    education: 0.10,
    cultureFit: 0.05,
    communication: 0.05,
  },
};

const result = await reviewCandidates(job, candidates, customCriteria);
```

### Get Detailed Scores

```typescript
import { getOrchestrator } from '@/ai/reviewers';

const orchestrator = getOrchestrator();
const result = await reviewCandidates(job, candidates);

// Get aggregated scores by candidate
const aggregated = orchestrator.aggregateScoresByCandidate(result.results);

// Get details for a specific candidate
const candidateScores = aggregated.get('candidate-123');
console.log('Average:', candidateScores.averageScore);
console.log('Range:', candidateScores.scoreRange);
console.log('Individual reviews:', candidateScores.reviewScores);
```

### Health Check

```typescript
import { getOrchestrator } from '@/ai/reviewers';

const orchestrator = getOrchestrator();
const health = await orchestrator.healthCheck();

// Check if specific reviewer is available
if (health.get('gemini')) {
  console.log('Gemini is ready!');
}
```

## 🏗️ Architecture

```
src/ai/reviewers/
├── config.ts              # Enable/disable models here
├── types.ts               # TypeScript interfaces
├── base-reviewer.ts       # Base class for all reviewers
├── orchestrator.ts        # Manages all reviewers
├── gemini-reviewer.ts     # Google Gemini
├── openai-reviewer.ts     # OpenAI GPT
├── claude-reviewer.ts     # Anthropic Claude
├── mistral-reviewer.ts    # Mistral AI
├── cohere-reviewer.ts     # Cohere
├── index.ts               # Main exports
└── example-usage.ts       # Usage examples
```

## 🔐 Environment Variables

Required in `.env.local`:

```bash
# Required (if enabled in config)
GEMINI_API_KEY="your-key-here"
OPENAI_API_KEY="sk-..."
MISTRAL_API_KEY="your-key-here"
COHERE_API_KEY="your-key-here"

# Optional
ANTHROPIC_API_KEY="sk-ant-..."  # Only if using Claude
```

## 🎯 Integration with OCCC

The AI reviewers are designed to work with your OCCC (Overall Concordance Correlation Coefficient) system:

1. **All AI reviewers score candidates** (0-100)
2. **OCCC calculates agreement** between AI scores
3. **If OCCC ≥ 0.7**: AI consensus reached → use top 3 candidates
4. **If OCCC < 0.7**: Inconsistent → add human reviewers as tie-breakers

## 📊 Output Format

Each reviewer returns

```typescript
{
  candidateId: string;
  reviewerId: string;
  reviewerName: string;
  overallScore: number;        // 0-100
  scores: {
    technicalSkills: number;   // 0-100
    experience: number;        // 0-100
    education: number;         // 0-100
    cultureFit: number;        // 0-100
    communication: number;     // 0-100
  };
  strengths: string[];
  weaknesses: string[];
  redFlags: string[];
  reasoning: string;
  confidence: number;          // 0-1
  timestamp: Date;
  processingTimeMs: number;
}
```

## 🔄 Adding a New AI Model

1. Create `new-model-reviewer.ts`:
```typescript
import { BaseAIReviewer } from './base-reviewer';

export class NewModelReviewer extends BaseAIReviewer {
  id = 'new-model';
  name = 'New Model Reviewer';
  model = 'model-name';
  
  protected async callModel(prompt: string): Promise<string> {
    // Implement API call
  }
}
```

2. Add to `config.ts`:
```typescript
export const AI_REVIEWERS = {
  // ... existing
  newModel: {
    enabled: true,
    model: 'model-name',
    name: 'New Model Reviewer',
    provider: 'new-model',
    costTier: 'low',
  },
};
```

3. Add to `orchestrator.ts`:
```typescript
import { NewModelReviewer } from './new-model-reviewer';

const allReviewers = [
  // ... existing
  new NewModelReviewer(),
];
```

Done! 🎉

## 🐛 Troubleshooting

**"No reviewers enabled"**
- Check `config.ts` - at least one reviewer must have `enabled: true`
- Verify API keys are set in `.env.local`

**"API call failed"**
- Check API key is valid
- Verify you have credits/quota
- Check network connectivity

**"Failed to parse AI response"**
- AI returned invalid JSON - check prompt in `base-reviewer.ts`
- Some models need temperature adjustment

## 📚 More Examples

See `example-usage.ts` for complete working examples!

---

**Need Help?** Check the example file or contact the dev team.

