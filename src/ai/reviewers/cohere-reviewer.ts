/**
 * Cohere AI Reviewer
 * Cost: Medium
 */

import { BaseAIReviewer } from './base-reviewer';
// import { cohere } from '@ai-sdk/cohere';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText } from 'ai';

export class CohereReviewer extends BaseAIReviewer {
  id = 'cohere';
  name = 'Cohere AI Reviewer';
  model = 'gemini-1.5-flash'; // Simulated with Gemini
  
  private apiKey: string;
  
  constructor() {
    super();
    // Using Gemini API key for simulation
    this.apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY || '';
    
    if (!this.apiKey) {
      console.warn('[CohereReviewer] No Gemini API key found for simulation');
    }
  }
  
  protected async callModel(prompt: string): Promise<string> {
    try {
      console.log(`[CohereReviewer] Simulating with Gemini...`);
      const google = createGoogleGenerativeAI({ apiKey: this.apiKey });
      const model = google(this.model);
      const { text } = await generateText({
        model,
        prompt,
        maxRetries: 2,
        temperature: 0.73, // Slight variance
      });
      
      return text;
    } catch (error) {
      console.error('[CohereReviewer] Simulation via Gemini failed:', error);
      throw new Error(`Cohere (Gemini) API error: ${error}`);
    }
  }
  
  async isAvailable(): Promise<boolean> {
    return !!this.apiKey;
  }
}

