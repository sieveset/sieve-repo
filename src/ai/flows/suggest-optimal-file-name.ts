'use server';
/**
 * @fileOverview A flow for suggesting an optimal file name based on the file's content.
 *
 * - suggestOptimalFileName - A function that suggests an optimal file name.
 * - SuggestOptimalFileNameInput - The input type for the suggestOptimalFileName function.
 * - SuggestOptimalFileNameOutput - The return type for the suggestOptimalFileName function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const SuggestOptimalFileNameInputSchema = z.object({
  fileDataUri: z
    .string()
    .describe(
      "The file's data, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  fileType: z.string().describe('The type of the file (e.g., document, image, audio).'),
});
export type SuggestOptimalFileNameInput = z.infer<typeof SuggestOptimalFileNameInputSchema>;

const SuggestOptimalFileNameOutputSchema = z.object({
  optimalFileName: z.string().describe('The suggested optimal file name based on the content.'),
});
export type SuggestOptimalFileNameOutput = z.infer<typeof SuggestOptimalFileNameOutputSchema>;

export async function suggestOptimalFileName(input: SuggestOptimalFileNameInput): Promise<SuggestOptimalFileNameOutput> {
  return suggestOptimalFileNameFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestOptimalFileNamePrompt',
  input: { schema: SuggestOptimalFileNameInputSchema },
  output: { schema: SuggestOptimalFileNameOutputSchema },
  prompt: `You are an expert file naming assistant. You will suggest an optimal file name based on the file's content and type.

  The file type is: {{{fileType}}}
  The file content is: {{media url=fileDataUri}}

  Suggest a file name that is descriptive, concise, and appropriate for the file's content and type.
  The file name should not include the file extension.
  Just return the filename. Do not include any other text in your response.
  `,
});

const suggestOptimalFileNameFlow = ai.defineFlow(
  {
    name: 'suggestOptimalFileNameFlow',
    inputSchema: SuggestOptimalFileNameInputSchema,
    outputSchema: SuggestOptimalFileNameOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error('Failed to suggest an optimal file name.');
    }
    return output;
  }
);
