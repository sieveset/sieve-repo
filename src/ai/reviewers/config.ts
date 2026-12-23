
/**
 * AI Reviewer Configuration
 * Enable/disable models here - easy switching!
 */

export interface ReviewerConfig {
  enabled: boolean;
  model: string;
  name: string;
  provider: 'gemini' | 'openai' | 'claude' | 'mistral' | 'cohere' | 'deepseek';
  costTier: 'free' | 'low' | 'medium' | 'high';
  maxTokens?: number;
  temperature?: number;
}

export const AI_REVIEWERS: Record<string, ReviewerConfig> = {
  gemini: {
    enabled: true,
    model: 'gemini-1.5-flash',
    name: 'Gemini AI Reviewer',
    provider: 'gemini',
    costTier: 'free',
    maxTokens: 8000,
    temperature: 0.7,
  },
  
  openai: {
    enabled: true,
    model: 'gpt-4o-mini', 
    name: 'OpenAI Reviewer',
    provider: 'openai',
    costTier: 'low',
    maxTokens: 4000,
    temperature: 0.7,
  },
  
  claude: {
    enabled: false, // No API key yet - disabled
    model: 'claude-3-haiku-20240307',
    name: 'Claude AI Reviewer',
    provider: 'claude',
    costTier: 'low',
    maxTokens: 4000,
    temperature: 0.7,
  },
  
  mistral: {
    enabled: true,
    model: 'gemini-1.5-flash', // Simulated
    name: 'Mistral AI Reviewer',
    provider: 'mistral',
    costTier: 'low',
    maxTokens: 4000,
    temperature: 0.7,
  },
  
  cohere: {
    enabled: true,
    model: 'gemini-1.5-flash', // Simulated
    name: 'Cohere AI Reviewer',
    provider: 'cohere',
    costTier: 'medium',
    maxTokens: 4000,
    temperature: 0.7,
  },

  deepseek: {
    enabled: true,
    model: 'gemini-1.5-flash', // Simulated
    name: 'DeepSeek AI Reviewer',
    provider: 'deepseek',
    costTier: 'low',
    maxTokens: 4000,
    temperature: 0.7,
  },
};

/**
 * Get all enabled reviewers
 */
export function getEnabledReviewers(): ReviewerConfig[] {
  return Object.values(AI_REVIEWERS).filter(reviewer => reviewer.enabled);
}

/**
 * Get reviewer count
 */
export function getReviewerCount(): number {
  return getEnabledReviewers().length;
}

/**
 * Validate we have required number of reviewers (recommended: 3-5)
 */
export function validateReviewerCount(): { valid: boolean; count: number; message: string } {
  const count = getReviewerCount();
  
  if (count < 3) {
    return {
      valid: false,
      count,
      message: `Only ${count} AI reviewer(s) enabled. Recommend at least 3 for reliable OCCC scoring.`
    };
  }
  
  if (count > 5) {
    return {
      valid: true,
      count,
      message: `${count} AI reviewers enabled. This may increase costs and processing time.`
    };
  }
  
  return {
    valid: true,
    count,
    message: `${count} AI reviewers enabled - optimal configuration.`
  };
}
