// @/components/canvas-flow/Canvas.tsx
'use client';

import React, { useContext, useRef } from 'react';
import { CanvasContext, CanvasElement } from './CanvasProvider';
import { cn } from '@/lib/utils';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu';
import { CanvasItem } from './CanvasItem';


export function Canvas() {
  const { elements, canvasSize, background, deselectAll, activeTool } = useContext(CanvasContext);
  const canvasRef = useRef<HTMLDivElement>(null);

  const getBackgroundStyle = () => {
    if (background.type === 'image') {
      return { backgroundImage: `url(${background.value})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
    if (background.type === 'gradient' && background.gradient) {
      const { type, angle, colors } = background.gradient;
      const colorStops = colors.map(c => `${c.color} ${c.stop}%`).join(', ');
      if (type === 'radial') {
        return { background: `radial-gradient(circle, ${colorStops})` };
      }
      return { background: `linear-gradient(${angle}deg, ${colorStops})` };
    }
    return { background: background.value };
  };

  return (
    <div
      id="canvas"
      ref={canvasRef}
      className={cn("relative bg-white shadow-lg", {
        'cursor-crosshair': activeTool === 'pen',
        'cursor-default': activeTool !== 'pen',
      })}
      style={{
        width: `${canvasSize.width}px`,
        height: `${canvasSize.height}px`,
        ...getBackgroundStyle(),
      }}
      onMouseDown={deselectAll}
    >
      {elements.map((el) => (
        <CanvasItem key={el.id} element={el} />
      ))}
    </div>
  );
}
