// @/components/canvas-flow/Sidebar.tsx
'use client';

import React, { useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { Palette, Shapes, Type as TypeIcon, Image as ImageIcon, Upload, Square, Circle, Minus, Triangle, PenTool, Layers, Spline, Search, Loader2, Star, Plus, Trash2, X, Eye, EyeOff, Lock, Unlock, MousePointerClick } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { useDropzone } from 'react-dropzone';
import { ImageGenerator } from './ImageGenerator';
import { renderToStaticMarkup } from 'react-dom/server';


const LayerItem = ({ element }: { element: CanvasElement }) => {
    const { selectedElementIds, selectElement, toggleLayerVisibility, toggleLayerLock, reorderLayers } = useContext(CanvasContext);
    const isSelected = selectedElementIds.includes(element.id);

    const handleDragStart = (e: React.DragEvent) => {
        e.dataTransfer.setData("text/plain", element.id);
        e.dataTransfer.effectAllowed = "move";
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const draggedId = e.dataTransfer.getData("text/plain");
        reorderLayers(draggedId, element.id);
    }
    
    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
    }

    const getIcon = () => {
        switch(element.type) {
            case 'rect': return <Square className="h-4 w-4" />;
            case 'circle': return <Circle className="h-4 w-4" />;
            case 'line': return <Minus className="h-4 w-4" />;
            case 'triangle': return <Triangle className="h-4 w-4" />;
            case 'text': return <TypeIcon className="h-4 w-4" />;
            case 'image': return <ImageIcon className="h-4 w-4" />;
            case 'path': 
                if (element.data.path) return <Star className="h-4 w-4" />
                return <Spline className="h-4 w-4" />;
            default: return <Shapes className="h-4 w-4" />;
        }
    }

    return (
        <div 
            draggable
            onDragStart={handleDragStart}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            className={cn("w-full text-left px-2 py-1.5 text-sm flex items-center gap-2 rounded-md group", 
                isSelected ? 'bg-primary text-primary-foreground' : 'hover:bg-accent',
                element.isHidden && "opacity-50"
            )}
        >
            <button 
                className="flex items-center gap-2 flex-1"
                onClick={(e) => selectElement(element.id, e.shiftKey)}
            >
                {getIcon()}
                <span className="truncate flex-1">{element.data.text || element.type}</span>
            </button>
            <div className="flex items-center gap-1">
                 <button onClick={() => toggleLayerLock(element.id)} className="p-1 rounded hover:bg-white/10">
                    {element.isLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5 opacity-50 group-hover:opacity-100" />}
                </button>
                <button onClick={() => toggleLayerVisibility(element.id)} className="p-1 rounded hover:bg-white/10">
                    {element.isHidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5 opacity-50 group-hover:opacity-100" />}
                </button>
            </div>
        </div>
    )
}

const PhotosPanel = () => {
    return (
        <Tabs defaultValue="search" className="w-full">
            <TabsList className="w-full rounded-none">
                <TabsTrigger value="search" className="flex-1 rounded-none">Search</TabsTrigger>
                <TabsTrigger value="generate" className="flex-1 rounded-none">Generate</TabsTrigger>
            </TabsList>
            <TabsContent value="search">
                <PhotosSearchPanel />
            </TabsContent>
            <TabsContent value="generate">
                <ImageGenerator />
            </TabsContent>
        </Tabs>
    )
}

const PhotosSearchPanel = () => {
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
                    <button key={img.id} className="w-full overflow-hidden rounded-md border border-transparent hover:border-primary group" onClick={() => addElement('image', { src: img.urls.regular})}>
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

const IconsPanel = () => {
    const { addElement } = useContext(CanvasContext);
    const [searchTerm, setSearchTerm] = useState('');

    const iconNames = useMemo(() => Object.keys(LucideIcons).filter(name => name.match(/^[A-Z]/) && name !== 'default' && name !== 'createLucideIcon'), []);
    
    const filteredIcons = useMemo(() => {
        if (!searchTerm) return iconNames;
        return iconNames.filter(name => name.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [searchTerm, iconNames]);

    const addIconToCanvas = (iconName: string) => {
        const IconComponent = (LucideIcons as any)[iconName];
        if (!IconComponent) return;

        const iconElement = <IconComponent />;
        let pathData = '';

        try {
            // Using a div to render is not ideal server-side, but this component is client-only.
            // A more robust solution might involve a different way of extracting SVG path data if server-side rendering was needed.
            const tempDiv = document.createElement('div');
            // We need to wrap the children in an svg tag to parse it correctly
            const svgString = renderToStaticMarkup(<svg>{iconElement.props.children}</svg>);
            tempDiv.innerHTML = svgString;

            const pathElement = tempDiv.querySelector('path');
            if (pathElement) {
                pathData = pathElement.getAttribute('d') || '';
            } else {
                 // Fallback for icons using line, circle, rect etc. by serializing the first child
                 const firstChild = tempDiv.querySelector('svg > :first-child');
                 if (firstChild) {
                    // This is a bit of a hack. It serializes the element back to a string.
                    // A proper SVG parser would be better for complex icons.
                    pathData = (new XMLSerializer()).serializeToString(firstChild);
                 }
            }
        } catch (e) {
            console.error("Could not parse icon:", e);
        }

        if (pathData) {
             addElement('path', { 
                path: pathData, 
                fillColor: '#ffffff', 
                strokeWidth: 0,
             });
        }
    };

    return (
        <div className='p-4 mt-0 space-y-4'>
            <div className="flex w-full items-center space-x-2">
                <Input 
                    type="text" 
                    placeholder="Search for icons..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="flex-1"
                />
            </div>
            <div className="grid grid-cols-4 gap-2">
                {filteredIcons.slice(0, 100).map((iconName) => {
                    const IconComponent = (LucideIcons as any)[iconName];
                    return (
                        <TooltipProvider key={iconName}>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-12 w-full border" onClick={() => addIconToCanvas(iconName)}>
                                        <IconComponent />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="bottom">
                                    <p>{iconName}</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    )
                })}
            </div>
        </div>
    )
}


const ColorStylesPanel = () => {
    const { savedColors, addSavedColor, removeSavedColor, getSelectedElements, updateElement, setBackground, background } = useContext(CanvasContext);
    const selectedElements = getSelectedElements();

    const handleSelectColor = (color: string) => {
         if (selectedElements.length > 0) {
            selectedElements.forEach(selectedElement => {
                if (selectedElement.type === 'text') {
                    updateElement(selectedElement.id, { data: { ...selectedElement.data, color } }, true);
                } else if (selectedElement.type === 'path') {
                    updateElement(selectedElement.id, { data: { ...selectedElement.data, fillColor: color } }, true);
                } else {
                    const newBackground = { ...selectedElement.data.background, type: 'solid' as const, value: color };
                    updateElement(selectedElement.id, { data: { ...selectedElement.data, background: newBackground } }, true);
                }
            })
         } else {
             setBackground({type: 'solid', value: color, gradient: {angle: 90, colors: [{color, stop:0}, {color:'#000000', stop:100}]}});
         }
    }
    
    return (
        <div className="space-y-2 p-4">
            <div className="flex justify-between items-center">
                <h4 className="font-medium">Color Styles</h4>
                 <Button onClick={() => {
                     const selectedElement = selectedElements[0];
                     const colorToAdd = selectedElement?.data.color || selectedElement?.data.fillColor || selectedElement?.data.background.value || background.value;
                     addSavedColor(colorToAdd);
                 }} size="sm">
                    <Plus className="h-4 w-4 mr-2" /> Add Current
                </Button>
            </div>
             <p className="text-xs text-muted-foreground">Select an element or canvas to add its color.</p>
            {savedColors.length > 0 ? (
                <div className="grid grid-cols-5 gap-2 pt-2">
                    {savedColors.map((color, index) => (
                        <div key={index} className="relative group">
                             <button
                                onClick={() => handleSelectColor(color)}
                                className="h-10 w-full rounded border"
                                style={{ backgroundColor: color }}
                             />
                             <button onClick={() => removeSavedColor(index)} className="absolute top-0 right-0 -m-1 bg-red-500 rounded-full h-4 w-4 flex items-center justify-center opacity-0 group-hover:opacity-100">
                                <X className="h-3 w-3 text-white" />
                             </button>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-xs text-muted-foreground text-center py-2">No saved colors yet.</p>
            )}
        </div>
    )
}


const TextStylesPanel = () => {
    const { savedTextStyles, addTextStyle, removeTextStyle, applyTextStyle, getSelectedElements } = useContext(CanvasContext);
    const selectedElements = getSelectedElements();
    
    return (
        <div className="space-y-2 p-4">
            <div className="flex justify-between items-center">
                <h4 className="font-medium">Text Styles</h4>
                 <Button onClick={addTextStyle} size="sm" disabled={!selectedElements.some(el => el.type === 'text')}>
                    <Plus className="h-4 w-4 mr-2" /> Add Style
                </Button>
            </div>
            <p className="text-xs text-muted-foreground">Select a text element to save its style.</p>
            {savedTextStyles.length > 0 ? (
                <div className="space-y-2 pt-2">
                    {savedTextStyles.map((style, index) => (
                        <div key={index} className="relative group flex items-center justify-between p-2 rounded-md hover:bg-accent">
                             <button
                                onClick={() => applyTextStyle(style)}
                                className="text-left flex-1"
                             >
                                <p className="font-semibold">{style.name}</p>
                                <p className="text-xs text-muted-foreground">{style.fontFamily} {style.fontSize}px</p>
                             </button>
                             <button onClick={() => removeTextStyle(index)} className="p-1 text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100">
                                <Trash2 className="h-4 w-4" />
                             </button>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-xs text-muted-foreground text-center py-2">No saved text styles yet.</p>
            )}
        </div>
    )
}

const UploadsPanel = () => {
    const { addElement } = useContext(CanvasContext);
    const { toast } = useToast();
    const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  
    const onDrop = useCallback((acceptedFiles: File[]) => {
      acceptedFiles.forEach((file) => {
        if (!file.type.startsWith('image/')) {
            toast({
                title: "Invalid file type",
                description: "Please upload only image files.",
                variant: 'destructive'
            })
            return;
        }

        const reader = new FileReader();
  
        reader.onabort = () => console.log('file reading was aborted');
        reader.onerror = () => console.log('file reading has failed');
        reader.onload = () => {
          const dataUrl = reader.result as string;
          setUploadedImages(prev => [...prev, dataUrl]);
          addElement('image', { src: dataUrl });
        };
        reader.readAsDataURL(file);
      });
    }, [addElement, toast]);
  
    const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });
  
    return (
      <div className="p-4 mt-0 space-y-4">
        <div
          {...getRootProps()}
          className={cn(
            'flex flex-col items-center justify-center h-full border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 text-center cursor-pointer',
            isDragActive && 'border-primary bg-accent'
          )}
        >
          <input {...getInputProps()} />
          <Upload className="h-10 w-10 text-muted-foreground/50 mb-4" />
          {isDragActive ? (
            <p className="text-muted-foreground">Drop the files here ...</p>
          ) : (
            <>
                <p className="text-muted-foreground">Drag 'n' drop some files here, or click to select files</p>
                <Button variant="secondary" className='mt-4'>Upload an Image</Button>
            </>
          )}
        </div>
        {uploadedImages.length > 0 && (
            <>
                <Separator />
                <h4 className='font-medium'>Your Uploads</h4>
                <div className="grid grid-cols-2 gap-2">
                    {uploadedImages.map((imgSrc, index) => (
                        <button key={index} className="w-full overflow-hidden rounded-md border border-transparent hover:border-primary group" onClick={() => addElement('image', { src: imgSrc })}>
                            <Image src={imgSrc} alt={`Uploaded image ${index + 1}`} width={150} height={100} className="object-cover w-full h-full transition-transform group-hover:scale-105" />
                        </button>
                    ))}
                </div>
            </>
        )}
      </div>
    );
  };

export function SidebarContent() {
  const { addElement, elements, activeTool, setActiveTool } = useContext(CanvasContext);
  
  const sidebarTabs = [
    { value: 'design', icon: Palette, label: 'Design' },
    { value: 'elements', icon: Shapes, label: 'Elements' },
    { value: 'icons', icon: Star, label: 'Icons' },
    { value: 'layers', icon: Layers, label: 'Layers' },
    { value: 'text', icon: TypeIcon, label: 'Text' },
    { value: 'photos', icon: ImageIcon, label: 'Photos' },
    { value: 'uploads', icon: Upload, label: 'Uploads' },
  ];
  
  return (
    <Tabs defaultValue="design" className="flex flex-col h-full w-full">
      <div className="p-2 border-b">
        <TooltipProvider>
          <TabsList className="grid w-full grid-cols-7 h-auto bg-transparent p-0 gap-1">
            {sidebarTabs.map(tab => (
              <Tooltip key={tab.value}>
                <TooltipTrigger asChild>
                  <TabsTrigger value={tab.value} className="flex-col h-14 w-full data-[state=active]:bg-secondary data-[state=active]:text-primary-foreground">
                    <tab.icon className="h-5 w-5" />
                  </TabsTrigger>
                </TooltipTrigger>
                 <TooltipContent side="right" sideOffset={10}>
                    <p>{tab.label}</p>
                  </TooltipContent>
              </Tooltip>
            ))}
          </TabsList>
        </TooltipProvider>
      </div>
      <ScrollArea className="flex-1">
        <TabsContent value="design" className="p-0 mt-0">
            <Tabs defaultValue="colors" className="w-full">
                <TabsList className="w-full rounded-none">
                    <TabsTrigger value="colors" className="flex-1 rounded-none">Colors</TabsTrigger>
                    <TabsTrigger value="text" className="flex-1 rounded-none">Text</TabsTrigger>
                </TabsList>
                <TabsContent value="colors">
                    <ColorStylesPanel />
                </TabsContent>
                <TabsContent value="text">
                    <TextStylesPanel />
                </TabsContent>
            </Tabs>
        </TabsContent>
        <TabsContent value="elements" className="p-4 mt-0">
          <div className="space-y-4">
            <div>
                <h4 className="font-medium mb-2 text-sm text-muted-foreground px-1">Tools</h4>
                <div className="grid grid-cols-2 gap-2">
                    <Button variant={activeTool === 'pen' ? 'secondary' : 'ghost'} className="h-auto flex-col items-start p-3 gap-1" onClick={() => setActiveTool('pen')}>
                        <div className="flex items-center gap-2">
                            <PenTool className="h-5 w-5" /> 
                            <span className='font-semibold'>Pen</span>
                        </div>
                        <span className="text-xs text-muted-foreground font-normal text-left">Draw freeform lines</span>
                    </Button>
                     <Button variant={activeTool === 'directSelect' ? 'secondary' : 'ghost'} className="h-auto flex-col items-start p-3 gap-1" onClick={() => setActiveTool('directSelect')}>
                        <div className="flex items-center gap-2">
                            <MousePointerClick className="h-5 w-5" /> 
                            <span className='font-semibold'>Direct Select</span>
                        </div>
                        <span className="text-xs text-muted-foreground font-normal text-left">Edit path points</span>
                    </Button>
                </div>
            </div>
            <Separator />
            <div>
                <h4 className="font-medium mb-2 text-sm text-muted-foreground px-1">Shapes</h4>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="ghost" className="h-16 flex-col items-center justify-center gap-2 p-2" onClick={() => addElement('rect', { })}><Square className="h-8 w-8" /> Rect</Button>
                  <Button variant="ghost" className="h-16 flex-col items-center justify-center gap-2 p-2" onClick={() => addElement('circle', { })}><Circle className="h-8 w-8" /> Circle</Button>
                  <Button variant="ghost" className="h-16 flex-col items-center justify-center gap-2 p-2" onClick={() => addElement('line', { })}><Minus className="h-8 w-8" /> Line</Button>
                  <Button variant="ghost" className="h-16 flex-col items-center justify-center gap-2 p-2" onClick={() => addElement('triangle', { })}><Triangle className="h-8 w-8" /> Triangle</Button>
                </div>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="icons" className="p-0 mt-0">
            <IconsPanel />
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
            <Button className="w-full text-3xl font-bold h-auto py-3" variant="secondary" onClick={() => addElement('text', { text: 'Heading', fontSize: 48, width: 300, height: 60 })}>Add a heading</Button>
            <Button className="w-full text-xl font-semibold h-auto py-3" variant="secondary" onClick={() => addElement('text', { text: 'Subheading', fontSize: 32, width: 250, height: 45 })}>Add a subheading</Button>
            <Button className="w-full text-base h-auto py-3" variant="secondary" onClick={() => addElement('text', { text: 'Some body text', fontSize: 16, width: 200, height: 25 })}>Add body text</Button>
          </div>
        </TabsContent>
        <TabsContent value="photos" className="p-0 mt-0">
          <PhotosPanel />
        </TabsContent>
        <TabsContent value="uploads" className="p-0 mt-0">
            <UploadsPanel />
        </TabsContent>
      </ScrollArea>
    </Tabs>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-[320px] bg-card border-r shadow-md">
      <SidebarContent />
    </aside>
  );
}
