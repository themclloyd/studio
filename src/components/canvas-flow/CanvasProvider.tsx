// @/components/canvas-flow/CanvasProvider.tsx
'use client';

import React, { createContext, useState, useCallback, ReactNode, useRef, useEffect } from 'react';

export type ElementType = 'text' | 'rect' | 'circle' | 'image' | 'triangle' | 'line' | 'path';
export type ActiveTool = 'select' | 'pen';
export type FontWeight = 'normal' | 'bold';
export type FontStyle = 'normal' | 'italic';
export type TextAlign = 'left' | 'center' | 'right';
export type BackgroundType = 'solid' | 'gradient' | 'image';
export type GradientType = 'linear' | 'radial';
export type StrokeStyle = 'solid' | 'dashed' | 'dotted';
export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion'
  | 'hue'
  | 'saturation'
  | 'color'
  | 'luminosity';


export interface GradientColorStop {
  color: string;
  stop: number; // 0-100
}
export interface BackgroundStyle {
  type: BackgroundType;
  value: string; // Hex color, gradient string, or image URL
  gradient?: {
    type: GradientType;
    angle: number; // for linear
    colors: GradientColorStop[];
  };
}

export interface TextStyle {
    name: string;
    fontFamily: string;
    fontSize: number;
    fontWeight: FontWeight;
    fontStyle: FontStyle;
    letterSpacing: number;
    lineHeight: number;
}


export interface CanvasElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  data: {
    background: BackgroundStyle;
    text?: string;
    fontSize?: number;
    fontFamily?: string;
    fontWeight?: FontWeight;
    fontStyle?: FontStyle;
    textAlign?: TextAlign;
    color?: string; // For text, line, path stroke
    fillColor?: string; // For path fill
    src?: string;
    borderRadius?: number;
    points?: { x: number; y: number }[];
    path?: string; // For icons and complex shapes
    strokeWidth?: number;
    strokeColor?: string;
    strokeStyle?: StrokeStyle;
    letterSpacing?: number;
    lineHeight?: number;
    blendMode?: BlendMode;
  };
}

interface HistoryState {
  elements: CanvasElement[];
  selectedElementId: string | null;
  background: BackgroundStyle;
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
  background: BackgroundStyle;
  setBackground: (bg: BackgroundStyle) => void;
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

const defaultBackground: BackgroundStyle = {
  type: 'solid',
  value: '#111827',
  gradient: { 
    type: 'linear',
    angle: 90, 
    colors: [
      { color: '#ffffff', stop: 0 },
      { color: '#000000', stop: 100 }
    ] 
  }
};

export const CanvasProvider = ({ children }: { children: ReactNode }) => {
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [canvasSize] = useState({ width: 800, height: 600 });
  const [background, setBackgroundState] = useState<BackgroundStyle>(defaultBackground);
  const [activeTool, setActiveTool] = useState<ActiveTool>('select');
  const [isDrawing, setIsDrawing] = useState(false);
  const drawingElementRef = useRef<CanvasElement | null>(null);

  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isUpdatingFromHistory = useRef(false);
  
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
    // Initial history state
    setHistory([{ elements, selectedElementId, background }]);
    setHistoryIndex(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const recordHistory = useCallback((newElements: CanvasElement[], newSelectedId: string | null, newBackground: BackgroundStyle) => {
    if (isUpdatingFromHistory.current) return;
    
    const newSnapshot = { elements: newElements, selectedElementId: newSelectedId, background: newBackground };

    // Prune future history if we are not at the end of the stack
    const newHistory = history.slice(0, historyIndex + 1);
    
    // Avoid recording if nothing changed from the last state
    if (newHistory.length > 0 && JSON.stringify(newHistory[newHistory.length - 1]) === JSON.stringify(newSnapshot)) {
        return;
    }

    newHistory.push(newSnapshot);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);
  
  const undo = () => {
    if (historyIndex > 0) {
      isUpdatingFromHistory.current = true;
      const newIndex = historyIndex - 1;
      const prevState = history[newIndex];
      setElements(prevState.elements);
      setSelectedElementId(prevState.selectedElementId);
      setBackgroundState(prevState.background);
      setHistoryIndex(newIndex);
      requestAnimationFrame(() => { isUpdatingFromHistory.current = false; });
    }
  };
  
  const redo = () => {
    if (historyIndex < history.length - 1) {
      isUpdatingFromHistory.current = true;
      const newIndex = historyIndex + 1;
      const nextState = history[newIndex];
      setElements(nextState.elements);
      setSelectedElementId(nextState.selectedElementId);
      setBackgroundState(nextState.background);
      setHistoryIndex(newIndex);
      requestAnimationFrame(() => { isUpdatingFromHistory.current = false; });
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
        background: { 
          type: 'solid', 
          value: '#9F5BBA', 
          gradient: { 
            type: 'linear',
            angle: 90, 
            colors: [
              { color: '#9F5BBA', stop: 0 },
              { color: '#46B5D1', stop: 100 },
            ]
          } 
        },
        color: '#ffffff',
        fillColor: 'transparent',
        strokeColor: 'transparent',
        strokeWidth: 2,
        fontSize: 24,
        fontFamily: 'Inter',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        text: 'Hello World',
        borderRadius: 0,
        strokeStyle: 'solid',
        letterSpacing: 0,
        lineHeight: 1.2,
        blendMode: 'normal',
        ...data,
      },
    };

    if (type === 'text') {
      newElement.height = 40;
      newElement.data.background.value = 'transparent';
    } else if (type === 'triangle' || type === 'circle') {
      newElement.width = 150;
      newElement.height = 150;
    } else if (type === 'line') {
      newElement.height = 5;
    } else if (type === 'rect' && data.borderRadius && data.borderRadius > newElement.width/2-1) { // for circle
        newElement.width = 150;
        newElement.height = 150;
    } else if (type === 'image') {
      newElement.height = 200;
      newElement.data.background.type = 'image';
      newElement.data.background.value = data.src || '';
    } else if (type === 'path' && data.path) {
        newElement.width = 100;
        newElement.height = 100;
        newElement.x = canvasSize.width / 2 - 50;
        newElement.y = canvasSize.height / 2 - 50;
        newElement.data.background.value = 'transparent';
        newElement.data.fillColor = '#ffffff';
        newElement.data.strokeColor = 'transparent';
        newElement.data.strokeWidth = 2;
    }


    setElements((prev) => {
      const newElements = [...prev, newElement];
      recordHistory(newElements, newElement.id, background);
      return newElements;
    });
    setSelectedElementId(newElement.id);
  }, [canvasSize.width, canvasSize.height, background, recordHistory]);

  const updateElement = useCallback((id: string, updates: Partial<CanvasElement>, record = true) => {
    setElements((prev) => {
      let finalElements: CanvasElement[] = [];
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
      finalElements = updatedElements;
      
      if (record) {
        recordHistory(finalElements, id, background);
      }
      return finalElements;
    });
  }, [background, recordHistory]);

  const deleteElement = (id: string) => {
    setElements((prev) => {
      const newElements = prev.filter((el) => el.id !== id);
      recordHistory(newElements, null, background);
      return newElements;
    });
    if(selectedElementId === id) {
      setSelectedElementId(null);
    }
  }

  const setBackground = (bg: BackgroundStyle) => {
    setBackgroundState(bg);
    recordHistory(elements, selectedElementId, bg);
  };

  const reorderElement = (id: string, direction: 'forward' | 'backward') => {
    setElements(prev => {
      const index = prev.findIndex(el => el.id === id);
      if (index === -1) return prev;

      const newElements = [...prev];
      const [element] = newElements.splice(index, 1);
      let newIndex = index;

      if (direction === 'forward') {
        newIndex = Math.min(newElements.length, index + 1);
      } else if (direction === 'backward') {
        newIndex = Math.max(0, index - 1);
      }
      
      newElements.splice(newIndex, 0, element);
      
      recordHistory(newElements, id, background);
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
      if (selectedElementId) {
        recordHistory(elements, null, background);
      }
      setSelectedElementId(null);
      return;
    }
    
    if(activeTool === 'pen' && e.target === e.currentTarget) { // Only draw on canvas background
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
              background: { type: 'solid', value: 'transparent' },
              color: '#ffffff',
              fillColor: 'transparent',
              strokeColor: '#ffffff',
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
            const { minX, minY, width, height } = getBoundingBox(newPoints);
            
            const updatedElement: CanvasElement = {
                ...drawingElementRef.current,
                x: startX + minX,
                y: startY + minY,
                width,
                height,
                data: {
                    ...drawingElementRef.current.data,
                    points: newPoints.map(p => ({ x: p.x - minX, y: p.y - minY }))
                }
            };
            drawingElementRef.current = updatedElement;
            
            setElements(prev => prev.map(el => el.id === updatedElement.id ? updatedElement : el));
        };
    
        const handleMouseUp = () => {
            setIsDrawing(false);
            if (drawingElementRef.current) {
                const finalElement = drawingElementRef.current;
                
                if (finalElement.data.points && finalElement.data.points.length < 2) {
                    // Path is too small, remove it without recording history
                    setElements(prev => prev.filter(el => el.id !== finalElement.id));
                } else {
                    const finalElements = elements.map(el => el.id === finalElement.id ? finalElement : el);
                    recordHistory(finalElements, finalElement.id, background);
                    setSelectedElementId(finalElement.id);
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
    background,
    setBackground,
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
  
  if (!isMounted) {
    return null;
  }

  return <CanvasContext.Provider value={value}>{children}</CanvasContext.Provider>;
};
