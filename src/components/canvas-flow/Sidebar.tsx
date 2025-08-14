// @/components/canvas-flow/Sidebar.tsx
'use client';

import { useContext, useState, useEffect } from 'react';
import { LayoutTemplate, Shapes, Type as TypeIcon, Image as ImageIcon, Upload, Square, Circle, Minus, Triangle, PenTool, Layers, Spline, Search, Loader2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CanvasContext, CanvasElement } from './CanvasProvider';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Separator } from '../ui/separator';
import { Input } from '../ui/input';
import { searchPhotosAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';


const LayerItem = ({ element }: { element: CanvasElement }) => {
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

const PhotosPanel = () => {
    const { addElement } = useContext(CanvasContext);
    const { toast } = useToast();
    const [searchTerm, setSearchTerm] = useState('Abstract');
    const [images, setImages] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const handleSearch = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!searchTerm) return;
        setLoading(true);
        try {
            const result = await searchPhotosAction(searchTerm);
            if (result.message === 'success') {
                setImages(result.images);
            } else {
                toast({
                    title: 'Error searching photos',
                    description: result.message,
                    variant: 'destructive',
                })
            }
        } catch (error) {
            toast({
                title: 'Error searching photos',
                description: 'An unexpected error occurred.',
                variant: 'destructive',
            })
        }
        setLoading(false);
    }

    useEffect(() => {
        handleSearch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className='p-4 mt-0 space-y-4'>
            <form onSubmit={handleSearch} className="flex w-full items-center space-x-2">
                <Input 
                    type="text" 
                    placeholder="Search for photos..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1"
                />
                <Button type="submit" size="icon" disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                </Button>
            </form>
            <div className="grid grid-cols-2 gap-2">
                {images.map((img) => (
                    <button key={img.id} className="w-full overflow-hidden rounded-md border border-border group" onClick={() => addElement('image', { src: img.urls.regular})}>
                        <Image src={img.urls.small} alt={img.alt_description || 'Unsplash Photo'} width={150} height={100} className="object-cover w-full h-full transition-transform group-hover:scale-105" data-ai-hint={img.alt_description} />
                    </button>
                ))}
            </div>
            {images.length > 0 && (
                <p className="text-xs text-center text-muted-foreground">Photos by <a href="https://unsplash.com" target="_blank" rel="noopener noreferrer" className='underline'>Unsplash</a></p>
            )}
        </div>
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
                <Button variant="ghost" className="h-16 flex items-center justify-start gap-2 p-2" onClick={() => addElement('rect', { background: { type: 'solid', value: '#46B5D1'} })}><Square className="h-8 w-8 text-muted-foreground" /> Rect</Button>
                <Button variant="ghost" className="h-16 flex items-center justify-start gap-2 p-2" onClick={() => addElement('circle', { background: { type: 'solid', value: '#9F5BBA'} })}><Circle className="h-8 w-8 text-muted-foreground" /> Circle</Button>
                <Button variant="ghost" className="h-16 flex items-center justify-start gap-2 p-2" onClick={() => addElement('line', { background: { type: 'solid', value: '#333333'} })}><Minus className="h-8 w-8 text-muted-foreground" /> Line</Button>
                <Button variant="ghost" className="h-16 flex items-center justify-start gap-2 p-2" onClick={() => addElement('triangle', { background: { type: 'solid', value: '#FBBF24'} })}><Triangle className="h-8 w-8 text-muted-foreground" /> Triangle</Button>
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
        <TabsContent value="photos" className="p-0 mt-0">
          <PhotosPanel />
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
