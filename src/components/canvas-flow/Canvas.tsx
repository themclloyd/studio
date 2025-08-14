// @/components/canvas-flow/Canvas.tsx
'use client';

import React, { useContext, useRef, useState, useCallback, useEffect } from 'react';
import { CanvasContext, CanvasElement } from './CanvasProvider';

const CanvasItem = ({ element }: { element: CanvasElement }) => {
  const { selectedElementId, selectElement, updateElement } = useContext(CanvasContext);
  const isSelected = selectedElementId === element.id;
  const itemRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    selectElement(element.id);
    setIsDragging(true);
    const initialMouseX = e.clientX;
    const initialMouseY = e.clientY;
    const initialElementX = element.x;
    const initialElementY = element.y;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - initialMouseX;
      const dy = moveEvent.clientY - initialMouseY;
      updateElement(element.id, { x: initialElementX + dx, y: initialElementY + dy });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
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
    cursor: isDragging ? 'grabbing' : 'grab',
    outline: isSelected ? '2px solid hsl(var(--ring))' : 'none',
    outlineOffset: '4px',
    transition: isDragging ? 'none' : 'all 0.1s ease-in-out',
  };

  const renderElement = () => {
    switch (element.type) {
      case 'rect':
        return <div style={{ ...commonStyle, backgroundColor: element.data.color, borderRadius: '2px' }} onMouseDown={handleMouseDown} />;
      case 'text':
        return (
          <div style={commonStyle} onMouseDown={handleMouseDown}>
            <p
              style={{
                color: element.data.color,
                fontSize: `${element.data.fontSize}px`,
                width: '100%',
                height: '100%',
                textAlign: 'left',
              }}
            >
              {element.data.text}
            </p>
          </div>
        );
      case 'image':
        return (
          <div style={commonStyle} onMouseDown={handleMouseDown}>
            <img src={element.data.src} alt="canvas element" style={{ width: '100%', height: '100%', objectFit: 'cover' }} draggable="false" />
          </div>
        )
      default:
        return null;
    }
  };

  return <>{renderElement()}</>;
};

export function Canvas() {
  const { elements, canvasSize, backgroundColor, deselectAll } = useContext(CanvasContext);
  const canvasRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={canvasRef}
      className="relative bg-card shadow-lg"
      style={{
        width: `${canvasSize.width}px`,
        height: `${canvasSize.height}px`,
        backgroundColor: backgroundColor,
      }}
      onClick={deselectAll}
    >
      {elements.map((el) => (
        <CanvasItem key={el.id} element={el} />
      ))}
    </div>
  );
}
