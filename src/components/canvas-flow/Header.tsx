// @/components/canvas-flow/Header.tsx
'use client';

import { PenTool, Undo, Redo, Download, Share2, PanelLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ColorPaletteSuggester } from './ColorPaletteSuggester';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { PropertiesPanel } from './PropertiesPanel';
import { CanvasContext } from './CanvasProvider';
import { useContext } from 'react';
import html2canvas from 'html2canvas';

export function Header() {
  const { undo, redo, canUndo, canRedo } = useContext(CanvasContext);
  
  const handleExport = () => {
    const canvasElement = document.getElementById('canvas');
    if (canvasElement) {
      html2canvas(canvasElement, {
        backgroundColor: null, // Use transparent background
        logging: false,
        useCORS: true,
      }).then((canvas) => {
        const link = document.createElement('a');
        link.download = 'canvas-design.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
      });
    }
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-4 sm:px-6 z-10 shadow-sm">
      <div className="flex items-center gap-2 sm:gap-4">
        <div className="flex items-center gap-2 text-primary font-bold">
          <PenTool className="h-6 w-6" />
          <h1 className="text-xl">CanvasFlow</h1>
        </div>
        <div className="hidden md:flex items-center gap-1">
          <Separator orientation="vertical" className="h-8" />
          <Button variant="ghost" size="icon" onClick={undo} disabled={!canUndo}>
            <Undo className="h-4 w-4" />
            <span className="sr-only">Undo</span>
          </Button>
          <Button variant="ghost" size="icon" onClick={redo} disabled={!canRedo}>
            <Redo className="h-4 w-4" />
            <span className="sr-only">Redo</span>
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ColorPaletteSuggester />
        <Button variant="ghost" className="hidden sm:inline-flex">
          <Share2 className="mr-2 h-4 w-4" />
          Share
        </Button>
        <Button onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" />
          Export
        </Button>
        <div className="lg:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon">
                <PanelLeft className="h-5 w-5" />
                <span className="sr-only">Toggle properties panel</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 p-0">
               <PropertiesPanel />
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
