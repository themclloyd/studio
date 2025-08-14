// @/components/canvas-flow/CanvasProvider.tsx
'use client';

import React, { createContext, useState, useCallback, ReactNode } from 'react';

export type ElementType = 'text' | 'rect' | 'circle' | 'image' | 'triangle' | 'line';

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
  selectedElementId: string | null;
  selectElement: (id: string) => void;
  deselectAll: () => void;
  getSelectedElement: () => CanvasElement | null;
  canvasSize: { width: number; height: number };
  backgroundColor: string;
  setBackgroundColor: (color: string) => void;
}

export const CanvasContext = createContext<CanvasContextType>({} as CanvasContextType);

export const CanvasProvider = ({ children }: { children: ReactNode }) => {
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [canvasSize] = useState({ width: 800, height: 600 });
  const [backgroundColor, setBackgroundColor] = useState('#ffffff');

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
  
  const selectElement = (id: string) => {
    setSelectedElementId(id);
  };

  const deselectAll = () => {
    setSelectedElementId(null);
  }

  const getSelectedElement = useCallback(() => {
    return elements.find(el => el.id === selectedElementId) || null;
  }, [elements, selectedElementId]);

  const value = {
    elements,
    addElement,
    updateElement,
    selectedElementId,
    selectElement,
    deselectAll,
    getSelectedElement,
    canvasSize,
    backgroundColor,
    setBackgroundColor,
  };

  return <CanvasContext.Provider value={value}>{children}</CanvasContext.Provider>;
};
