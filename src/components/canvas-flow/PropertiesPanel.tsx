// @/components/canvas-flow/PropertiesPanel.tsx
'use client';

import { useContext } from 'react';
import { CanvasContext, FontWeight, FontStyle, TextAlign } from './CanvasProvider';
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
import { Bold, Italic, AlignLeft, AlignCenter, AlignRight } from 'lucide-react';
import { Button } from '../ui/button';

export function PropertiesPanel() {
  const { getSelectedElement, updateElement, backgroundColor, setBackgroundColor } = useContext(CanvasContext);
  const selectedElement = getSelectedElement();

  const handleUpdate = (prop: string, value: any) => {
    if (selectedElement) {
      if (['color', 'fillColor', 'fontSize', 'text', 'borderRadius', 'strokeWidth', 'fontFamily', 'fontWeight', 'fontStyle', 'textAlign'].includes(prop)) {
        updateElement(selectedElement.id, { data: { ...selectedElement.data, [prop]: value } });
      } else {
        updateElement(selectedElement.id, { [prop]: value });
      }
    }
  };

  const handleToggle = (prop: 'fontWeight' | 'fontStyle', value: string) => {
    if (!selectedElement || selectedElement.type !== 'text') return;
    const currentVal = selectedElement.data[prop];
    const defaultVal = prop === 'fontWeight' ? 'normal' : 'normal';
    const activeVal = prop === 'fontWeight' ? 'bold' : 'italic';
    handleUpdate(prop, currentVal === activeVal ? defaultVal : activeVal)
  }
  
  const renderElementProperties = () => {
    if (!selectedElement) return null;

    const hasAppearance = ['rect', 'circle', 'triangle', 'line', 'text', 'path'].includes(selectedElement.type);
    const hasTransform = selectedElement.type !== 'path';

    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold capitalize">{selectedElement.type} Properties</h3>
          <p className="text-xs text-muted-foreground">ID: {selectedElement.id}</p>
        </div>
        <Separator />

        {hasTransform && (
          <div className="space-y-4">
            <h4 className="font-medium">Transform</h4>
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
              <Slider id="rotation" min={0} max={360} step={1} value={[selectedElement.rotation]} onValueChange={([val]) => handleUpdate('rotation', val)} />
            </div>
          </div>
        )}

        {hasAppearance && (
            <>
                <Separator />
                <div className="space-y-4">
                    <h4 className="font-medium">Appearance</h4>
                    <div>
                        <Label htmlFor="color">{selectedElement.type === 'path' ? 'Stroke Color' : 'Color'}</Label>
                        <div className="flex items-center gap-2">
                          <Input id="color" className="p-1 h-8" type="color" value={selectedElement.data.color} onChange={(e) => handleUpdate('color', e.target.value)} />
                          <Input type="text" value={selectedElement.data.color} onChange={(e) => handleUpdate('color', e.target.value)} className="h-8" />
                        </div>
                    </div>
                </div>
            </>
        )}
        
        {selectedElement.type === 'rect' && (
          <div className="space-y-2">
            <Label htmlFor="border-radius">Border Radius ({Math.round(selectedElement.data.borderRadius || 0)})</Label>
            <Slider id="border-radius" min={0} max={Math.min(selectedElement.width, selectedElement.height) / 2} step={1} value={[selectedElement.data.borderRadius || 0]} onValueChange={([val]) => handleUpdate('borderRadius', val)} />
          </div>
        )}

        {selectedElement.type === 'text' && (
          <>
            <Separator />
            <div className="space-y-4">
              <h4 className="font-medium">Text</h4>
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
              <div className='flex gap-2'>
                <ToggleGroup type="multiple" value={[selectedElement.data.fontWeight || 'normal', selectedElement.data.fontStyle || 'normal']}>
                  <ToggleGroupItem value="bold" aria-label="Toggle bold" onClick={() => handleToggle('fontWeight', 'bold')} >
                    <Bold className="h-4 w-4" />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="italic" aria-label="Toggle italic" onClick={() => handleToggle('fontStyle', 'italic')} >
                    <Italic className="h-4 w-4" />
                  </ToggleGroupItem>
                </ToggleGroup>
                 <ToggleGroup type="single" value={selectedElement.data.textAlign || 'left'} onValueChange={(value: TextAlign) => value && handleUpdate('textAlign', value)} aria-label="Text alignment">
                    <ToggleGroupItem value="left" aria-label="Left aligned"><AlignLeft className="h-4 w-4" /></ToggleGroupItem>
                    <ToggleGroupItem value="center" aria-label="Center aligned"><AlignCenter className="h-4 w-4" /></ToggleGroupItem>
                    <ToggleGroupItem value="right" aria-label="Right aligned"><AlignRight className="h-4 w-4" /></ToggleGroupItem>
                </ToggleGroup>
              </div>
            </div>
          </>
        )}

        {selectedElement.type === 'path' && (
          <div className="space-y-4">
            <div>
              <Label htmlFor="fillColor">Fill Color</Label>
              <div className="flex items-center gap-2">
                <Input id="fillColor" className="p-1 h-8" type="color" value={selectedElement.data.fillColor} onChange={(e) => handleUpdate('fillColor', e.target.value)} />
                <Input type="text" value={selectedElement.data.fillColor} onChange={(e) => handleUpdate('fillColor', e.target.value)} className="h-8" />
              </div>
            </div>
             <Label htmlFor="stroke-width">Stroke Width ({Math.round(selectedElement.data.strokeWidth || 2)})</Label>
            <Slider id="stroke-width" min={1} max={50} step={1} value={[selectedElement.data.strokeWidth || 2]} onValueChange={([val]) => handleUpdate('strokeWidth', val)} />
          </div>
        )}
      </div>
    );
  };

  return (
    <aside onMouseDown={(e) => e.stopPropagation()} className="hidden lg:flex flex-col w-80 bg-card border-l p-6 overflow-y-auto">
      {selectedElement ? (
        renderElementProperties()
      ) : (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Canvas</h3>
           <div>
              <Label htmlFor="canvas-bg">Background Color</Label>
              <div className="flex items-center gap-2">
                <Input id="canvas-bg" className="p-1 h-8" type="color" value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)} />
                <Input type="text" value={backgroundColor} onChange={(e) => setBackgroundColor(e.target.value)} className="h-8" />
              </div>
          </div>
        </div>
      )}
    </aside>
  );
}
