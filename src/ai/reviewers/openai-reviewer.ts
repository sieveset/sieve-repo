/**
 * OpenAI GPT-4o-mini Reviewer
 * Cost: Low ($0.15/$0.60 per 1M tokens)
 */

import { BaseAIReviewer } from './base-reviewer';
import { openai } from '@ai-sdk/openai';
import { generateText } from 'ai';

export class OpenAIReviewer extends BaseAIReviewer {
  id = 'openai';
  name = 'OpenAI Reviewer';
  model = 'gpt-4o-mini';
  
  private apiKey: string;
  
  constructor() {
    super();
    this.apiKey = process.env.OPENAI_API_KEY || '';
    
    if (!this.apiKey) {
      console.warn('[OpenAIReviewer] No API key found - set OPENAI_API_KEY');
    }
  }
  
  protected async callModel(prompt: string): Promise<string> {
    try {
      const model = openai(this.model);
      const { text } = await generateText({
        model,
        prompt,
        maxRetries: 2,
      });
      
      return text;
    } catch (error) {
      console.error('[OpenAIReviewer] API call failed:', error);
      throw new Error(`OpenAI API error: ${error}`);
    }
  }
  
  async isAvailable(): Promise<boolean> {
    return !!this.apiKey;
  }
}

