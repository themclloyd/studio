// @/components/canvas-flow/CanvasProvider.tsx
'use client';

import React, { createContext, useState, useCallback, ReactNode, useRef } from 'react';

export type ElementType = 'text' | 'rect' | 'circle' | 'image' | 'triangle' | 'line' | 'path';
export type ActiveTool = 'select' | 'pen';
export type FontWeight = 'normal' | 'bold';
export type FontStyle = 'normal' | 'italic';
export type TextAlign = 'left' | 'center' | 'right';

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
    fontFamily?: string;
    fontWeight?: FontWeight;
    fontStyle?: FontStyle;
    textAlign?: TextAlign;
    color?: string;
    fillColor?: string;
    src?: string;
    borderRadius?: number;
    points?: { x: number; y: number }[];
    strokeWidth?: number;
  };
}

interface HistoryState {
  elements: CanvasElement[];
  selectedElementId: string | null;
}

interface CanvasContextType {
  elements: CanvasElement[];
  addElement: (type: ElementType, data: Partial<CanvasElement['data']>) => void;
  updateElement: (id: string, updates: Partial<CanvasElement>, recordHistory?: boolean) => void;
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
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export const CanvasContext = createContext<CanvasContextType>({} as CanvasContextType);

function getBoundingBox(points: {x:number, y:number}[]) {
    if (points.length === 0) {
      return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 };
    }
    let minX = points[0].x;
    let minY = points[0].y;
    let maxX = points[0].x;
    let maxY = points[0].y;

    for (const point of points) {
        minX = Math.min(minX, point.x);
        minY = Math.min(minY, point.y);
        maxX = Math.max(maxX, point.x);
        maxY = Math.max(maxY, point.y);
    }

    return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

export const CanvasProvider = ({ children }: { children: ReactNode }) => {
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [canvasSize] = useState({ width: 800, height: 600 });
  const [backgroundColor, setBackgroundColor] = useState('#ffffff');
  const [activeTool, setActiveTool] = useState<ActiveTool>('select');
  const [isDrawing, setIsDrawing] = useState(false);
  const drawingElementRef = useRef<CanvasElement | null>(null);

  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isUpdatingFromHistory = useRef(false);

  const recordHistory = (newElements: CanvasElement[], newSelectedId: string | null) => {
    if (isUpdatingFromHistory.current) return;
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ elements: newElements, selectedElementId: newSelectedId });
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };
  
  const undo = () => {
    if (historyIndex > 0) {
      isUpdatingFromHistory.current = true;
      const newIndex = historyIndex - 1;
      const prevState = history[newIndex];
      setElements(prevState.elements);
      setSelectedElementId(prevState.selectedElementId);
      setHistoryIndex(newIndex);
      requestAnimationFrame(() => {
        isUpdatingFromHistory.current = false;
      });
    }
  };
  
  const redo = () => {
    if (historyIndex < history.length - 1) {
      isUpdatingFromHistory.current = true;
      const newIndex = historyIndex + 1;
      const nextState = history[newIndex];
      setElements(nextState.elements);
      setSelectedElementId(nextState.selectedElementId);
      setHistoryIndex(newIndex);
      requestAnimationFrame(() => {
        isUpdatingFromHistory.current = false;
      });
    }
  };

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
        fillColor: 'transparent',
        fontSize: 24,
        fontFamily: 'Inter',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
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

    setElements((prev) => {
      const newElements = [...prev, newElement];
      recordHistory(newElements, newElement.id);
      return newElements;
    });
    setSelectedElementId(newElement.id);
  }, [canvasSize, historyIndex, history]);

  const updateElement = useCallback((id: string, updates: Partial<CanvasElement>, record = true) => {
    setElements((prev) => {
      let newElements: CanvasElement[] | null = null;
      const updatedElements = prev.map((el) => {
        if (el.id === id) {
          const updatedEl = { ...el, ...updates };
          if(updates.data) {
            updatedEl.data = { ...el.data, ...updates.data };
          }
          return updatedEl;
        }
        return el;
      });
      
      if (record) {
          newElements = updatedElements;
      }
      if (newElements) {
        recordHistory(newElements, id);
      }
      return updatedElements;
    });
  }, [history, historyIndex]);

  const deleteElement = (id: string) => {
    setElements((prev) => {
      const newElements = prev.filter((el) => el.id !== id);
      recordHistory(newElements, null);
      return newElements;
    });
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
      recordHistory(newElements, id);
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
    if ((e.target as HTMLElement).closest('aside')) return;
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
            type: 'path',
            x: startX,
            y: startY,
            width: 0,
            height: 0,
            rotation: 0,
            data: { 
              color: '#333333',
              fillColor: 'transparent',
              strokeWidth: 4,
              points: [{x: 0, y: 0}]
            }
        };
        drawingElementRef.current = newElement;
        
        setElements(prev => [...prev, newElement]);

        const handleMouseMove = (moveEvent: MouseEvent) => {
            if (!drawingElementRef.current) return;
            const currentX = moveEvent.clientX - canvasRect.left;
            const currentY = moveEvent.clientY - canvasRect.top;
            
            const newPoints = [...(drawingElementRef.current.data.points || []), { x: currentX - startX, y: currentY - startY }];
            drawingElementRef.current.data.points = newPoints;
            const { minX, minY, width, height } = getBoundingBox(newPoints);
            
            updateElement(drawingElementRef.current.id, {
                x: startX + minX,
                y: startY + minY,
                width,
                height,
                data: {
                    ...drawingElementRef.current.data,
                    points: newPoints.map(p => ({ x: p.x - minX, y: p.y - minY }))
                }
            }, false); // don't record history while drawing
        };
    
        const handleMouseUp = () => {
            setIsDrawing(false);
            if (drawingElementRef.current) {
              if (drawingElementRef.current.data.points && drawingElementRef.current.data.points.length < 2) {
                deleteElement(drawingElementRef.current.id)
              } else {
                recordHistory(elements, drawingElementRef.current.id);
              }
            }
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
    setIsDrawing,
    undo,
    redo,
    canUndo: historyIndex > 0,
    canRedo: historyIndex < history.length - 1
  };

  return <CanvasContext.Provider value={value}>{children}</CanvasContext.Provider>;
};
