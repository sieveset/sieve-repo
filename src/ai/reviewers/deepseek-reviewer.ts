
/**
 * DeepSeek AI Reviewer (Simulated with Gemini)
 */

import { BaseAIReviewer } from './base-reviewer';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';

export class DeepSeekReviewer extends BaseAIReviewer {
  id = 'deepseek';
  name = 'DeepSeek AI Reviewer';
  model = 'gemini-1.5-flash'; // Using Gemini as fallback

  private geminiApiKey: string;

  constructor() {
    super();
    this.geminiApiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY || '';

    if (!this.geminiApiKey) {
      console.warn('[DeepSeekReviewer] No Gemini API key found for simulation');
    }
  }

  protected async callModel(prompt: string): Promise<string> {
    try {
      console.log(`[DeepSeekReviewer] Simulating with Gemini...`);
      const google = createGoogleGenerativeAI({ apiKey: this.geminiApiKey });
      const model = google(this.model);
      const { text } = await generateText({
        model,
        prompt,
        maxRetries: 2,
        temperature: 0.75, // Slightly different temperature
      });

      return text;
    } catch (error) {
      console.error('[DeepSeekReviewer] Simulation via Gemini failed:', error);
      throw new Error(`DeepSeek (Gemini) API error: ${error}`);
    }
  }

  async isAvailable(): Promise<boolean> {
    return !!this.geminiApiKey;
  }
}
