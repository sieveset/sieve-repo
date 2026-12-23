'use server';
/**
 * @fileOverview A flow for extracting and sanitizing text from a cover letter.
 *
 * - extractCoverLetter - A function that handles the cover letter extraction and sanitization.
 * - ExtractCoverLetterInput - The input type for the extractCoverLetter function.
 * - ExtractCoverLetterOutput - The return type for the extractCoverLetter function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ExtractCoverLetterInputSchema = z.object({
  coverLetterDataUri: z
    .string()
    .describe(
      "A user's cover letter document, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ExtractCoverLetterInput = z.infer<typeof ExtractCoverLetterInputSchema>;

const ExtractCoverLetterOutputSchema = z.object({
  sanitizedText: z.string().describe("The extracted text from the cover letter with all personally identifiable information (PII) removed."),
});
export type ExtractCoverLetterOutput = z.infer<typeof ExtractCoverLetterOutputSchema>;

export async function extractCoverLetter(input: ExtractCoverLetterInput): Promise<ExtractCoverLetterOutput> {
  return extractCoverLetterFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractCoverLetterPrompt',
  input: { schema: ExtractCoverLetterInputSchema },
  output: { schema: ExtractCoverLetterOutputSchema },
  prompt: `You are an expert HR assistant specializing in parsing documents for professional content. Extract the full text from the provided document.

  Your primary task is to sanitize the extracted text by removing all personally identifiable information (PII). This includes, but is not limited to:
  - Full names or any part of a name that could identify a person.
  - Physical addresses, cities, states, zip codes, or any location-based information.
  - Phone numbers.
  - Email addresses.
  - Links to personal websites or social media profiles (e.g., LinkedIn, GitHub).

  Return only the sanitized text, focusing on the professional experience, skills, and qualifications. The output should be a clean block of text ready for a competence bio.

  Document: {{media url=coverLetterDataUri}}`,
});

const extractCoverLetterFlow = ai.defineFlow(
  {
    name: 'extractCoverLetterFlow',
    inputSchema: ExtractCoverLetterInputSchema,
    outputSchema: ExtractCoverLetterOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
        throw new Error("Failed to extract or sanitize cover letter information.");
    }
    return output;
  }
);
