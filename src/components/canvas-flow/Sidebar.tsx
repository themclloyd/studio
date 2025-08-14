// @/components/canvas-flow/Sidebar.tsx
'use client';

import { useContext } from 'react';
import { LayoutTemplate, Shapes, Type as TypeIcon, Image as ImageIcon, Upload, Square, Circle, Minus, Triangle, PenTool, Layers, Spline } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CanvasContext } from './CanvasProvider';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Separator } from '../ui/separator';

const TemplateItem = ({ src, hint }: { src: string, hint: string }) => (
  <button className="w-full overflow-hidden rounded-md border border-border transition-transform hover:scale-105 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
    <Image src={src} alt="Template" width={200} height={250} className="object-cover w-full" data-ai-hint={hint} />
  </button>
);

const LayerItem = ({ element }: { element: any }) => {
    const { selectedElementId, selectElement } = useContext(CanvasContext);
    const isSelected = selectedElementId === element.id;

    const getIcon = () => {
        switch(element.type) {
            case 'rect': return <Square className="h-4 w-4" />;
            case 'circle': return <Circle className="h-4 w-4" />;
            case 'line': return <Minus className="h-4 w-4" />;
            case 'triangle': return <Triangle className="h-4 w-4" />;
            case 'text': return <TypeIcon className="h-4 w-4" />;
            case 'image': return <ImageIcon className="h-4 w-4" />;
            case 'path': return <Spline className="h-4 w-4" />;
            default: return <Shapes className="h-4 w-4" />;
        }
    }

    return (
        <button 
            className={cn("w-full text-left px-2 py-1.5 text-sm flex items-center gap-2 rounded-md", 
                isSelected ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
            )}
            onClick={() => selectElement(element.id)}
        >
            {getIcon()}
            <span className="truncate flex-1">{element.type}</span>
        </button>
    )
}

export function SidebarContent() {
  const { addElement, elements, activeTool, setActiveTool } = useContext(CanvasContext);
  return (
    <Tabs defaultValue="elements" className="flex flex-col h-full w-full">
      <div className="p-2">
        <TabsList className="grid w-full grid-cols-5 h-auto">
          <TabsTrigger value="elements" className="flex-col gap-1 p-2 h-auto"><Shapes className="h-5 w-5" /> <span className="text-xs mt-1">Elements</span></TabsTrigger>
          <TabsTrigger value="layers" className="flex-col gap-1 p-2 h-auto"><Layers className="h-5 w-5" /> <span className="text-xs mt-1">Layers</span></TabsTrigger>
          <TabsTrigger value="text" className="flex-col gap-1 p-2 h-auto"><TypeIcon className="h-5 w-5" /> <span className="text-xs mt-1">Text</span></TabsTrigger>
          <TabsTrigger value="photos" className="flex-col gap-1 p-2 h-auto"><ImageIcon className="h-5 w-5" /> <span className="text-xs mt-1">Photos</span></TabsTrigger>
          <TabsTrigger value="uploads" className="flex-col gap-1 p-2 h-auto"><Upload className="h-5 w-5" /> <span className="text-xs mt-1">Uploads</span></TabsTrigger>
        </TabsList>
      </div>
      <ScrollArea className="flex-1">
        <TabsContent value="elements" className="p-4 mt-0">
          <div className="space-y-4">
            <div>
                <h4 className="font-medium mb-2 text-sm text-muted-foreground px-2">Tools</h4>
                <div className="grid grid-cols-1 gap-2">
                    <Button variant={activeTool === 'pen' ? 'secondary' : 'ghost'} className="h-14 flex-col gap-1 items-start p-2" onClick={() => setActiveTool('pen')}>
                        <div className="flex items-center gap-2">
                            <PenTool className="h-5 w-5" /> 
                            <span className='font-semibold'>Pen</span>
                        </div>
                        <span className="text-xs text-muted-foreground font-normal">Draw freeform lines and shapes</span>
                    </Button>
                </div>
            </div>
            <Separator />
            <div>
                <h4 className="font-medium mb-2 text-sm text-muted-foreground px-2">Shapes</h4>
                <div className="grid grid-cols-2 gap-2">
                <Button variant="ghost" className="h-16 flex items-center justify-start gap-2 p-2" onClick={() => addElement('rect', { color: '#46B5D1' })}><Square className="h-8 w-8 text-muted-foreground" /> Rect</Button>
                <Button variant="ghost" className="h-16 flex items-center justify-start gap-2 p-2" onClick={() => addElement('circle', { color: '#9F5BBA' })}><Circle className="h-8 w-8 text-muted-foreground" /> Circle</Button>
                <Button variant="ghost" className="h-16 flex items-center justify-start gap-2 p-2" onClick={() => addElement('line', { color: '#333333' })}><Minus className="h-8 w-8 text-muted-foreground" /> Line</Button>
                <Button variant="ghost" className="h-16 flex items-center justify-start gap-2 p-2" onClick={() => addElement('triangle', { color: '#FBBF24' })}><Triangle className="h-8 w-8 text-muted-foreground" /> Triangle</Button>
                </div>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="layers" className="p-4 mt-0">
            <div className="space-y-1">
                {elements.length > 0 ? (
                    [...elements].reverse().map(el => <LayerItem key={el.id} element={el} />)
                ) : (
                    <p className="text-xs text-muted-foreground text-center py-4">No layers yet. Add elements to the canvas to see them here.</p>
                )}
            </div>
        </TabsContent>
        <TabsContent value="text" className="p-4 mt-0">
          <div className="space-y-2">
            <Button className="w-full text-3xl font-bold h-auto py-3" variant="outline" onClick={() => addElement('text', { text: 'Heading', fontSize: 48, width: 300, height: 60 })}>Add a heading</Button>
            <Button className="w-full text-xl font-semibold h-auto py-3" variant="outline" onClick={() => addElement('text', { text: 'Subheading', fontSize: 32, width: 250, height: 45 })}>Add a subheading</Button>
            <Button className="w-full text-base h-auto py-3" variant="outline" onClick={() => addElement('text', { text: 'Some body text', fontSize: 16, width: 200, height: 25 })}>Add body text</Button>
          </div>
        </TabsContent>
        <TabsContent value="photos" className="p-4 mt-0">
          <div className="grid grid-cols-2 gap-2">
              {[...Array(8)].map((_, i) => (
                  <button key={i} className="w-full overflow-hidden rounded-md border border-border group" onClick={() => addElement('image', { src: `https://placehold.co/400x300.png`})}>
                      <Image src={`https://placehold.co/400x300.png`} alt={`Stock photo ${i}`} width={150} height={100} className="object-cover w-full h-full transition-transform group-hover:scale-105" data-ai-hint="nature landscape" />
                  </button>
              ))}
          </div>
        </TabsContent>
        <TabsContent value="uploads" className="p-4 mt-0">
            <div className="flex flex-col items-center justify-center h-full border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 text-center">
              <Upload className="h-10 w-10 text-muted-foreground/50 mb-4" />
              <Button variant="default" size="sm"><Upload className="mr-2 h-4 w-4" /> Upload Media</Button>
              <p className="text-xs text-muted-foreground mt-2">Drag & drop images here</p>
            </div>
        </TabsContent>
      </ScrollArea>
    </Tabs>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-80 bg-card border-r shadow-md">
      <SidebarContent />
    </aside>
  );
}
