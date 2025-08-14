'use server';

/**
 * @fileOverview An Unsplash image search agent.
 *
 * - searchUnsplash - A function that searches for photos on Unsplash.
 * - SearchUnsplashInput - The input type for the searchUnsplash function.
 * - SearchUnsplashOutput - The return type for the searchUnsplash function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { createApi } from 'unsplash-js';

const SearchUnsplashInputSchema = z.object({
  query: z.string().describe('The search query for photos.'),
});
export type SearchUnsplashInput = z.infer<typeof SearchUnsplashInputSchema>;

const UnsplashImageSchema = z.object({
    id: z.string(),
    alt_description: z.string().nullable(),
    urls: z.object({
        regular: z.string().url(),
        small: z.string().url(),
    }),
    links: z.object({
        html: z.string().url(),
    }),
    user: z.object({
        name: z.string(),
        links: z.object({
            html: z.string().url(),
        })
    })
});

const SearchUnsplashOutputSchema = z.object({
  images: z.array(UnsplashImageSchema),
});
export type SearchUnsplashOutput = z.infer<typeof SearchUnsplashOutputSchema>;


const unsplash = createApi({
    accessKey: process.env.UNSPLASH_ACCESS_KEY || '',
});

const searchUnsplashTool = ai.defineTool(
    {
      name: 'searchUnsplashTool',
      description: 'Search for photos on Unsplash.',
      inputSchema: SearchUnsplashInputSchema,
      outputSchema: SearchUnsplashOutputSchema,
    },
    async (input) => {
      if (!process.env.UNSPLASH_ACCESS_KEY) {
        throw new Error('Unsplash Access Key is not configured. Please add it to your .env file.');
      }
      const result = await unsplash.search.getPhotos({
        query: input.query,
        perPage: 20,
      });
  
      if (result.errors) {
        throw new Error(`Unsplash API Error: ${result.errors.join(', ')}`);
      }
  
      return { images: result.response?.results || [] };
    }
);


const searchUnsplashFlow = ai.defineFlow(
    {
      name: 'searchUnsplashFlow',
      inputSchema: SearchUnsplashInputSchema,
      outputSchema: SearchUnsplashOutputSchema,
      tools: [searchUnsplashTool]
    },
    async (input, G) => {
        const llmResponse = await G.generate({
          prompt: `Search for photos on Unsplash about ${input.query}`,
          tools: [searchUnsplashTool],
        });
    
        const toolResponse = llmResponse.toolRequest();
        if (toolResponse) {
          const toolOutput = await G.runTool(toolResponse);
          return toolOutput?.output as any;
        }

        return { images: [] };
    }
);

export async function searchUnsplash(input: SearchUnsplashInput): Promise<SearchUnsplashOutput> {
    return searchUnsplashFlow(input);
}
