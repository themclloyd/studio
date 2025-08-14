// @/app/actions.ts
'use server';

import { suggestColorPalette, SuggestColorPaletteInput } from '@/ai/flows/suggest-color-palette';
import { z } from 'zod';

const inputSchema = z.object({
  theme: z.string().min(3, "Theme must be at least 3 characters long."),
});

export async function suggestColorPaletteAction(prevState: any, formData: FormData) {
  const validatedFields = inputSchema.safeParse({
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
