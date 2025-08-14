// @/components/canvas-flow/ColorPaletteSuggester.tsx
'use client';

import { useContext, useEffect, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { suggestColorPaletteAction } from '@/app/actions';
import { CanvasContext } from './CanvasProvider';

const initialState = {
  message: '',
  palette: [],
  errors: {},
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
      Suggest Palette
    </Button>
  );
}

export function ColorPaletteSuggester() {
  const [state, formAction] = useActionState(suggestColorPaletteAction, initialState);
  const { toast } = useToast();
  const { updateElement, getSelectedElements, setBackground } = useContext(CanvasContext);

  useEffect(() => {
    if (state.message === 'success' && state.palette.length > 0) {
      toast({
        title: 'Palette Suggested!',
        description: 'A new color palette has been generated.',
      });
    } else if (state.message && state.message !== 'success') {
      toast({
        title: 'Error',
        description: state.message,
        variant: 'destructive',
      });
    }
  }, [state, toast]);

  const applyColor = (color: string) => {
    const selectedElements = getSelectedElements();
    if (selectedElements.length > 0) {
      selectedElements.forEach(element => {
        const newBackground = { ...element.data.background, type: 'solid' as const, value: color };
        updateElement(element.id, { data: { ...element.data, background: newBackground } });
      });
    } else {
      setBackground({type: 'solid', value: color, gradient: {angle: 90, colors: [{color, stop:0}, {color:'#000000', stop:100}]}});
    }
    toast({ description: `Color ${color} applied.` });
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          <Sparkles className="mr-2 h-4 w-4" />
          AI Colors
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <form action={formAction}>
          <DialogHeader>
            <DialogTitle>AI Color Palette Suggester</DialogTitle>
            <DialogDescription>
              Describe a theme or mood, and let AI suggest a beautiful color palette for your design.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="theme" className="text-right">
                Theme
              </Label>
              <Input id="theme" name="theme" defaultValue="Vibrant sunset" className="col-span-3" />
            </div>
            {state.errors?.theme && <p className="col-span-4 text-sm text-red-500 text-right">{state.errors.theme[0]}</p>}
          </div>
          {state.palette.length > 0 && (
            <div className="mb-4">
              <Label>Suggested Palette</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {state.palette.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => applyColor(color)}
                    className="h-10 w-10 rounded-full border-2 border-border transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    style={{ backgroundColor: color }}
                    aria-label={`Apply color ${color}`}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">Click a color to apply it to the selected element or canvas background.</p>
            </div>
          )}
          <DialogFooter>
            <SubmitButton />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
