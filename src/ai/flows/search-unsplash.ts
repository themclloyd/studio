'use server';

/**
 * @fileOverview An Unsplash image search agent.
 *
 * - searchUnsplash - A function that searches for photos on Unsplash.
 * - SearchUnsplashInput - The input type for the searchUnsplash function.
 * - SearchUnsplashOutput - The return type for the searchUnsplash function.
 */

import { z } from 'zod';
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

export async function searchUnsplash(input: SearchUnsplashInput): Promise<SearchUnsplashOutput> {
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
