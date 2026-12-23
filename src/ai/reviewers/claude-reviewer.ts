/**
 * Anthropic Claude Haiku Reviewer
 * Cost: Low ($0.25/$1.25 per 1M tokens)
 * Currently disabled - no API key
 */

import { BaseAIReviewer } from './base-reviewer';
import { anthropic } from '@ai-sdk/anthropic';
import { generateText } from 'ai';

export class ClaudeReviewer extends BaseAIReviewer {
  id = 'claude';
  name = 'Claude AI Reviewer';
  model = 'claude-3-haiku-20240307';
  
  private apiKey: string;
  
  constructor() {
    super();
    this.apiKey = process.env.ANTHROPIC_API_KEY || '';
    
    if (!this.apiKey) {
      console.warn('[ClaudeReviewer] No API key found - set ANTHROPIC_API_KEY');
    }
  }
  
  protected async callModel(prompt: string): Promise<string> {
    try {
      const model = anthropic(this.model);
      const { text } = await generateText({
        model,
        prompt,
        maxRetries: 2,
      });
      
      return text;
    } catch (error) {
      console.error('[ClaudeReviewer] API call failed:', error);
      throw new Error(`Claude API error: ${error}`);
    }
  }
  
  async isAvailable(): Promise<boolean> {
    return !!this.apiKey;
  }
}

