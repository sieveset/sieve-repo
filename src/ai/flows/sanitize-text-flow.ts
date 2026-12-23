'use server';
/**
 * @fileOverview A flow for detecting and flagging Personally Identifiable Information (PII) in a block of text.
 *
 * - sanitizeText - A function that checks for PII and returns any findings.
 * - SanitizeTextInput - The input type for the sanitizeText function.
 * - SanitizeTextOutput - The return type for the sanitizeText function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SanitizeTextInputSchema = z.object({
  text: z.string().describe("The block of text to be scanned for PII."),
});
export type SanitizeTextInput = z.infer<typeof SanitizeTextInputSchema>;

const SanitizeTextOutputSchema = z.object({
  isClean: z.boolean().describe("True if no PII was found, false otherwise."),
  findings: z.array(z.string()).describe("A list of PII instances found in the text. This will be empty if isClean is true."),
});
export type SanitizeTextOutput = z.infer<typeof SanitizeTextOutputSchema>;

export async function sanitizeText(input: SanitizeTextInput): Promise<SanitizeTextOutput> {
  return sanitizeTextFlow(input);
}

const prompt = ai.definePrompt({
  name: 'sanitizeTextPrompt',
  input: { schema: SanitizeTextInputSchema },
  output: { schema: SanitizeTextOutputSchema },
  prompt: `You are a PII detection expert. Analyze the following text and identify any Personally Identifiable Information.

  PII includes, but is not limited to:
  - Names of people
  - Email addresses
  - Phone numbers
  - Physical addresses or specific locations (cities, states)
  - Links to personal websites or social media profiles

  If you find any PII, set 'isClean' to false and list each piece of identified information in the 'findings' array.
  If the text is completely free of PII, set 'isClean' to true and leave 'findings' as an empty array.

  Text to analyze:
  "{{{text}}}"
  `,
});

const sanitizeTextFlow = ai.defineFlow(
  {
    name: 'sanitizeTextFlow',
    inputSchema: SanitizeTextInputSchema,
    outputSchema: SanitizeTextOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
        throw new Error("Failed to process text for sanitization.");
    }
    return output;
  }
);
