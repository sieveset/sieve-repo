
import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';
import {openAI} from 'genkitx-openai';
import OpenAI from 'openai';
import fs from 'fs';
import path from 'path';

// DeepSeek client (uses OpenAI-compatible API)
const deepseekClient = process.env.DEEPSEEK_API_KEY ? new OpenAI({
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: 'https://api.deepseek.com/v1',
}) : null;

// Mistral client (uses OpenAI-compatible API)
const mistralClient = process.env.MISTRAL_API_KEY ? new OpenAI({
    apiKey: process.env.MISTRAL_API_KEY,
    baseURL: 'https://api.mistral.ai/v1',
}) : null;

// Cohere client (uses OpenAI-compatible API)
const cohereClient = process.env.COHERE_API_KEY ? new OpenAI({
    apiKey: process.env.COHERE_API_KEY,
    baseURL: 'https://api.cohere.ai/v1',
}) : null;


// Disable Genkit Reflection Server in production to prevent filesystem errors
// Setting GENKIT_ENV to 'prod' prevents the reflection server from starting,
// which avoids the "Error writing runtime file" error in restricted environments.
const isProduction = process.env.NODE_ENV === 'production';
const hasPackageJson = fs.existsSync(path.resolve(process.cwd(), 'package.json'));

if ((isProduction || !hasPackageJson) && !process.env.GENKIT_ENV) {
    process.env.GENKIT_ENV = 'prod';
}

// Create a dynamic list of plugins based on available API keys
const plugins: any[] = [];

if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    plugins.push(googleAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY }));
} else {
    console.warn('[Genkit] GOOGLE_GENERATIVE_AI_API_KEY not found. Google AI plugin disabled.');
}

if (process.env.OPENAI_API_KEY) {
    plugins.push(openAI({ apiKey: process.env.OPENAI_API_KEY }));
} else {
    console.warn('[Genkit] OPENAI_API_KEY not found. OpenAI plugin disabled.');
}

// Create the genkit instance
export const ai = genkit({
  plugins: plugins,
  model: 'googleai/gemini-1.5-flash',
});

// Register custom models directly after genkit initialization
// DeepSeek Model (Simulated with Gemini if key missing)
ai.defineModel(
    { name: 'deepseek/deepseek-chat', apiVersion: 'v2' },
    async (request) => {
        if (deepseekClient) {
            const response = await deepseekClient.chat.completions.create({
                model: 'deepseek-chat',
                messages: request.messages.map((msg: any) => ({
                    role: msg.role,
                    content: msg.content,
                })),
                temperature: request.config?.temperature ?? 0.7,
                max_tokens: request.config?.maxOutputTokens,
            });
            
            return {
                candidates: response.choices.map((choice) => ({
                    message: {
                        role: 'model',
                        content: [{ text: choice.message?.content || '' }],
                    },
                    finishReason: 'stop',
                    index: choice.index,
                })),
            };
        } else {
            console.log('[Genkit] DeepSeek API key missing. Simulating DeepSeek with Gemini.');
            const result = await ai.generate({
                model: 'googleai/gemini-1.5-flash',
                messages: request.messages,
                config: {
                    temperature: (request.config?.temperature ?? 0.7) + 0.01, // Slight variance
                }
            });
            return { candidates: (result as any).candidates };
        }
    }
);

// Mistral Model (Simulated with Gemini if key missing)
ai.defineModel(
    { name: 'mistral/mistral-small-latest', apiVersion: 'v2' },
    async (request) => {
        if (mistralClient) {
            const response = await mistralClient.chat.completions.create({
                model: 'mistral-small-latest',
                messages: request.messages.map((msg: any) => ({
                    role: msg.role,
                    content: msg.content,
                })),
                temperature: request.config?.temperature ?? 0.7,
                max_tokens: request.config?.maxOutputTokens,
            });
            
            return {
                candidates: response.choices.map((choice) => ({
                    message: {
                        role: 'model',
                        content: [{ text: choice.message?.content || '' }],
                    },
                    finishReason: 'stop',
                    index: choice.index,
                })),
            };
        } else {
            console.log('[Genkit] Mistral API key missing. Simulating Mistral with Gemini.');
            const result = await ai.generate({
                model: 'googleai/gemini-1.5-flash',
                messages: request.messages,
                config: {
                    temperature: (request.config?.temperature ?? 0.7) + 0.02, // Slight variance
                }
            });
            return { candidates: (result as any).candidates };
        }
    }
);

// Cohere Model (Simulated with Gemini if key missing)
ai.defineModel(
    { name: 'cohere/command-r-plus', apiVersion: 'v2' },
    async (request) => {
        if (cohereClient) {
            const response = await cohereClient.chat.completions.create({
                model: 'command-r-plus',
                messages: request.messages.map((msg: any) => ({
                    role: msg.role,
                    content: msg.content,
                })),
                temperature: request.config?.temperature ?? 0.7,
                max_tokens: request.config?.maxOutputTokens,
            });
            
            return {
                candidates: response.choices.map((choice) => ({
                    message: {
                        role: 'model',
                        content: [{ text: choice.message?.content || '' }],
                    },
                    finishReason: 'stop',
                    index: choice.index,
                })),
            };
        } else {
            console.log('[Genkit] Cohere API key missing. Simulating Cohere with Gemini.');
            const result = await ai.generate({
                model: 'googleai/gemini-1.5-flash',
                messages: request.messages,
                config: {
                    temperature: (request.config?.temperature ?? 0.7) + 0.03, // Slight variance
                }
            });
            return { candidates: (result as any).candidates };
        }
    }
);
