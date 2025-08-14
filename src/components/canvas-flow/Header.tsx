// @/components/canvas-flow/Header.tsx
'use client';

import { PenTool, Undo, Redo, Download, Share2, PanelLeft, Plus, Minus, ZoomIn, ZoomOut } from 'lucide-react';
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
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Input } from '../ui/input';

const ZoomControls = () => {
    const { zoom, setZoom, zoomIn, zoomOut } = useContext(CanvasContext);
    return (
        <div className='hidden md:flex items-center gap-2 bg-secondary rounded-lg p-1'>
            <Button variant="ghost" size="icon" className='h-8 w-8' onClick={zoomOut}><ZoomOut className='h-4 w-4'/></Button>
            <Button variant="ghost" className='h-8 px-2 w-20' onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</Button>
            <Button variant="ghost" size="icon" className='h-8 w-8' onClick={zoomIn}><ZoomIn className='h-4 w-4'/></Button>
        </div>
    )
}

export function Header() {
  const { undo, redo, canUndo, canRedo, canvasSize, setCanvasSize } = useContext(CanvasContext);
  
  const handleExport = () => {
    const canvasElement = document.getElementById('canvas');
    if (canvasElement) {
      html2canvas(canvasElement, {
        backgroundColor: null,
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
    <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-4 sm:px-6 z-10">
      <div className="flex items-center gap-2 sm:gap-4">
        <div className="flex items-center gap-2 text-primary-foreground font-bold">
          <div className='p-2 bg-primary rounded-lg'>
            <PenTool className="h-5 w-5" />
          </div>
          <div className='hidden md:flex flex-col'>
            <h1 className="text-sm font-bold">CanvasFlow</h1>
            <p className='text-xs font-light text-muted-foreground'>Untitled Design</p>
          </div>
        </div>
        <Separator orientation="vertical" className="h-8 mx-2" />
        <div className="hidden md:flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={undo} disabled={!canUndo}>
            <Undo className="h-4 w-4" />
            <span className="sr-only">Undo</span>
          </Button>
          <Button variant="ghost" size="icon" onClick={redo} disabled={!canRedo}>
            <Redo className="h-4 w-4" />
            <span className="sr-only">Redo</span>
          </Button>
        </div>
         <div className='hidden md:flex items-center gap-2 text-sm'>
            <Input 
                type="number" 
                className="w-20 h-9" 
                value={canvasSize.width} 
                onChange={(e) => setCanvasSize({ ...canvasSize, width: parseInt(e.target.value) || 0 })}
                aria-label="Canvas Width"
            />
            <span>x</span>
            <Input 
                type="number" 
                className="w-20 h-9" 
                value={canvasSize.height}
                onChange={(e) => setCanvasSize({ ...canvasSize, height: parseInt(e.target.value) || 0 })}
                aria-label="Canvas Height"
            />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ZoomControls />
        <ColorPaletteSuggester />
        
        <Popover>
          <PopoverTrigger asChild>
             <Button variant="ghost">
              <Share2 className="mr-0 sm:mr-2 h-4 w-4" />
              <span className='hidden sm:inline'>Share</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className='w-80'>
            <div className='space-y-2'>
              <h4 className='font-medium'>Coming Soon!</h4>
              <p className='text-sm text-muted-foreground'>Share and collaboration features are currently under development.</p>
            </div>
          </PopoverContent>
        </Popover>

        <Button onClick={handleExport}>
          <Download className="mr-0 sm:mr-2 h-4 w-4" />
          <span className='hidden sm:inline'>Export</span>
        </Button>
        <div className="lg:hidden ml-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon">
                <PanelLeft className="h-5 w-5" />
                <span className="sr-only">Toggle properties panel</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 p-0 bg-card border-l-0">
               <PropertiesPanel />
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
