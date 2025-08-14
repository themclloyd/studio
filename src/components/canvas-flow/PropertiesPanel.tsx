// @/components/canvas-flow/PropertiesPanel.tsx
'use client';

import { useContext } from 'react';
import { CanvasContext, BackgroundStyle, BackgroundType, GradientType, GradientColorStop, StrokeStyle, TextAlign, BlendMode, TextStyle, defaultFilters, ImageFilters } from './CanvasProvider';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Separator } from '../ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from '../ui/toggle-group';
import { Bold, Italic, AlignLeft, AlignCenter, AlignRight, Trash2, X, RefreshCw } from 'lucide-react';
import { Button } from '../ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';

const generateGradientCss = (gradient: BackgroundStyle['gradient']): string => {
  if (!gradient) return '';
  const { type, angle, colors } = gradient;
  const colorStops = colors.map(c => `${c.color} ${c.stop}%`).join(', ');

  if (type === 'radial') {
    return `radial-gradient(circle, ${colorStops})`;
  }
  // linear by default
  return `linear-gradient(${angle}deg, ${colorStops})`;
}

const BackgroundPanel = ({ style, onUpdate }: { style: BackgroundStyle, onUpdate: (newStyle: BackgroundStyle) => void }) => {
  
  const handleTypeChange = (type: BackgroundType) => {
    let value = style.value;
    if (type === 'gradient' && style.gradient) {
        value = generateGradientCss(style.gradient);
    }
    onUpdate({ ...style, type, value });
  };

  const handleSolidColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({ ...style, type: 'solid', value: e.target.value });
  };

  // Gradient Handlers
  const handleGradientUpdate = (updates: Partial<BackgroundStyle['gradient']>) => {
    const newGradient = { ...style.gradient!, ...updates };
    const value = generateGradientCss(newGradient);
    onUpdate({ ...style, type: 'gradient', value, gradient: newGradient });
  };

  const handleAddColorStop = () => {
    const newColors = [...style.gradient!.colors];
    const lastStop = newColors[newColors.length - 1]?.stop || 0;
    const newStop = Math.min(100, lastStop + 20);
    newColors.push({ color: '#ffffff', stop: newStop });
    newColors.sort((a,b) => a.stop - b.stop);
    handleGradientUpdate({ colors: newColors });
  };

  const handleRemoveColorStop = (index: number) => {
    const newColors = style.gradient!.colors.filter((_, i) => i !== index);
    handleGradientUpdate({ colors: newColors });
  };

  const handleColorStopChange = (index: number, newColor: Partial<GradientColorStop>) => {
    const newColors = [...style.gradient!.colors];
    newColors[index] = { ...newColors[index], ...newColor };
    newColors.sort((a,b) => a.stop - b.stop);
    handleGradientUpdate({ colors: newColors });
  };


  const handleImageUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({ ...style, type: 'image', value: e.target.value });
  };

  return (
    <Tabs value={style.type} onValueChange={(val) => handleTypeChange(val as BackgroundType)} className="w-full">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="solid">Solid</TabsTrigger>
        <TabsTrigger value="gradient">Gradient</TabsTrigger>
        <TabsTrigger value="image">Image</TabsTrigger>
      </TabsList>
      <TabsContent value="solid" className="pt-4">
        <div className="flex items-center gap-2">
          <Input id="solid-color" className="p-1 h-8" type="color" value={style.type === 'solid' ? style.value : '#000000'} onChange={handleSolidColorChange} />
          <Input type="text" value={style.type === 'solid' ? style.value : '#000000'} onChange={handleSolidColorChange} className="h-8" />
        </div>
      </TabsContent>
      <TabsContent value="gradient" className="pt-4 space-y-4">
        <Select value={style.gradient?.type || 'linear'} onValueChange={(val: GradientType) => handleGradientUpdate({type: val})}>
            <SelectTrigger><SelectValue/></SelectTrigger>
            <SelectContent>
                <SelectItem value="linear">Linear</SelectItem>
                <SelectItem value="radial">Radial</SelectItem>
            </SelectContent>
        </Select>

        {style.gradient?.type === 'linear' && (
            <div>
              <Label>Angle ({style.gradient?.angle || 0}°)</Label>
              <Slider min={0} max={360} step={1} value={[style.gradient?.angle || 0]} onValueChange={([val]) => handleGradientUpdate({angle: val})} />
            </div>
        )}

        <div className="space-y-3">
          <div className='flex justify-between items-center'>
            <Label>Color Stops</Label>
            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={handleAddColorStop}><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M5 12h14"/><path d="M12 5v14"/></svg></Button>
          </div>
          {style.gradient?.colors.map((c, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input className="p-1 h-8 w-14" type="color" value={c.color} onChange={(e) => handleColorStopChange(i, { color: e.target.value })} />
              <div className="flex-1">
                <Slider min={0} max={100} step={1} value={[c.stop]} onValueChange={([val]) => handleColorStopChange(i, {stop: val})} />
              </div>
              <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => handleRemoveColorStop(i)} disabled={style.gradient!.colors.length <= 2}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>

      </TabsContent>
      <TabsContent value="image" className="pt-4">
        <Label htmlFor="image-url">Image URL</Label>
        <Input id="image-url" type="text" placeholder="https://placehold.co/800x600.png" value={style.type === 'image' ? style.value : ''} onChange={handleImageUrlChange} />
      </TabsContent>
    </Tabs>
  )
};

const SavedColorSwatches = ({ onSelectColor }: { onSelectColor: (color: string) => void }) => {
    const { savedColors } = useContext(CanvasContext);
    if (savedColors.length === 0) return null;

    return (
        <div className="space-y-2 pt-4">
            <Label>Color Styles</Label>
            <div className="flex flex-wrap gap-2">
                {savedColors.map(color => (
                     <button
                        key={color}
                        type="button"
                        onClick={() => onSelectColor(color)}
                        className="h-8 w-8 rounded-full border-2 border-border transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                        style={{ backgroundColor: color }}
                        aria-label={`Apply color ${color}`}
                      />
                ))}
            </div>
        </div>
    )
}

export function PropertiesPanel() {
  const { getSelectedElements, updateElement, background, setBackground, deleteElement } = useContext(CanvasContext);
  const selectedElements = getSelectedElements();
  const selectedElement = selectedElements.length === 1 ? selectedElements[0] : null;
  
  const handleUpdate = (prop: string, value: any) => {
    if (selectedElement) {
      if (['background', 'color', 'fillColor', 'fontSize', 'text', 'borderRadius', 'strokeWidth', 'fontFamily', 'fontWeight', 'fontStyle', 'textAlign', 'strokeColor', 'strokeStyle', 'letterSpacing', 'lineHeight', 'blendMode', 'filters'].includes(prop)) {
        updateElement(selectedElement.id, { data: { ...selectedElement.data, [prop]: value } }, true);
      } else {
        updateElement(selectedElement.id, { [prop]: value }, true);
      }
    }
  };
  
  const handleUpdateThrottled = (prop: string, value: any) => {
    if (selectedElement) {
      if (['background', 'color', 'fillColor', 'fontSize', 'text', 'borderRadius', 'strokeWidth', 'fontFamily', 'fontWeight', 'fontStyle', 'textAlign', 'strokeColor', 'strokeStyle', 'letterSpacing', 'lineHeight', 'blendMode', 'filters'].includes(prop)) {
        updateElement(selectedElement.id, { data: { ...selectedElement.data, [prop]: value } }, false);
      } else {
        updateElement(selectedElement.id, { [prop]: value }, false);
      }
    }
  };

  const handleToggle = (prop: 'fontWeight' | 'fontStyle') => {
    if (!selectedElement || selectedElement.type !== 'text') return;
    const currentVal = selectedElement.data[prop];
    const defaultVal = 'normal';
    const activeVal = prop === 'fontWeight' ? 'bold' : 'italic';
    handleUpdate(prop, currentVal === activeVal ? defaultVal : activeVal)
  }
  
  const blendModes: BlendMode[] = [
    'normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 
    'hard-light', 'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity'
  ];

  const handleApplySavedColor = (color: string) => {
     if (selectedElement) {
        if (selectedElement.type === 'text') {
            handleUpdate('color', color);
        } else if (selectedElement.type === 'path') {
            handleUpdate('fillColor', color);
        } else {
            const newBackground = { ...selectedElement.data.background, type: 'solid' as const, value: color };
            handleUpdate('background', newBackground);
        }
     }
  }

  const renderElementProperties = () => {
    if (!selectedElement) return null;

    const hasAppearance = ['rect', 'circle', 'triangle', 'image', 'text', 'path'].includes(selectedElement.type);
    const hasTextProperties = selectedElement.type === 'text';
    const hasPathProperties = selectedElement.type === 'path';
    const hasLineProperties = selectedElement.type === 'line';
    const hasTransform = selectedElement.type !== 'path';
    const hasImageEffects = selectedElement.type === 'image';

    return (
      <Accordion type="multiple" defaultValue={['transform', 'appearance', 'text', 'path', 'effects']} className="w-full">
        <div className='px-6 pt-6 flex justify-between items-center'>
            <h3 className="text-lg font-semibold capitalize">{selectedElement.type} Properties</h3>
            <Button variant="destructive" size="icon" className='h-8 w-8' onClick={() => deleteElement(selectedElement.id)}>
                <Trash2 className='h-4 w-4' />
            </Button>
        </div>
        <p className="text-xs text-muted-foreground px-6">ID: {selectedElement.id}</p>

        {hasTransform && (
          <AccordionItem value="transform">
            <AccordionTrigger className='px-6'>Transform</AccordionTrigger>
            <AccordionContent className="px-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="x-pos">X</Label>
                  <Input id="x-pos" type="number" value={Math.round(selectedElement.x)} onChange={(e) => handleUpdate('x', parseInt(e.target.value))} />
                </div>
                <div>
                  <Label htmlFor="y-pos">Y</Label>
                  <Input id="y-pos" type="number" value={Math.round(selectedElement.y)} onChange={(e) => handleUpdate('y', parseInt(e.target.value))} />
                </div>
                <div>
                  <Label htmlFor="width">Width</Label>
                  <Input id="width" type="number" value={Math.round(selectedElement.width)} onChange={(e) => handleUpdate('width', parseInt(e.target.value))} />
                </div>
                <div>
                  <Label htmlFor="height">Height</Label>
                  <Input id="height" type="number" value={Math.round(selectedElement.height)} onChange={(e) => handleUpdate('height', parseInt(e.target.value))} />
                </div>
              </div>
              <div>
                <Label htmlFor="rotation">Rotation ({Math.round(selectedElement.rotation)}°)</Label>
                <Slider id="rotation" min={0} max={360} step={1} value={[selectedElement.rotation]} onValueChange={([val]) => handleUpdateThrottled('rotation', val)} onValueCommit={([val]) => handleUpdate('rotation', val)} />
              </div>
            </AccordionContent>
          </AccordionItem>
        )}

        {hasAppearance && (
            <AccordionItem value="appearance">
              <AccordionTrigger className='px-6'>Appearance</AccordionTrigger>
              <AccordionContent className="px-6 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="blend-mode">Blend Mode</Label>
                    <Select value={selectedElement.data.blendMode || 'normal'} onValueChange={(val: BlendMode) => handleUpdate('blendMode', val)}>
                      <SelectTrigger id="blend-mode">
                        <SelectValue placeholder="Select blend mode" />
                      </SelectTrigger>
                      <SelectContent>
                        {blendModes.map(mode => (
                          <SelectItem key={mode} value={mode} className='capitalize'>{mode}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Separator />

                  {selectedElement.type !== 'text' && selectedElement.type !== 'path' && selectedElement.type !== 'image' && (
                    <>
                      <BackgroundPanel style={selectedElement.data.background!} onUpdate={(newStyle) => handleUpdate('background', newStyle)} />
                      <SavedColorSwatches onSelectColor={handleApplySavedColor} />
                    </>
                  )}
                   {selectedElement.type === 'rect' && (
                    <div className="space-y-2 pt-4">
                      <Label htmlFor="border-radius">Border Radius ({Math.round(selectedElement.data.borderRadius || 0)})</Label>
                      <Slider id="border-radius" min={0} max={Math.min(selectedElement.width, selectedElement.height) / 2} step={1} value={[selectedElement.data.borderRadius || 0]} onValueChange={([val]) => handleUpdateThrottled('borderRadius', val)} onValueCommit={([val]) => handleUpdate('borderRadius', val)} />
                    </div>
                  )}

                  <Separator className='my-4' />
                  <h4 className="font-medium">Stroke</h4>

                  <div className='grid grid-cols-2 gap-4'>
                    <div>
                      <Label htmlFor="strokeColor">Color</Label>
                      <div className="flex items-center gap-2">
                        <Input id="strokeColor" className="p-1 h-8" type="color" value={selectedElement.data.strokeColor} onChange={(e) => handleUpdate('strokeColor', e.target.value)} />
                        <Input type="text" value={selectedElement.data.strokeColor} onChange={(e) => handleUpdate('strokeColor', e.target.value)} className="h-8" />
                      </div>
                    </div>
                     <div>
                        <Label htmlFor="stroke-style">Style</Label>
                        <Select value={selectedElement.data.strokeStyle || 'solid'} onValueChange={(val: StrokeStyle) => handleUpdate('strokeStyle', val)}>
                          <SelectTrigger id="stroke-style">
                            <SelectValue placeholder="Select style" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="solid">Solid</SelectItem>
                            <SelectItem value="dashed">Dashed</SelectItem>
                            <SelectItem value="dotted">Dotted</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                  </div>
                   <div>
                    <Label htmlFor="stroke-width">Width ({Math.round(selectedElement.data.strokeWidth || 0)})</Label>
                    <Slider id="stroke-width" min={0} max={50} step={1} value={[selectedElement.data.strokeWidth || 0]} onValueChange={([val]) => handleUpdateThrottled('strokeWidth', val)} onValueCommit={([val]) => handleUpdate('strokeWidth', val)} />
                  </div>
              </AccordionContent>
            </AccordionItem>
        )}

        {hasImageEffects && (
            <AccordionItem value="effects">
                <AccordionTrigger className='px-6'>Effects</AccordionTrigger>
                <AccordionContent className="px-6 space-y-4">
                    <div className='flex justify-between items-center'>
                         <h4 className="font-medium">Image Filters</h4>
                         <Button variant="ghost" size="icon" onClick={() => handleUpdate('filters', defaultFilters)}>
                            <RefreshCw className='h-4 w-4'/>
                         </Button>
                    </div>
                    {(Object.keys(defaultFilters) as Array<keyof ImageFilters>).map(key => {
                        const filters = selectedElement.data.filters || defaultFilters;
                        const value = filters[key];
                        const def = defaultFilters[key];
                        let min = 0, max = 200, step = 1;
                        if (key === 'blur') { max = 20; }
                        if (key === 'hueRotate') { max = 360; }

                        const handleFilterChange = (val: number) => {
                            handleUpdateThrottled('filters', { ...filters, [key]: val });
                        }
                        const handleFilterCommit = (val: number) => {
                             handleUpdate('filters', { ...filters, [key]: val });
                        }

                        return (
                            <div key={key} className="space-y-2">
                                <Label htmlFor={`filter-${key}`} className='capitalize'>{key} ({value})</Label>
                                <Slider 
                                    id={`filter-${key}`} 
                                    min={min} 
                                    max={max} 
                                    step={step} 
                                    value={[value]} 
                                    onValueChange={([val]) => handleFilterChange(val)}
                                    onValueCommit={([val]) => handleFilterCommit(val)}
                                />
                            </div>
                        )
                    })}
                </AccordionContent>
            </AccordionItem>
        )}

        {hasTextProperties && (
            <AccordionItem value="text">
                <AccordionTrigger className='px-6'>Text</AccordionTrigger>
                <AccordionContent className="px-6 space-y-4">
                  <div>
                      <Label htmlFor="color">Color</Label>
                      <div className="flex items-center gap-2">
                        <Input id="color" className="p-1 h-8" type="color" value={selectedElement.data.color} onChange={(e) => handleUpdate('color', e.target.value)} />
                        <Input type="text" value={selectedElement.data.color} onChange={(e) => handleUpdate('color', e.target.value)} className="h-8" />
                      </div>
                      <SavedColorSwatches onSelectColor={handleApplySavedColor} />
                  </div>
                  <div>
                    <Label htmlFor="text-content">Content</Label>
                    <Input id="text-content" type="text" value={selectedElement.data.text} onChange={(e) => handleUpdate('text', e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="font-family">Font</Label>
                    <Select value={selectedElement.data.fontFamily || 'Inter'} onValueChange={(val) => handleUpdate('fontFamily', val)}>
                      <SelectTrigger id="font-family">
                        <SelectValue placeholder="Select font" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Inter">Inter</SelectItem>
                        <SelectItem value="serif">Serif</SelectItem>
                        <SelectItem value="monospace">Monospace</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="font-size">Font Size</Label>
                      <Input id="font-size" type="number" value={selectedElement.data.fontSize} onChange={(e) => handleUpdate('fontSize', parseInt(e.target.value))} />
                    </div>
                  </div>
                   <div className="space-y-2">
                      <Label htmlFor="letter-spacing">Letter Spacing ({selectedElement.data.letterSpacing || 0}px)</Label>
                      <Slider id="letter-spacing" min={-10} max={20} step={0.1} value={[selectedElement.data.letterSpacing || 0]} onValueChange={([val]) => handleUpdateThrottled('letterSpacing', val)} onValueCommit={([val]) => handleUpdate('letterSpacing', val)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="line-height">Line Height ({selectedElement.data.lineHeight || 1.2})</Label>
                      <Slider id="line-height" min={0.5} max={3} step={0.1} value={[selectedElement.data.lineHeight || 1.2]} onValueChange={([val]) => handleUpdateThrottled('lineHeight', val)} onValueCommit={([val]) => handleUpdate('lineHeight', val)} />
                    </div>
                  <div className='flex gap-2'>
                    <ToggleGroup type="multiple" defaultValue={[selectedElement.data.fontWeight || 'normal', selectedElement.data.fontStyle || 'normal']}>
                      <ToggleGroupItem value="bold" aria-label="Toggle bold" onClick={() => handleToggle('fontWeight')} >
                        <Bold className="h-4 w-4" />
                      </ToggleGroupItem>
                      <ToggleGroupItem value="italic" aria-label="Toggle italic" onClick={() => handleToggle('fontStyle')} >
                        <Italic className="h-4 w-4" />
                      </ToggleGroupItem>
                    </ToggleGroup>
                     <ToggleGroup type="single" value={selectedElement.data.textAlign || 'left'} onValueChange={(value: TextAlign) => value && handleUpdate('textAlign', value)} aria-label="Text alignment">
                        <ToggleGroupItem value="left" aria-label="Left aligned"><AlignLeft className="h-4 w-4" /></ToggleGroupItem>
                        <ToggleGroupItem value="center" aria-label="Center aligned"><AlignCenter className="h-4 w-4" /></ToggleGroupItem>
                        <ToggleGroupItem value="right" aria-label="Right aligned"><AlignRight className="h-4 w-4" /></ToggleGroupItem>
                    </ToggleGroup>
                  </div>
                </AccordionContent>
            </AccordionItem>
        )}

        {hasPathProperties && (
            <AccordionItem value="path">
                <AccordionTrigger className='px-6'>Path</AccordionTrigger>
                <AccordionContent className="px-6 space-y-4">
                    <div>
                        <Label htmlFor="fillColor">Fill Color</Label>
                        <div className="flex items-center gap-2">
                          <Input id="fillColor" className="p-1 h-8" type="color" value={selectedElement.data.fillColor} onChange={(e) => handleUpdate('fillColor', e.target.value)} />
                          <Input type="text" value={selectedElement.data.fillColor} onChange={(e) => handleUpdate('fillColor', e.target.value)} className="h-8" />
                        </div>
                        <SavedColorSwatches onSelectColor={handleApplySavedColor} />
                    </div>
                    <Separator />
                    <h4 className="font-medium">Stroke</h4>

                     <div className='grid grid-cols-2 gap-4'>
                        <div>
                        <Label htmlFor="strokeColor">Color</Label>
                        <div className="flex items-center gap-2">
                            <Input id="strokeColor" className="p-1 h-8" type="color" value={selectedElement.data.strokeColor} onChange={(e) => handleUpdate('strokeColor', e.target.value)} />
                            <Input type="text" value={selectedElement.data.strokeColor} onChange={(e) => handleUpdate('strokeColor', e.target.value)} className="h-8" />
                        </div>
                        </div>
                        <div>
                            <Label htmlFor="stroke-style">Style</Label>
                            <Select value={selectedElement.data.strokeStyle || 'solid'} onValueChange={(val: StrokeStyle) => handleUpdate('strokeStyle', val)}>
                            <SelectTrigger id="stroke-style">
                                <SelectValue placeholder="Select style" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="solid">Solid</SelectItem>
                                <SelectItem value="dashed">Dashed</SelectItem>
                                <SelectItem value="dotted">Dotted</SelectItem>
                            </SelectContent>
                            </Select>
                        </div>
                    </div>

                   <Label htmlFor="stroke-width">Stroke Width ({Math.round(selectedElement.data.strokeWidth || 2)})</Label>
                  <Slider id="stroke-width" min={0} max={50} step={1} value={[selectedElement.data.strokeWidth || 0]} onValueChange={([val]) => handleUpdateThrottled('strokeWidth', val)} onValueCommit={([val]) => handleUpdate('strokeWidth', val)}/>
                </AccordionContent>
            </AccordionItem>
        )}
      </Accordion>
    );
  };

  return (
    <aside onMouseDown={(e) => e.stopPropagation()} className="hidden lg:flex flex-col w-80 bg-background border-l overflow-y-auto">
      {selectedElements.length > 0 ? (
          selectedElements.length === 1 ? renderElementProperties() : (
            <div className='p-6'>
                <h3 className="text-lg font-semibold">Multiple Items Selected</h3>
                <p className='text-sm text-muted-foreground'>{selectedElements.length} items</p>
            </div>
          )
      ) : (
        <div className='p-6 space-y-6'>
            <div>
                <h3 className="text-lg font-semibold">Canvas</h3>
                <Separator className='my-4' />
                <div className="space-y-4">
                    <h4 className="font-medium">Background</h4>
                    <BackgroundPanel style={background} onUpdate={setBackground} />
                </div>
            </div>
        </div>
      )}
    </aside>
  );
}
