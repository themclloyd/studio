// @/app/actions.ts
'use server';

import { suggestColorPalette, SuggestColorPaletteInput } from '@/ai/flows/suggest-color-palette';
import { searchUnsplash, SearchUnsplashInput } from '@/ai/flows/search-unsplash';
import { generateImage, GenerateImageInput } from '@/ai/flows/generate-image';
import { z } from 'zod';

const suggestPaletteSchema = z.object({
  theme: z.string().min(3, "Theme must be at least 3 characters long."),
});

export async function suggestColorPaletteAction(prevState: any, formData: FormData) {
  const validatedFields = suggestPaletteSchema.safeParse({
    theme: formData.get('theme'),
  });

  if (!validatedFields.success) {
    return {
      message: 'Invalid input.',
      errors: validatedFields.error.flatten().fieldErrors,
      palette: [],
    };
  }

  try {
    const result = await suggestColorPalette({ theme: validatedFields.data.theme });
    if (result.palette) {
      return { message: 'success', palette: result.palette, errors: {} };
    }
    return { message: 'Failed to get palette.', palette: [], errors: {} };
  } catch (error) {
    console.error(error);
    return { message: 'An error occurred on the server.', palette: [], errors: {} };
  }
}

const searchPhotosSchema = z.object({
  query: z.string().min(1, "Search query cannot be empty."),
});

export async function searchPhotosAction(query: string) {
    const validatedFields = searchPhotosSchema.safeParse({ query });
    if (!validatedFields.success) {
        return { message: 'Invalid search query.', images: [] };
    }
    try {
        const result = await searchUnsplash({ query: validatedFields.data.query });
        return { message: 'success', images: result.images };
    } catch (error: any) {
        console.error(error);
        return { message: error.message || 'An error occurred on the server.', images: [] };
    }
}

const generateImageSchema = z.object({
  prompt: z.string().min(3, "Prompt must be at least 3 characters long."),
});

export async function generateImageAction(prevState: any, formData: FormData) {
    const validatedFields = generateImageSchema.safeParse({
        prompt: formData.get('prompt'),
    });

    if (!validatedFields.success) {
        return {
            message: 'Invalid input.',
            errors: validatedFields.error.flatten().fieldErrors,
            image: null,
        };
    }

    try {
        const result = await generateImage({ prompt: validatedFields.data.prompt });
        if (result.image) {
            return { message: 'success', image: result.image, errors: {} };
        }
        return { message: 'Failed to generate image.', image: null, errors: {} };
    } catch (error: any) {
        console.error(error);
        return { message: error.message || 'An error occurred on the server.', image: null, errors: {} };
    }
}
