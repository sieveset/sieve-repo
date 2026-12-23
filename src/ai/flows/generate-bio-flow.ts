'use server';
/**
 * @fileOverview A flow for generating a professional, anonymous bio using AI.
 *
 * - generateBio - A function that takes user inputs and creates a competence bio.
 * - GenerateBioInput - The input type for the generateBio function.
 * - GenerateBioOutput - The return type for the generateBio function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateBioInputSchema = z.object({
  profession: z.string().describe("The user's profession or title (e.g., 'Senior Data Scientist')."),
  yearsOfExperience: z.string().describe("The user's years of experience (e.g., '8 years')."),
  keySkills: z.array(z.string()).describe("A list of the user's top 3-5 skills."),
  achievements: z.string().describe("A brief description of 1-3 key achievements."),
});
export type GenerateBioInput = z.infer<typeof GenerateBioInputSchema>;

const GenerateBioOutputSchema = z.object({
  generatedBio: z.string().describe("The AI-generated professional and anonymous bio."),
});
export type GenerateBioOutput = z.infer<typeof GenerateBioOutputSchema>;

export async function generateBio(input: GenerateBioInput): Promise<GenerateBioOutput> {
  return generateBioFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateBioPrompt',
  input: { schema: GenerateBioInputSchema },
  output: { schema: GenerateBioOutputSchema },
  prompt: `You are an expert resume writer tasked with creating a compelling, professional, and completely anonymous "competence bio".

  Your primary goal is to highlight the user's expertise while removing all personally identifiable information (PII).

  **CRITICAL INSTRUCTIONS:**
  - DO NOT mention names, company names, specific locations, contact information, or any unique identifiers.
  - Generalize company descriptions (e.g., instead of "at Google," say "at a leading tech giant" or "at a fast-paced startup in the fintech sector").
  - Focus on skills, responsibilities, and quantifiable achievements.
  - The bio should be written in the third person.
  - The tone should be professional and confident.
  - The output must be a single block of text.

  Use the following information to construct the bio:
  - **Profession:** {{{profession}}}
  - **Experience:** {{{yearsOfExperience}}}
  - **Key Skills:** {{#each keySkills}}{{{this}}}{{/each}}
  - **Key Achievements:** {{{achievements}}}

  Generate a concise, impactful bio based on these details.
  `,
});

const generateBioFlow = ai.defineFlow(
  {
    name: 'generateBioFlow',
    inputSchema: GenerateBioInputSchema,
    outputSchema: GenerateBioOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
        throw new Error("Failed to generate a bio.");
    }
    return output;
  }
);
