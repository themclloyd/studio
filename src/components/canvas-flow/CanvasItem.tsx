
// @/components/canvas-flow/CanvasItem.tsx
'use client';

import React, { useContext, useRef } from 'react';
import { CanvasContext, CanvasElement } from './CanvasProvider';
import { cn } from '@/lib/utils';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu';

const ResizeHandle = ({ onMouseDown, className, cursor }: { onMouseDown: React.MouseEventHandler, className: string, cursor: string }) => (
  <div
    className={cn("absolute w-3.5 h-3.5 bg-white border-2 border-primary rounded-full", className)}
    onMouseDown={onMouseDown}
    style={{ transform: 'translate(-50%, -50%)', cursor }}
  />
);

const RotationHandle = ({ onMouseDown }: { onMouseDown: React.MouseEventHandler }) => (
  <>
    <div className="absolute left-1/2 -top-6 w-px h-6 bg-primary" style={{ transform: 'translateX(-50%)' }} />
    <div
      className="absolute left-1/2 -top-10 w-4 h-4 bg-white border-2 border-primary rounded-full cursor-alias"
      onMouseDown={onMouseDown}
      style={{ transform: 'translate(-50%, -50%)' }}
    />
  </>
);

// Helper function to create a smooth SVG path from points
function pointsToSvgPath(points: { x: number; y: number }[]): string {
    if (points.length < 2) {
      return '';
    }
  
    let path = `M ${points[0].x} ${points[0].y}`;
  
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const midPoint = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      path += ` Q ${p1.x},${p1.y} ${midPoint.x},${midPoint.y}`;
    }
    path += ` L ${points[points.length - 1].x} ${points[points.length - 1].y}`;
    return path;
}

const PathNode = ({ onMouseDown, x, y }: { onMouseDown: React.MouseEventHandler, x: number, y: number }) => (
    <div 
        className="absolute w-3 h-3 bg-primary border-2 border-white rounded-full cursor-move"
        style={{ left: x, top: y, transform: 'translate(-50%, -50%)' }}
        onMouseDown={onMouseDown}
    />
);


export const CanvasItem = ({ element }: { element: CanvasElement }) => {
  const { selectedElementIds, selectElement, updateElement, updateMultipleElements, deleteElement, bringForward, sendBackward, isDrawing, zoom, activeTool, getSelectedElements, createMask, removeMask } = useContext(CanvasContext);
  const isSelected = selectedElementIds.includes(element.id);
  const itemRef = useRef<HTMLDivElement>(null);

  if (element.isHidden) return null;

  const handleSelectAndDragStart = (e: React.MouseEvent) => {
    if (isDrawing || element.isLocked) return;
    
    const target = e.target as HTMLElement;

    if (activeTool === 'directSelect' && !target.classList.contains('cursor-move')) {
      return;
    }

    e.stopPropagation();
    
    // This logic handles selection BEFORE starting the drag
    if (!selectedElementIds.includes(element.id)) {
        selectElement(element.id, e.shiftKey);
    }
  
    const initialMouseX = e.clientX;
    const initialMouseY = e.clientY;
    
    const selectedElements = getSelectedElements();
    const initialPositions = selectedElements.map(el => ({ id: el.id, x: el.x, y: el.y }));
    
    let finalPositions = [...initialPositions];

    if (itemRef.current) {
        itemRef.current.style.cursor = 'grabbing';
    }

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const dx = (moveEvent.clientX - initialMouseX) / zoom;
      const dy = (moveEvent.clientY - initialMouseY) / zoom;

      const updatedPositions = initialPositions.map(initial => ({
        id: initial.id,
        x: initial.x + dx,
        y: initial.y + dy
      }));
      
      finalPositions = updatedPositions;
      updateMultipleElements(updatedPositions, false);
    };
  
    const handleMouseUp = () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        
        if (itemRef.current) {
            itemRef.current.style.cursor = 'grab';
        }

        const hasMoved = finalPositions.some((final, index) => {
          const initial = initialPositions[index];
          return final.x !== initial.x || final.y !== initial.y;
        });
        
        if (hasMoved) {
            updateMultipleElements(finalPositions, true);
        }
    };
  
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };
  
  
  const handleResizeStart = (e: React.MouseEvent, corner: 'tl' | 'tr' | 'bl' | 'br') => {
    e.stopPropagation();
    
    const selectedElements = getSelectedElements();
    if (selectedElements.length !== 1) return;
    const initialElement = selectedElements[0];

    const rad = (initialElement.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const center = { 
        x: initialElement.x + initialElement.width / 2, 
        y: initialElement.y + initialElement.height / 2 
    };

    const getPivot = () => {
        const oppositeCornerX = center.x + (corner.includes('l') ? initialElement.width/2 : -initialElement.width/2) * cos - (corner.includes('t') ? initialElement.height/2 : -initialElement.height/2) * sin;
        const oppositeCornerY = center.y + (corner.includes('l') ? initialElement.width/2 : -initialElement.width/2) * sin + (corner.includes('t') ? initialElement.height/2 : -initialElement.height/2) * cos;
        return { x: oppositeCornerX, y: oppositeCornerY };
    }
    
    const pivot = getPivot();
    let finalState = { ...initialElement };

    const handleMouseMove = (moveEvent: MouseEvent) => {
        const canvasRect = (document.getElementById('canvas')?.getBoundingClientRect() ?? { left: 0, top: 0 });
        const mx = (moveEvent.clientX - canvasRect.left) / zoom;
        const my = (moveEvent.clientY - canvasRect.top) / zoom;
        
        const rotatedMouseX = (mx - pivot.x) * Math.cos(-rad) - (my - pivot.y) * Math.sin(-rad);
        const rotatedMouseY = (mx - pivot.x) * Math.sin(-rad) + (my - pivot.y) * Math.cos(-rad);

        let newWidth = Math.abs(rotatedMouseX);
        let newHeight = Math.abs(rotatedMouseY);

        if (moveEvent.shiftKey) {
            const originalAspectRatio = initialElement.width / initialElement.height;
            if (newWidth / newHeight > originalAspectRatio) {
                newHeight = newWidth / originalAspectRatio;
            } else {
                newWidth = newHeight * originalAspectRatio;
            }
        }
        
        if (newWidth < 5) newWidth = 5;
        if (newHeight < 5) newHeight = 5;

        const newCenterX = pivot.x + (rotatedMouseX / 2) * cos - (rotatedMouseY / 2) * sin;
        const newCenterY = pivot.y + (rotatedMouseX / 2) * sin + (rotatedMouseY / 2) * cos;
        
        const newX = newCenterX - newWidth / 2;
        const newY = newCenterY - newHeight / 2;
        
        finalState = { ...initialElement, x: newX, y: newY, width: newWidth, height: newHeight };
        updateElement(initialElement.id, { x: newX, y: newY, width: newWidth, height: newHeight }, false);
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      updateElement(finalState.id, { x: finalState.x, y: finalState.y, width: finalState.width, height: finalState.height }, true);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };
  
  const handleRotateStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!itemRef.current) return;
    
    const box = itemRef.current.getBoundingClientRect();
    const centerX = box.left + (box.width / 2);
    const centerY = box.top + (box.height / 2);
    const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
    const initialRotation = element.rotation;

    let finalRotation = initialRotation;

    const handleMouseMove = (moveEvent: MouseEvent) => {
        const currentAngle = Math.atan2(moveEvent.clientY - centerY, moveEvent.clientX - centerX) * (180 / Math.PI);
        let newRotation = initialRotation + (currentAngle - startAngle);
        if (moveEvent.shiftKey) {
            newRotation = Math.round(newRotation / 15) * 15;
        }
        finalRotation = newRotation;
        updateElement(element.id, { rotation: newRotation }, false);
    };

    const handleMouseUp = () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        updateElement(element.id, { rotation: finalRotation }, true);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleNodeDragStart = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    const initialMouseX = e.clientX;
    const initialMouseY = e.clientY;
    const originalPoints = [...element.data.points!];
    
    let finalPoints = originalPoints;

    const handleMouseMove = (moveEvent: MouseEvent) => {
        const dx = (moveEvent.clientX - initialMouseX) / zoom;
        const dy = (moveEvent.clientY - initialMouseY) / zoom;

        const newPoints = originalPoints.map((p, i) => {
            if (i === index) {
                return { x: p.x + dx, y: p.y + dy };
            }
            return p;
        });
        finalPoints = newPoints;
        updateElement(element.id, { data: { ...element.data, points: newPoints } }, false);
    };

    const handleMouseUp = () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        // Final update to record history. This also recalculates bounding box.
        updateElement(element.id, { data: { ...element.data, points: finalPoints } }, true);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };
  
  const commonStyle: React.CSSProperties = {
    position: 'absolute',
    left: element.x,
    top: element.y,
    width: element.width,
    height: element.height,
    transform: `rotate(${element.rotation}deg)`,
    mixBlendMode: element.data.blendMode,
    clipPath: element.maskedBy ? `url(#clip-${element.maskedBy})` : 'none',
  };

  const wrapperStyle: React.CSSProperties = {
    ...commonStyle,
    transformOrigin: 'center center',
    outline: isSelected && activeTool !== 'directSelect' ? '2px solid hsl(var(--primary))' : 'none',
    outlineOffset: '4px',
    cursor: element.isLocked ? 'not-allowed' : (activeTool === 'select' ? 'grab' : 'default'),
  };
  
  const pathWrapperStyle: React.CSSProperties = {
    ...commonStyle,
    transformOrigin: 'top left', // Paths should rotate around their top-left corner
    outline: isSelected && activeTool !== 'directSelect' ? '2px solid hsl(var(--primary))' : 'none',
    outlineOffset: '4px',
    cursor: element.isLocked ? 'not-allowed' : (activeTool === 'select' ? 'grab' : 'default'),
  };

  const getBackgroundStyle = (bg: any) => {
    if (!bg) return {};
    if (bg.type === 'image') {
      return { backgroundImage: `url(${bg.value})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
    if (bg.type === 'gradient' && bg.gradient) {
      const { type, angle, colors } = bg.gradient;
      const colorStops = colors.map((c: any) => `${c.color} ${c.stop}%`).join(', ');
      if (type === 'radial') {
        return { background: `radial-gradient(circle, ${colorStops})` };
      }
      return { background: `linear-gradient(${angle}deg, ${colorStops})` };
    }
    return { background: bg.value };
  };

  const getFilterStyle = () => {
    if (element.type !== 'image' || !element.data.filters) return {};
    const { blur, brightness, contrast, saturate, grayscale, sepia, invert, hueRotate } = element.data.filters;
    const filterString = [
      `blur(${blur}px)`,
      `brightness(${brightness}%)`,
      `contrast(${contrast}%)`,
      `saturate(${saturate}%)`,
      `grayscale(${grayscale}%)`,
      `sepia(${sepia}%)`,
      `invert(${invert}%)`,
      `hue-rotate(${hueRotate}deg)`,
    ].join(' ');
    return { filter: filterString };
  };
  
  const getStrokeDashArray = (style: string | undefined, width: number) => {
      if (!style || !width) return 'none';
      switch (style) {
          case 'dashed':
              return `${width * 2} ${width}`;
          case 'dotted':
              return `0 ${width * 1.5}`;
          default:
              return 'none';
      }
  }


  const renderElement = () => {
    const strokeWidth = element.data.strokeWidth || 0;
    const strokeStyle = element.data.strokeStyle || 'solid';
    const contentStyle: React.CSSProperties = { 
        width: '100%', 
        height: '100%', 
        ...getBackgroundStyle(element.data.background),
        borderStyle: strokeStyle,
        borderWidth: `${strokeWidth}px`,
        borderColor: element.data.strokeColor,
        ...getFilterStyle(),
    };

    switch (element.type) {
      case 'rect':
        return <div style={{ ...contentStyle, borderRadius: `${element.data.borderRadius || 0}px` }} />;
      case 'circle':
        return <div style={{ ...contentStyle, borderRadius: '50%' }} />;
      case 'text':
        return (
            <p
              style={{
                width: '100%',
                height: '100%',
                color: element.data.color,
                fontFamily: element.data.fontFamily,
                fontSize: `${element.data.fontSize}px`,
                fontWeight: element.data.fontWeight,
                fontStyle: element.data.fontStyle,
                textAlign: element.data.textAlign,
                letterSpacing: `${element.data.letterSpacing || 0}px`,
                lineHeight: element.data.lineHeight || 1.2,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                WebkitTextStroke: `${strokeWidth}px ${element.data.strokeColor}`,
              }}
            >
              {element.data.text}
            </p>
        );
      case 'image':
        return <div style={{ ...contentStyle, backgroundImage: `url(${element.data.src})`, backgroundSize: 'cover', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' }} draggable="false" />
      case 'triangle':
        return (
            <div style={{...contentStyle, clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',  border: 'none' /* Handled by wrapper */ }} >
                 <div style={{
                    width: '100%',
                    height: '100%',
                    clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
                    ...getBackgroundStyle(element.data.background),
                    // Triangles need an inner div to handle border correctly with clip-path
                    borderStyle: element.data.strokeStyle,
                    borderWidth: `${strokeWidth}px`,
                    borderColor: element.data.strokeColor,
                 }}/>
            </div>
        )
      case 'line':
        return (
          <div style={{ ...contentStyle, backgroundColor: element.data.strokeColor }} />
        )
      case 'path':
        if (!element.data.path && !element.data.points) return null;
        return (
          <svg
            viewBox={element.data.path ? "0 0 24 24" : `0 0 ${element.width} ${element.height}`}
            style={{ width: '100%', height: '100%', overflow: 'visible' }}
            preserveAspectRatio="none"
          >
            <path
              d={element.data.path || pointsToSvgPath(element.data.points!)}
              fill={element.data.fillColor || 'transparent'}
              stroke={element.data.strokeColor}
              strokeWidth={element.data.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              strokeDasharray={getStrokeDashArray(element.data.strokeStyle, element.data.strokeWidth)}
            />
          </svg>
        );
      default:
        return null;
    }
  };
  
  const showResizeAndRotateHandles = isSelected && !element.isLocked && activeTool === 'select' && selectedElementIds.length === 1;
  const showPathNodes = isSelected && !element.isLocked && element.type === 'path' && element.data.points && activeTool === 'directSelect';
  const selectedElements = getSelectedElements();
  const canMask = selectedElements.length === 2 && 
                  selectedElements.some(el => el.type === 'image') &&
                  selectedElements.some(el => el.type !== 'image');


  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div 
          ref={itemRef} 
          style={element.type === 'path' ? pathWrapperStyle : wrapperStyle} 
          onMouseDown={handleSelectAndDragStart} 
          onClick={(e) => { 
            e.stopPropagation();
            if (activeTool === 'select' || activeTool === 'directSelect') { 
              selectElement(element.id, e.shiftKey)
            }
          }}
        >
            {renderElement()}
            {showResizeAndRotateHandles && (
              <>
                <RotationHandle onMouseDown={handleRotateStart}/>
                <ResizeHandle className="top-0 left-0" cursor="nwse-resize" onMouseDown={(e) => handleResizeStart(e, 'tl')} />
                <ResizeHandle className="top-0 right-0" cursor="nesw-resize" onMouseDown={(e) => handleResizeStart(e, 'tr')} />
                <ResizeHandle className="bottom-0 left-0" cursor="nesw-resize" onMouseDown={(e) => handleResizeStart(e, 'bl')} />
                <ResizeHandle className="bottom-0 right-0" cursor="nwse-resize" onMouseDown={(e) => handleResizeStart(e, 'br')} />
              </>
            )}
             {showPathNodes && element.data.points?.map((point, index) => (
                <PathNode 
                    key={index} 
                    x={point.x} 
                    y={point.y} 
                    onMouseDown={(e) => handleNodeDragStart(e, index)}
                />
            ))}
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent onFocusOutside={(e) => e.preventDefault()} onClick={(e) => e.stopPropagation()}>
        {canMask && <ContextMenuItem onClick={createMask}>Create Mask</ContextMenuItem>}
        {element.maskedBy && <ContextMenuItem onClick={removeMask}>Remove Mask</ContextMenuItem>}
        <ContextMenuItem onClick={() => bringForward(element.id)}>Bring Forward</ContextMenuItem>
        <ContextMenuItem onClick={() => sendBackward(element.id)}>Send Backward</ContextMenuItem>
        <ContextMenuItem className="text-red-500" onClick={() => deleteElement(element.id)}>Delete</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
};
