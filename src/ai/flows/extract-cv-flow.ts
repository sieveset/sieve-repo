
'use server';
/**
 * @fileOverview A flow for extracting structured data from a CV or resume and sanitizing it.
 *
 * - extractCv - A function that handles the CV extraction and sanitization process.
 * - ExtractCvInput - The input type for the extractCv function.
 * - ExtractCvOutput - The return type for the extractCv function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const ExtractCvInputSchema = z.object({
  cvDataUri: z
    .string()
    .describe(
      "A user's CV or resume, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ExtractCvInput = z.infer<typeof ExtractCvInputSchema>;

const WorkExperienceSchema = z.object({
    title: z.string().describe("The job title."),
    company: z.string().describe("The name of the company."),
    startDate: z.string().describe("The start date of employment."),
    endDate: z.string().describe("The end date of employment (or 'Present')."),
    responsibilities: z.array(z.string()).describe("A list of key responsibilities and achievements.")
});
export type WorkExperience = z.infer<typeof WorkExperienceSchema>;

const SanitizedWorkExperienceSchema = z.object({
    title: z.string().describe("The job title."),
    company: z.string().describe("A sanitized, generic description of the company (e.g., 'a large technology corporation')."),
    startDate: z.string().describe("The start date of employment."),
    endDate: z.string().describe("The end date of employment (or 'Present')."),
    responsibilities: z.array(z.string()).describe("A list of key responsibilities and achievements with any PII redacted.")
});

const EducationSchema = z.object({
    school: z.string().describe("The name of the educational institution."),
    degree: z.string().describe("The degree obtained."),
    fieldOfStudy: z.string().describe("The field of study."),
    endDate: z.string().describe("The graduation year or end date.")
});
export type Education = z.infer<typeof EducationSchema>;

const SanitizedEducationSchema = z.object({
    school: z.string().describe("A sanitized, generic description of the educational institution (e.g., 'a top-tier private research university')."),
    degree: z.string().describe("The degree obtained."),
    fieldOfStudy: z.string().describe("The field of study."),
    endDate: z.string().describe("The graduation year or end date.")
});


const ExtractCvOutputSchema = z.object({
  // Original extractd data
  name: z.string().describe("The full name of the candidate."),
  title: z.string().optional().describe("The candidate's most recent or current job title."),
  summary: z.string().describe("A brief professional summary of the candidate."),
  workExperience: z.array(WorkExperienceSchema).describe("The candidate's work experience."),
  education: z.array(EducationSchema).describe("The candidate's educational background."),
  skills: z.array(z.string()).describe("A list of the candidate's skills."),

  // Sanitized data for anonymous review
  sanitizedSummary: z.string().describe("A sanitized version of the summary with all PII removed."),
  sanitizedWorkExperience: z.array(SanitizedWorkExperienceSchema).describe("A sanitized version of the candidate's work experience."),
  sanitizedEducation: z.array(SanitizedEducationSchema).describe("A sanitized version of the candidate's educational background.")
});
export type ExtractCvOutput = z.infer<typeof ExtractCvOutputSchema>;

export async function extractCv(input: ExtractCvInput): Promise<ExtractCvOutput> {
  return extractCvFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractCvPrompt',
  input: { schema: ExtractCvInputSchema },
  output: { schema: ExtractCvOutputSchema },
  prompt: `You are an expert HR assistant specializing in parsing resumes and ensuring anonymity for fair reviews.

  CV Document: {{media url=cvDataUri}}

  Your task is two-fold:

  1.  **Extract Structured Data:** Parse the CV and extract the candidate's full name, most recent job title, professional summary, a structured list of their work experience (including title, company, dates, and responsibilities), a structured list of their education (including school, degree, field of study, and dates), and a list of skills.

  2.  **Sanitize for Anonymity:** Create sanitized versions of the summary, work experience, and education history. In these sanitized versions, you must redact all Personally Identifiable Information (PII).
      *   Replace specific company names with generic descriptions (e.g., "Software Engineer at Google" becomes "Software Engineer at a large technology corporation").
      *   Replace specific university names with generic descriptions (e.g., "M.S. from Stanford University" becomes "M.S. from a top-tier private research university").
      *   Remove any names, contact details (emails, phone numbers), or links to personal sites from all text fields.

  Return both the original extracted data and the sanitized versions in the structured output format.`,
});

const extractCvFlow = ai.defineFlow(
  {
    name: 'extractCvFlow',
    inputSchema: ExtractCvInputSchema,
    outputSchema: ExtractCvOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
        throw new Error("Failed to extract or sanitize CV information.");
    }
    return output;
  }
);
