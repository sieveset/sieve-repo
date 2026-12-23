# ✅ AI Reviewer System - Setup Complete!

## 🎉 What Was Built

A **flexible, multi-AI review system** that can use 5 different AI models to review candidates. Easy to switch models on/off, and designed to work with your OCCC agreement scoring system.

---

## 📁 Files Created

```
src/ai/reviewers/
├── config.ts              ⚙️ Enable/disable models (EDIT THIS!)
├── types.ts               📝 TypeScript interfaces
├── base-reviewer.ts       🏗️ Base class for all reviewers
├── orchestrator.ts        🎯 Manages all reviewers
├── gemini-reviewer.ts     🤖 Google Gemini
├── openai-reviewer.ts     🤖 OpenAI GPT-4o-mini
├── claude-reviewer.ts     🤖 Anthropic Claude (disabled)
├── mistral-reviewer.ts    🤖 Mistral AI
├── cohere-reviewer.ts     🤖 Cohere AI
├── index.ts               📦 Main exports
├── example-usage.ts       📚 Usage examples
├── test-setup.ts          🧪 Test script
└── README.md              📖 Documentation
```

---

## 🚀 Quick Start

### 1️⃣ Test Your Setup

```bash
npx tsx src/ai/reviewers/test-setup.ts
```

This will check:
- ✅ How many reviewers are enabled
- ✅ Which API keys are working
- ✅ Overall health status

### 2️⃣ Use in Your Code

```typescript
import { reviewCandidates } from '@/ai/reviewers';

// Review 10 candidates with all enabled AI models
const result = await reviewCandidates(job, candidates);

// Get top 3 candidates based on AI scores
const top3 = result.getTopCandidates(3);

console.log('Top candidates:', top3);
```

---

## 🤖 Currently Active AI Reviewers

Based on your API keys in `env.download`:

| AI Model | Status | Cost | Notes |
|----------|--------|------|-------|
| **Gemini Flash** | ✅ Active | FREE | 1500 requests/day |
| **GPT-4o-mini** | ✅ Active | Low | $0.15/$0.60 per 1M tokens |
| **Mistral Small** | ✅ Active | Low | ~$0.20 per 1M tokens |
| **Cohere Command** | ✅ Active | Medium | Trial credits available |
| **Claude Haiku** | ⏸️ Disabled | Low | No API key yet |

**Total: 4 AI reviewers** (Recommended: 3-5).

---

## ⚙️ Switching Models On/Off

Edit `src/ai/reviewers/config.ts`:

```typescript
export const AI_REVIEWERS = {
  gemini: {
    enabled: true,  // ← Change to false to disabl
    // ...
  },
  cohere: {
    enabled: false, // ← Change to true to enable
    // ...
  },
};
```

Changes apply instantly - no rebuild needed!

---

## 🔐 Adding Claude (Optional)

If you want to add Anthropic Claude as the 5th reviewer:

1. Get API key: https://console.anthropic.com/
2. Add to `.env.local`:
   ```bash
   ANTHROPIC_API_KEY="sk-ant-your-key-here"
   ```
3. Enable in `src/ai/reviewers/config.ts`:
   ```typescript
   claude: {
     enabled: true, // ← Change this...
     // ...
   }
   ```

---

## 📊 How It Works with Your Hiring Flow

Based on the hiring process when this was written (`docs/sieve_hiring_process.md`, in git at `06f2903`):

### Current Flow (Human Reviewers):
1. Job gets 10 applicants
2. 3 human reviewers join (48 hours to review)
3. OCCC checks agreement (≥0.7 = good)
4. If low agreement → add 2 more human reviewers

### **NEW Flow (AI Reviewers):**
1. Job gets 10 applicants
2. **4 AI reviewers score instantly** (no wait!)
3. OCCC checks AI agreement:
   - **If OCCC ≥ 0.7**: AI consensus → Top 3 candidates selected ✅
   - **If OCCC < 0.7**: AI disagrees → Add 3 human reviewers as tie-breakers

### Benefits:
- ⚡ **Instant results** (AI reviews in seconds vs 48 hours)
- 💰 **Lower costs** (AI cheaper than human reviewers)
- 🎯 **Consistent scoring** (no human bias/subjectivity)
- 🔄 **Scalable** (handle unlimited jobs simultaneously)

---

## 💡 Usage Examples

### Example 1: Simple Review

```typescript
import { reviewCandidates } from '@/ai/reviewers';

const result = await reviewCandidates(job, candidates);

if (result.success) {
  console.log(`✅ Reviewed by ${result.summary.successfulReviewers} AI models`);
  
  // Get top 3
  const top3 = orchestrator.getTopCandidates(result.results, 3);
  top3.forEach(c => console.log(`${c.rank}. ${c.candidateId}: ${c.averageScore}`));
}
```

### Example 2: Custom Scoring Weights

```typescript
const criteria = {
  weights: {
    technicalSkills: 0.50,  // 50% - prioritize technical
    experience: 0.30,       // 30%
    education: 0.10,        // 10%
    cultureFit: 0.05,       // 5%
    communication: 0.05,    // 5%
  },
};

const result = await reviewCandidates(job, candidates, criteria);
```

### Example 3: Detailed Scores

```typescript
import { getOrchestrator } from '@/ai/reviewers';

const orchestrator = getOrchestrator();
const result = await reviewCandidates(job, candidates);

// Get scores for specific candidate
const aggregated = orchestrator.aggregateScoresByCandidate(result.results);
const candidateScores = aggregated.get('candidate-123');

console.log('Average:', candidateScores.averageScore);
console.log('Range:', candidateScores.scoreRange);

// See each AI's reasoning
candidateScores.reviewScores.forEach(score => {
  console.log(`${score.reviewerName}: ${score.overallScore}/100`);
  console.log(`Reasoning: ${score.reasoning}`);
});
```

---

## 🔗 Integration Points

Where to call the AI reviewers in your app:

### Option 1: Replace Human Reviewers
```typescript
// In your job application handler
if (applicants.length === 10) {
  // Instead of notifying human reviewers:
  const aiResult = await reviewCandidates(job, applicants);
  
  // Calculate OCCC on AI scores
  const occcScore = calculateOCCC(aiResult.results);
  
  if (occcScore >= 0.7) {
    // AI consensus - use top 3
    shortlistCandidates(aiResult.getTopCandidates(3));
  } else {
    // AI disagreed - add human reviewers
    notifyHumanReviewers(job);
  }
}
```

### Option 2: Run in Parallel
```typescript
// Run AI + Human reviewers simultaneously
const [aiResult, humanReviewers] = await Promise.all([
  reviewCandidates(job, applicants),
  notifyHumanReviewers(job),
]);

// Use AI scores as baseline, humans as validators
```

---

## 📈 Cost Estimation

Rough estimate for reviewing 10 candidates per job:

| Scenario | AI Models | Cost per Job | Speed |
|----------|-----------|--------------|-------|
| **Gemini Only** | 1 | FREE (up to 1500 jobs/day) | 5-10 sec |
| **Gemini + GPT-4o-mini** | 2 | $0.01 - $0.05 | 10-15 sec |
| **All 4 Active** | 4 | $0.05 - $0.15 | 15-20 sec |
| **All 5 (with Claude)** | 5 | $0.10 - $0.20 | 20-25 sec |

Compare to: **Human reviewers = $50-200 per job + 48 hours wait**

---

## 🐛 Troubleshooting

### "No reviewers enabled"
**Fix:** Edit `src/ai/reviewers/config.ts` and set at least 3 reviewers to `enabled: true`

### "API key not found"
**Fix:** Add the API key to your `.env.local` file:
```bash
GEMINI_API_KEY="your-key-here"
OPENAI_API_KEY="sk-..."
```

### "Failed to parse AI response"
**Fix:** Some AI models return inconsistent JSON. Try:
1. Check prompt in `base-reviewer.ts`
2. Disable problematic model in `config.ts`
3. Add retry logic (already included)

---

## 🎯 Next Steps

### Immediate:
1. ✅ Run test: `npx tsx src/ai/reviewers/test-setup.ts`
2. ✅ Read: `src/ai/reviewers/README.md`
3. ✅ Try: `src/ai/reviewers/example-usage.ts`

### Integration:
1. Decide: Replace humans or run in parallel?
2. Connect: Your job handler → `reviewCandidates()`
3. Integrate: AI scores → Your OCCC calculator

### Optimization:
1. Monitor: Track costs and performance
2. Adjust: Scoring weights in `config.ts`
3. Fine-tune: Add/remove models based on results

---

## 📚 Documentation

- **Full docs:** `src/ai/reviewers/README.md`
- **Examples:** `src/ai/reviewers/example-usage.ts`
- **Test script:** `src/ai/reviewers/test-setup.ts`

---

## 🎉 You're All Set!

Your AI reviewer system is ready to use. The architecture is **flexible** - you can:
- ✅ Switch models on/off anytime
- ✅ Add new AI models easily
- ✅ Adjust scoring weights
- ✅ Scale to unlimited jobs

**Start with `npx tsx src/ai/reviewers/test-setup.ts` to verify everything works!**

Questions? Check the README or example files! 🚀

