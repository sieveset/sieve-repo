/**
 * Mistral AI Reviewer
 * Cost: Low to Medium
 */

import { BaseAIReviewer } from './base-reviewer';
// import { mistral } from '@ai-sdk/mistral';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';

export class MistralReviewer extends BaseAIReviewer {
  id = 'mistral';
  name = 'Mistral AI Reviewer';
  model = 'gemini-1.5-flash'; // Simulated with Gemini
  
  private apiKey: string;
  
  constructor() {
    super();
    // Using Gemini API key for simulation
    this.apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY || '';
    
    if (!this.apiKey) {
      console.warn('[MistralReviewer] No Gemini API key found for simulation');
    }
  }
  
  protected async callModel(prompt: string): Promise<string> {
    try {
      console.log(`[MistralReviewer] Simulating with Gemini...`);
      const google = createGoogleGenerativeAI({ apiKey: this.apiKey });
      const model = google(this.model);
      const { text } = await generateText({
        model,
        prompt,
        maxRetries: 2,
        temperature: 0.72, // Slight variance
      });
      
      return text;
    } catch (error) {
      console.error('[MistralReviewer] Simulation via Gemini failed:', error);
      throw new Error(`Mistral (Gemini) API error: ${error}`);
    }
  }
  
  async isAvailable(): Promise<boolean> {
    return !!this.apiKey;
  }
}

