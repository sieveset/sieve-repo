
/**
 * Google Gemini AI Reviewer
 * Cost: Free tier available (1500 requests/day)
 */

import { BaseAIReviewer } from './base-reviewer';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';

export class GeminiReviewer extends BaseAIReviewer {
  id = 'gemini';
  name = 'Gemini AI Reviewer';
  model = 'gemini-1.5-flash';
  
  private apiKey: string;
  
  constructor() {
    super();
    this.apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY || '';
    
    if (!this.apiKey) {
      console.warn('[GeminiReviewer] No API key found - set GEMINI_API_KEY');
    }
  }
  
  protected async callModel(prompt: string): Promise<string> {
    try {
      const google = createGoogleGenerativeAI({ apiKey: this.apiKey });
      const model = google(this.model);
      const { text } = await generateText({
        model,
        prompt,
        maxRetries: 2,
      });
      
      return text;
    } catch (error) {
      console.error('[GeminiReviewer] API call failed:', error);
      throw new Error(`Gemini API error: ${error}`);
    }
  }
  
  async isAvailable(): Promise<boolean> {
    return !!this.apiKey;
  }
}
