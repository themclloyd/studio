
// @/components/canvas-flow/Canvas.tsx
'use client';

import React, { useContext, useRef } from 'react';
import { CanvasContext, CanvasElement } from './CanvasProvider';
import { cn } from '@/lib/utils';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu';
import { CanvasItem } from './CanvasItem';

const SvgDefs = ({ elements }: { elements: CanvasElement[] }) => {
    const masks = elements.filter(el => elements.some(e => e.maskedBy === el.id));
  
    return (
      <svg width="0" height="0" className="absolute">
        <defs>
          {masks.map(mask => {
            const commonProps = {
              x: mask.x,
              y: mask.y,
              width: mask.width,
              height: mask.height,
              transform: `rotate(${mask.rotation} ${mask.x + mask.width / 2} ${mask.y + mask.height / 2})`,
            };
  
            return (
              <clipPath key={mask.id} id={`clip-${mask.id}`}>
                {mask.type === 'rect' && (
                  <rect {...commonProps} rx={mask.data.borderRadius || 0} />
                )}
                {mask.type === 'circle' && (
                  <ellipse cx={mask.x + mask.width/2} cy={mask.y + mask.height/2} rx={mask.width/2} ry={mask.height/2} transform={commonProps.transform} />
                )}
                {mask.type === 'triangle' && (
                    <polygon points={`${mask.x + mask.width/2},${mask.y} ${mask.x},${mask.y+mask.height} ${mask.x+mask.width},${mask.y+mask.height}`} transform={commonProps.transform} />
                )}
                {mask.type === 'path' && (
                  <path d={mask.data.path} transform={`translate(${mask.x}, ${mask.y}) scale(${mask.width}/24, ${mask.height}/24) rotate(${mask.rotation} 12 12)`}/>
                )}
                {mask.type === 'text' && (
                     <text
                        x={mask.x + (mask.data.textAlign === 'center' ? mask.width/2 : (mask.data.textAlign === 'right' ? mask.width : 0))}
                        y={mask.y + (mask.data.fontSize || 0)} // Approximate vertical alignment
                        fontFamily={mask.data.fontFamily}
                        fontSize={mask.data.fontSize}
                        fontWeight={mask.data.fontWeight}
                        fontStyle={mask.data.fontStyle}
                        textAnchor={mask.data.textAlign === 'center' ? 'middle' : (mask.data.textAlign === 'right' ? 'end' : 'start')}
                        transform={commonProps.transform}
                        style={{ whiteSpace: 'pre' }}
                    >
                        {mask.data.text}
                    </text>
                )}
              </clipPath>
            );
          })}
        </defs>
      </svg>
    );
  };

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
  
  const maskIds = new Set(elements.map(e => e.maskedBy).filter(Boolean));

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
      <SvgDefs elements={elements} />
      {elements.filter(el => !maskIds.has(el.id)).map((el) => (
        <CanvasItem key={el.id} element={el} />
      ))}
    </div>
  );
}
