// @/components/canvas-flow/ImageGenerator.tsx
'use client';

import { useContext, useEffect, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { generateImageAction } from '@/app/actions';
import { CanvasContext } from './CanvasProvider';
import Image from 'next/image';

const initialState = {
  message: '',
  image: null,
  errors: {},
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
      Generate Image
    </Button>
  );
}

export function ImageGenerator() {
  const [state, formAction] = useActionState(generateImageAction, initialState);
  const { toast } = useToast();
  const { addElement } = useContext(CanvasContext);

  useEffect(() => {
    if (state.message && state.message !== 'success') {
      toast({
        title: 'Error',
        description: state.message,
        variant: 'destructive',
      });
    }
  }, [state, toast]);

  const handleAddImage = () => {
    if (state.image) {
      addElement('image', { src: state.image });
      toast({ description: 'AI generated image added to canvas.' });
    }
  };

  return (
    <div className="p-4 space-y-4">
      <form action={formAction} className="space-y-4">
        <div className="space-y-2">
            <Label htmlFor="prompt">Prompt</Label>
            <Input id="prompt" name="prompt" placeholder="A synthwave style sunset..." />
            {state.errors?.prompt && <p className="text-sm text-red-500">{state.errors.prompt[0]}</p>}
        </div>
        <SubmitButton />
      </form>
        
      {state.image && (
        <div className="space-y-4">
            <p className="text-sm font-medium text-center">Generated Image:</p>
            <div className='relative aspect-square w-full overflow-hidden rounded-md border'>
                 <Image src={state.image} alt="AI generated image" layout='fill' objectFit='contain' />
            </div>
            <Button onClick={handleAddImage} className="w-full" variant="secondary">
                Add to Canvas
            </Button>
        </div>
      )}
    </div>
  );
}
