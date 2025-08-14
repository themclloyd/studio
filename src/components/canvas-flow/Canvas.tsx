// @/components/canvas-flow/Canvas.tsx
'use client';

import React, { useContext, useRef } from 'react';
import { CanvasContext, CanvasElement } from './CanvasProvider';
import { cn } from '@/lib/utils';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu';

const ResizeHandle = ({ onMouseDown, className }: { onMouseDown: React.MouseEventHandler, className: string }) => (
  <div
    className={cn("absolute w-3 h-3 bg-white border border-blue-500 rounded-full", className)}
    onMouseDown={onMouseDown}
    style={{ transform: 'translate(-50%, -50%)' }}
  />
);

const RotationHandle = ({ onMouseDown }: { onMouseDown: React.MouseEventHandler }) => (
  <>
    <div className="absolute left-1/2 -top-4 w-px h-4 bg-blue-500" style={{ transform: 'translateX(-50%)' }} />
    <div
      className="absolute left-1/2 -top-8 w-4 h-4 bg-white border border-blue-500 rounded-full cursor-alias"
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

const CanvasItem = ({ element }: { element: CanvasElement }) => {
  const { selectedElementId, selectElement, updateElement, deleteElement, bringForward, sendBackward, isDrawing } = useContext(CanvasContext);
  const isSelected = selectedElementId === element.id;
  const itemRef = useRef<HTMLDivElement>(null);

  const handleSelectAndDragStart = (e: React.MouseEvent) => {
    if (isDrawing) return;
    e.stopPropagation();
    selectElement(element.id);

    const initialMouseX = e.clientX;
    const initialMouseY = e.clientY;
    const { x: initialElementX, y: initialElementY } = element;
    
    let lastRecordedX = initialElementX;
    let lastRecordedY = initialElementY;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - initialMouseX;
      const dy = moveEvent.clientY - initialMouseY;
      lastRecordedX = initialElementX + dx;
      lastRecordedY = initialElementY + dy;
      updateElement(element.id, { x: lastRecordedX, y: lastRecordedY }, false);
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      // Final update to record history
      updateElement(element.id, { x: lastRecordedX, y: lastRecordedY }, true);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };
  
  const handleResizeStart = (e: React.MouseEvent, corner: 'tl' | 'tr' | 'bl' | 'br') => {
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const { x, y, width, height, rotation } = element;
    
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    const rad = (rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    let lastRecordedState = { x, y, width, height };

    const handleMouseMove = (moveEvent: MouseEvent) => {
        let dx = moveEvent.clientX - startX;
        let dy = moveEvent.clientY - startY;

        // Rotate mouse delta to align with element's coordinate system
        const rotatedDx = dx * cos + dy * sin;
        const rotatedDy = dy * cos - dx * sin;

        let newWidth = width;
        let newHeight = height;

        if (corner.includes('r')) newWidth += rotatedDx;
        if (corner.includes('l')) newWidth -= rotatedDx;
        if (corner.includes('b')) newHeight += rotatedDy;
        if (corner.includes('t')) newHeight -= rotatedDy;
        
        if (newWidth < 10) newWidth = 10;
        if (newHeight < 10) newHeight = 10;
        
        const dw = newWidth - width;
        const dh = newHeight - height;

        let newX = x;
        let newY = y;
        
        if (corner.includes('l')) newX -= (rotatedDx * cos);
        if (corner.includes('r')) newX += (rotatedDx * cos);
        if (corner.includes('t')) newX -= (rotatedDy * -sin);
        if (corner.includes('b')) newX += (rotatedDy * -sin);
        
        if (corner.includes('l')) newY -= (rotatedDx * sin);
        if (corner.includes('r')) newY += (rotatedDx * sin);
        if (corner.includes('t')) newY -= (rotatedDy * cos);
        if (corner.includes('b')) newY += (rotatedDy * cos);
       
        const center_x_new = newX + (newWidth / 2);
        const center_y_new = newY + (newHeight / 2);
        
        const center_x_old = centerX;
        const center_y_old = centerY;
        
        const dcx = center_x_new - center_x_old;
        const dcy = center_y_new - center_y_old;
        
        newX = x + (dcx - (dcx*cos - dcy*sin));
        newY = y + (dcy - (dcx*sin + dcy*cos));

        lastRecordedState = { x: newX, y: newY, width: newWidth, height: newHeight };
        updateElement(element.id, lastRecordedState, false);
    };

    const handleMouseUp = () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        // Final update to record history
        updateElement(element.id, lastRecordedState, true);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };
  
  const handleRotateStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!itemRef.current) return;
    
    const box = itemRef.current.getBoundingClientRect();
    const centerX = box.left + box.width / 2;
    const centerY = box.top + box.height / 2;
    const startAngle = Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
    const initialRotation = element.rotation;

    let lastRecordedRotation = initialRotation;

    const handleMouseMove = (moveEvent: MouseEvent) => {
        const currentAngle = Math.atan2(moveEvent.clientY - centerY, moveEvent.clientX - centerX) * (180 / Math.PI);
        const rotation = initialRotation + (currentAngle - startAngle);
        lastRecordedRotation = rotation;
        updateElement(element.id, { rotation }, false);
    };

    const handleMouseUp = () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        // Final update to record history
        updateElement(element.id, { rotation: lastRecordedRotation }, true);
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
  };

  const wrapperStyle: React.CSSProperties = {
    ...commonStyle,
    transformOrigin: 'center center',
    outline: isSelected ? '1px solid hsl(var(--ring))' : 'none',
    outlineOffset: '2px',
    cursor: 'grab'
  };

  const getBackgroundStyle = (bg: any) => {
    if (!bg) return {};
    if (bg.type === 'image') {
      return { backgroundImage: `url(${bg.value})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
    return { background: bg.value };
  };

  const renderElement = () => {
    const contentStyle: React.CSSProperties = { width: '100%', height: '100%', ...getBackgroundStyle(element.data.background) };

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
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word'
              }}
            >
              {element.data.text}
            </p>
        );
      case 'image':
        return <div style={{ ...contentStyle, backgroundImage: `url(${element.data.src})`, backgroundSize: 'cover', backgroundPosition: 'center' }} draggable="false" />
      case 'triangle':
        return (
            <div style={{...contentStyle, clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)' }} />
        )
      case 'line':
        return (
          <div style={{ ...contentStyle }} />
        )
      case 'path':
        if (!element.data.points) return null;
        return (
          <svg
            viewBox={`0 0 ${element.width} ${element.height}`}
            style={{ width: '100%', height: '100%', overflow: 'visible', position: 'absolute', left: 0, top: 0 }}
          >
            <path
              d={pointsToSvgPath(element.data.points)}
              fill={element.data.fillColor || 'transparent'}
              stroke={element.data.color}
              strokeWidth={element.data.strokeWidth || 2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );
      default:
        return null;
    }
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div ref={itemRef} style={wrapperStyle} onMouseDown={handleSelectAndDragStart}>
            {renderElement()}
            {isSelected && (
              <>
                <RotationHandle onMouseDown={handleRotateStart}/>
                <ResizeHandle className="top-0 left-0 cursor-nwse-resize" onMouseDown={(e) => handleResizeStart(e, 'tl')} />
                <ResizeHandle className="top-0 right-0 cursor-nesw-resize" onMouseDown={(e) => handleResizeStart(e, 'tr')} />
                <ResizeHandle className="bottom-0 left-0 cursor-nesw-resize" onMouseDown={(e) => handleResizeStart(e, 'bl')} />
                <ResizeHandle className="bottom-0 right-0 cursor-nwse-resize" onMouseDown={(e) => handleResizeStart(e, 'br')} />
              </>
            )}
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent onFocusOutside={(e) => e.preventDefault()} onClick={(e) => e.stopPropagation()}>
        <ContextMenuItem onClick={() => bringForward(element.id)}>Bring Forward</ContextMenuItem>
        <ContextMenuItem onClick={() => sendBackward(element.id)}>Send Backward</ContextMenuItem>
        <ContextMenuItem className="text-red-500" onClick={() => deleteElement(element.id)}>Delete</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
};

export function Canvas() {
  const { elements, canvasSize, background, deselectAll, activeTool } = useContext(CanvasContext);
  const canvasRef = useRef<HTMLDivElement>(null);

  const getBackgroundStyle = () => {
    if (background.type === 'image') {
      return { backgroundImage: `url(${background.value})`, backgroundSize: 'cover', backgroundPosition: 'center' };
    }
    return { background: background.value };
  };

  return (
    <div
      id="canvas"
      ref={canvasRef}
      className={cn("relative bg-card shadow-lg", {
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
