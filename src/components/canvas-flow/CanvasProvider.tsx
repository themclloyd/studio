// @/components/canvas-flow/CanvasProvider.tsx
'use client';

import React, { createContext, useState, useCallback, ReactNode, useRef } from 'react';

export type ElementType = 'text' | 'rect' | 'circle' | 'image' | 'triangle' | 'line';
export type ActiveTool = 'select' | 'pen';

export interface CanvasElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  data: {
    text?: string;
    fontSize?: number;
    color?: string;
    src?: string;
    borderRadius?: number;
  };
}

interface CanvasContextType {
  elements: CanvasElement[];
  addElement: (type: ElementType, data: Partial<CanvasElement['data']>) => void;
  updateElement: (id: string, updates: Partial<CanvasElement>) => void;
  deleteElement: (id: string) => void;
  selectedElementId: string | null;
  selectElement: (id: string) => void;
  deselectAll: (e: React.MouseEvent) => void;
  getSelectedElement: () => CanvasElement | null;
  canvasSize: { width: number; height: number };
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;
  activeTool: ActiveTool;
  setActiveTool: (tool: ActiveTool) => void;
  bringForward: (id: string) => void;
  sendBackward: (id: string) => void;
  isDrawing: boolean;
  setIsDrawing: (isDrawing: boolean) => void;
}

export const CanvasContext = createContext<CanvasContextType>({} as CanvasContextType);

export const CanvasProvider = ({ children }: { children: ReactNode }) => {
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [canvasSize] = useState({ width: 800, height: 600 });
  const [backgroundColor, setBackgroundColor] = useState('#ffffff');
  const [activeTool, setActiveTool] = useState<ActiveTool>('select');
  const [isDrawing, setIsDrawing] = useState(false);
  const drawingElementRef = useRef<CanvasElement | null>(null);

  const addElement = useCallback((type: ElementType, data: Partial<CanvasElement['data']>) => {
    const newElement: CanvasElement = {
      id: crypto.randomUUID(),
      type,
      x: canvasSize.width / 2 - 100,
      y: canvasSize.height / 2 - 50,
      width: 200,
      height: 100,
      rotation: 0,
      data: {
        color: '#9F5BBA',
        fontSize: 24,
        text: 'Hello World',
        borderRadius: 0,
        ...data,
      },
    };

    if (type === 'text') {
      newElement.height = 40;
    } else if (type === 'triangle' || type === 'circle') {
      newElement.width = 150;
      newElement.height = 150;
    } else if (type === 'line') {
      newElement.height = 5;
    } else if (type === 'rect' && data.borderRadius && data.borderRadius > newElement.width/2-1) { // for circle
        newElement.width = 150;
        newElement.height = 150;
    }

    setElements((prev) => [...prev, newElement]);
    setSelectedElementId(newElement.id);
  }, [canvasSize]);

  const updateElement = useCallback((id: string, updates: Partial<CanvasElement>) => {
    setElements((prev) =>
      prev.map((el) => {
        if (el.id === id) {
          const updatedEl = { ...el, ...updates };
          if(updates.data) {
            updatedEl.data = { ...el.data, ...updates.data };
          }
          return updatedEl;
        }
        return el;
      })
    );
  }, []);

  const deleteElement = (id: string) => {
    setElements((prev) => prev.filter((el) => el.id !== id));
    if(selectedElementId === id) {
      setSelectedElementId(null);
    }
  }

  const reorderElement = (id: string, direction: 'forward' | 'backward') => {
    setElements(prev => {
      const index = prev.findIndex(el => el.id === id);
      if (index === -1) return prev;

      const newElements = [...prev];
      const [element] = newElements.splice(index, 1);

      if (direction === 'forward' && index < newElements.length) {
        newElements.splice(index + 1, 0, element);
      } else if (direction === 'backward' && index > 0) {
        newElements.splice(index - 1, 0, element);
      } else if (direction === 'forward') {
        newElements.push(element);
      } else if (direction === 'backward') {
        newElements.unshift(element);
      }
      
      return newElements;
    });
  }

  const bringForward = (id: string) => reorderElement(id, 'forward');
  const sendBackward = (id: string) => reorderElement(id, 'backward');
  
  const selectElement = (id: string) => {
    setSelectedElementId(id);
    setActiveTool('select');
  };

  const deselectAll = (e: React.MouseEvent) => {
    if (activeTool === 'select') {
      setSelectedElementId(null);
      return;
    }
    
    if(activeTool === 'pen') {
        setIsDrawing(true);
        const canvasRect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const startX = e.clientX - canvasRect.left;
        const startY = e.clientY - canvasRect.top;

        const newElement: CanvasElement = {
            id: crypto.randomUUID(),
            type: 'line',
            x: startX,
            y: startY,
            width: 0,
            height: 2,
            rotation: 0,
            data: { color: '#333333' }
        };
        drawingElementRef.current = newElement;
        setElements(prev => [...prev, newElement]);

        const handleMouseMove = (moveEvent: MouseEvent) => {
            if (!drawingElementRef.current) return;
            const currentX = moveEvent.clientX - canvasRect.left;
            const currentY = moveEvent.clientY - canvasRect.top;
            const dx = currentX - startX;
            const dy = currentY - startY;
            const width = Math.sqrt(dx * dx + dy * dy);
            const rotation = Math.atan2(dy, dx) * (180 / Math.PI);
            updateElement(drawingElementRef.current.id, { width, rotation });
        };
    
        const handleMouseUp = () => {
            setIsDrawing(false);
            drawingElementRef.current = null;
            setActiveTool('select');
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    }
  }

  const getSelectedElement = useCallback(() => {
    return elements.find(el => el.id === selectedElementId) || null;
  }, [elements, selectedElementId]);

  const value = {
    elements,
    addElement,
    updateElement,
    deleteElement,
    selectedElementId,
    selectElement,
    deselectAll,
    getSelectedElement,
    canvasSize,
    backgroundColor,
    setBackgroundColor,
    activeTool,
    setActiveTool,
    bringForward,
    sendBackward,
    isDrawing,
    setIsDrawing
  };

  return <CanvasContext.Provider value={value}>{children}</CanvasContext.Provider>;
};
