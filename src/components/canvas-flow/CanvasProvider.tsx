// @/components/canvas-flow/CanvasProvider.tsx
'use client';

import React, { createContext, useState, useCallback, ReactNode, useRef, useEffect } from 'react';

export type ElementType = 'text' | 'rect' | 'circle' | 'image' | 'triangle' | 'line' | 'path';
export type ActiveTool = 'select' | 'pen' | 'directSelect';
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

export interface ImageFilters {
    blur: number;
    brightness: number;
    contrast: number;
    saturate: number;
    grayscale: number;
    sepia: number;
    invert: number;
    hueRotate: number;
}

export interface CanvasElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  isLocked?: boolean;
  isHidden?: boolean;
  maskedBy: string | null;
  data: {
    background?: BackgroundStyle;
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
    filters?: ImageFilters;
  };
}

interface HistoryState {
  elements: CanvasElement[];
  selectedElementIds: string[];
  background: BackgroundStyle;
  canvasSize: { width: number; height: number };
}

interface CanvasContextType {
  elements: CanvasElement[];
  addElement: (type: ElementType, data: Partial<CanvasElement['data']>) => void;
  updateElement: (id: string, updates: Partial<CanvasElement>, recordHistory?: boolean) => void;
  updateMultipleElements: (updates: { id: string, x?: number, y?: number, width?: number, height?: number }[], recordHistory?: boolean) => void;
  deleteElement: (id: string) => void;
  selectedElementIds: string[];
  selectElement: (id: string, shiftKey?: boolean) => void;
  deselectAll: (e: React.MouseEvent) => void;
  getSelectedElements: () => CanvasElement[];
  canvasSize: { width: number; height: number };
  setCanvasSize: (size: { width: number; height: number }) => void;
  background: BackgroundStyle;
  setBackground: (bg: BackgroundStyle) => void;
  activeTool: ActiveTool;
  setActiveTool: (tool: ActiveTool) => void;
  bringForward: (id: string) => void;
  sendBackward: (id: string) => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  isDrawing: boolean;
  setIsDrawing: (isDrawing: boolean) => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  savedColors: string[];
  addSavedColor: (color: string) => void;
  removeSavedColor: (index: number) => void;
  savedTextStyles: TextStyle[];
  addTextStyle: () => void;
  removeTextStyle: (index: number) => void;
  applyTextStyle: (style: TextStyle) => void;
  toggleLayerVisibility: (id: string) => void;
  toggleLayerLock: (id: string) => void;
  reorderLayers: (draggedId: string, targetId: string) => void;
  zoom: number;
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  createMask: () => void;
  removeMask: () => void;
  duplicateElement: (id: string) => void;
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

export const defaultFilters: ImageFilters = {
    blur: 0,
    brightness: 100,
    contrast: 100,
    saturate: 100,
    grayscale: 0,
    sepia: 0,
    invert: 0,
    hueRotate: 0,
};


export const CanvasProvider = ({ children }: { children: ReactNode }) => {
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElementIds, setSelectedElementIds] = useState<string[]>([]);
  const [canvasSize, setCanvasSizeState] = useState({ width: 800, height: 600 });
  const [background, setBackgroundState] = useState<BackgroundStyle>(defaultBackground);
  const [activeTool, setActiveTool] = useState<ActiveTool>('select');
  const [isDrawing, setIsDrawing] = useState(false);
  const drawingElementRef = useRef<CanvasElement | null>(null);
  const [zoom, setZoomState] = useState(1);

  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isUpdatingFromHistory = useRef(false);

  const [savedColors, setSavedColors] = useState<string[]>(['#9F5BBA', '#46B5D1', '#FBBF24', '#ffffff', '#111827']);
  const [savedTextStyles, setSavedTextStyles] = useState<TextStyle[]>([
      { name: 'Heading', fontFamily: 'Inter', fontSize: 48, fontWeight: 'bold', fontStyle: 'normal', letterSpacing: -1, lineHeight: 1.1 },
      { name: 'Subheading', fontFamily: 'Inter', fontSize: 32, fontWeight: 'normal', fontStyle: 'normal', letterSpacing: 0, lineHeight: 1.2 },
      { name: 'Body', fontFamily: 'Inter', fontSize: 16, fontWeight: 'normal', fontStyle: 'normal', letterSpacing: 0, lineHeight: 1.5 },
  ]);
  
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    setIsMounted(true);
    // Initial history state
    setHistory([{ elements, selectedElementIds, background, canvasSize }]);
    setHistoryIndex(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recordHistory = useCallback((newState: Partial<HistoryState>) => {
    if (isUpdatingFromHistory.current) return;
    
    const currentState = history[historyIndex] || { elements: [], selectedElementIds: [], background: defaultBackground, canvasSize: {width: 800, height: 600} };
    const newSnapshot: HistoryState = {
      elements: newState.elements ?? currentState.elements,
      selectedElementIds: newState.selectedElementIds !== undefined ? newState.selectedElementIds : currentState.selectedElementIds,
      background: newState.background ?? currentState.background,
      canvasSize: newState.canvasSize ?? currentState.canvasSize,
    };

    // Prune future history if we are not at the end of the stack
    const newHistory = history.slice(0, historyIndex + 1);
    
    newHistory.push(newSnapshot);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);
  
  const undo = useCallback(() => {
    if (historyIndex > 0) {
      isUpdatingFromHistory.current = true;
      const newIndex = historyIndex - 1;
      const prevState = history[newIndex];
      setElements(prevState.elements);
      setSelectedElementIds(prevState.selectedElementIds);
      setBackgroundState(prevState.background);
      setCanvasSizeState(prevState.canvasSize);
      setHistoryIndex(newIndex);
      requestAnimationFrame(() => { isUpdatingFromHistory.current = false; });
    }
  }, [historyIndex, history]);
  
  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      isUpdatingFromHistory.current = true;
      const newIndex = historyIndex + 1;
      const nextState = history[newIndex];
      setElements(nextState.elements);
      setSelectedElementIds(nextState.selectedElementIds);
      setBackgroundState(nextState.background);
      setCanvasSizeState(nextState.canvasSize);
      setHistoryIndex(newIndex);
      requestAnimationFrame(() => { isUpdatingFromHistory.current = false; });
    }
  }, [historyIndex, history]);

  const addElement = useCallback((type: ElementType, data: Partial<CanvasElement['data']>) => {
    const createNewElement = (width: number, height: number): CanvasElement => ({
      id: crypto.randomUUID(),
      type,
      x: canvasSize.width / 2 - width / 2,
      y: canvasSize.height / 2 - height / 2,
      width,
      height,
      rotation: 0,
      isLocked: false,
      isHidden: false,
      maskedBy: null,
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
        strokeStyle: 'solid',
        fontSize: 24,
        fontFamily: 'Inter',
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        text: 'Hello World',
        borderRadius: 0,
        letterSpacing: 0,
        lineHeight: 1.2,
        blendMode: 'normal',
        filters: defaultFilters,
        ...data,
      },
    });

    const finalizeElement = (element: CanvasElement) => {
      setElements((prev) => {
        const newElements = [...prev, element];
        recordHistory({ elements: newElements, selectedElementIds: [element.id] });
        return newElements;
      });
      setSelectedElementIds([element.id]);
    };
    
    if (type === 'image' && data.src) {
        const img = new Image();
        img.onload = () => {
            const aspectRatio = img.naturalWidth / img.naturalHeight;
            let width = 300;
            if (width > canvasSize.width * 0.8) {
              width = canvasSize.width * 0.8;
            }
            const height = width / aspectRatio;
            const newElement = createNewElement(width, height);
            finalizeElement(newElement);
        };
        img.src = data.src;
    } else {
        let width = 200, height = 100;
        if (type === 'text') {
            height = 40;
        } else if (type === 'triangle' || type === 'circle') {
            width = 150;
            height = 150;
        } else if (type === 'line') {
            height = 5;
        } else if (type === 'path' && data.path) {
            width = 100;
            height = 100;
        }
        const newElement = createNewElement(width, height);
        finalizeElement(newElement);
    }
  }, [canvasSize.width, canvasSize.height, recordHistory]);

  const updateElement = useCallback((id: string, updates: Partial<CanvasElement>, record = true) => {
    setElements((prev) => {
      let finalElements = prev;
      const updatedElements = prev.map((el) => {
        if (el.id === id) {
          const newElement = { ...el, ...updates };
          if (updates.data) {
            newElement.data = { ...el.data, ...updates.data };
          }

          // If path points are updated, recalculate bounding box
          if (record && newElement.type === 'path' && newElement.data.points) {
              const { minX, minY, width, height } = getBoundingBox(newElement.data.points);
              newElement.x = el.x + minX;
              newElement.y = el.y + minY;
              newElement.width = width;
              newElement.height = height;
              newElement.data.points = newElement.data.points.map(p => ({ x: p.x - minX, y: p.y - minY }));
          }
          return newElement;
        }
        return el;
      });
      finalElements = updatedElements;
      
      if (record) {
        recordHistory({ elements: finalElements });
      }
      return finalElements;
    });
  }, [recordHistory]);

  const updateMultipleElements = useCallback((updates: { id: string, x?: number, y?: number, width?: number, height?: number }[], record = true) => {
    setElements(prev => {
        const updatesMap = new Map(updates.map(u => [u.id, u]));
        const updatedElements = prev.map(el => {
            if (updatesMap.has(el.id)) {
                return { ...el, ...updatesMap.get(el.id)! };
            }
            return el;
        });

        if (record) {
            recordHistory({ elements: updatedElements });
        }
        return updatedElements;
    });
  }, [recordHistory]);


  const deleteElement = (id: string) => {
    setElements((prev) => {
      const newElements = prev.filter((el) => el.id !== id && el.maskedBy !== id);
      // also unmask any element that was masked by this element
      const unmaskedElements = newElements.map(el => {
        if (el.maskedBy === id) {
            return {...el, maskedBy: null};
        }
        return el;
      });

      recordHistory({ elements: unmaskedElements, selectedElementIds: [] });
      return unmaskedElements;
    });
    setSelectedElementIds([]);
  }

  const setBackground = (bg: BackgroundStyle) => {
    setBackgroundState(bg);
    recordHistory({ background: bg });
  };
  
  const setCanvasSize = (size: { width: number, height: number}) => {
    setCanvasSizeState(size);
    recordHistory({ canvasSize: size });
  }

  const reorderElement = useCallback((id: string, direction: 'forward' | 'backward') => {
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
      
      recordHistory({ elements: newElements });
      return newElements;
    });
  }, [recordHistory]);

  const bringForward = useCallback((id: string) => reorderElement(id, 'forward'), [reorderElement]);
  const sendBackward = useCallback((id: string) => reorderElement(id, 'backward'), [reorderElement]);
  
  const bringToFront = useCallback((id: string) => {
     setElements(prev => {
        const index = prev.findIndex(el => el.id === id);
        if (index === -1 || index === prev.length -1) return prev;
        const newElements = [...prev];
        const [element] = newElements.splice(index, 1);
        newElements.push(element);
        recordHistory({ elements: newElements });
        return newElements;
     });
  }, [recordHistory]);
  
  const sendToBack = useCallback((id: string) => {
    setElements(prev => {
        const index = prev.findIndex(el => el.id === id);
        if (index <= 0) return prev;
        const newElements = [...prev];
        const [element] = newElements.splice(index, 1);
        newElements.unshift(element);
        recordHistory({ elements: newElements });
        return newElements;
    });
  }, [recordHistory]);
  
  const selectElement = (id: string, shiftKey = false) => {
    setSelectedElementIds(prev => {
        const newSelection = shiftKey ? (prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]) : [id];
        recordHistory({selectedElementIds: newSelection});
        return newSelection;
    });
    
    // Don't switch tool if we are in direct select mode
    if (activeTool !== 'directSelect') {
        setActiveTool('select');
    }
  };

  const deselectAll = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('aside')) return;
    if (e.target !== e.currentTarget) return;

    if (activeTool === 'select' || activeTool === 'directSelect') {
      if (selectedElementIds.length > 0) {
        setSelectedElementIds([]);
        recordHistory({ selectedElementIds: [] });
      }
      return;
    }
    
    if(activeTool === 'pen' && e.target === e.currentTarget) { // Only draw on canvas background
        setIsDrawing(true);
        const canvasRect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const startX = (e.clientX - canvasRect.left) / zoom;
        const startY = (e.clientY - canvasRect.top) / zoom;

        const newElement: CanvasElement = {
            id: crypto.randomUUID(),
            type: 'path',
            x: startX,
            y: startY,
            width: 0,
            height: 0,
            rotation: 0,
            maskedBy: null,
            data: { 
              background: { type: 'solid', value: 'transparent' },
              color: '#ffffff',
              fillColor: 'transparent',
              strokeColor: '#ffffff',
              strokeWidth: 4,
              strokeStyle: 'solid',
              points: [{x: 0, y: 0}]
            }
        };
        drawingElementRef.current = newElement;
        
        setElements(prev => [...prev, newElement]);

        const handleMouseMove = (moveEvent: MouseEvent) => {
            if (!drawingElementRef.current) return;
            const currentX = (moveEvent.clientX - canvasRect.left) / zoom;
            const currentY = (moveEvent.clientY - canvasRect.top) / zoom;
            
            const newPoints = [...(drawingElementRef.current.data.points || []), { x: currentX - startX, y: currentY - startY }];
            
            const updatedElement: CanvasElement = {
                ...drawingElementRef.current,
                data: { ...drawingElementRef.current.data, points: newPoints }
            };
            drawingElementRef.current = updatedElement;
            
            setElements(prev => prev.map(el => el.id === updatedElement.id ? updatedElement : el));
        };
    
        const handleMouseUp = () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            setIsDrawing(false);

            if (drawingElementRef.current) {
                const finalElement = drawingElementRef.current;
                
                if (finalElement.data.points && finalElement.data.points.length < 2) {
                    setElements(prev => prev.filter(el => el.id !== finalElement.id));
                } else {
                    setElements(prev => {
                        const finalElements = prev.map(el => {
                             if (el.id === finalElement.id) {
                                const { minX, minY, width, height } = getBoundingBox(finalElement.data.points!);
                                return {
                                    ...finalElement,
                                    x: startX + minX,
                                    y: startY + minY,
                                    width,
                                    height,
                                    data: {
                                        ...finalElement.data,
                                        points: finalElement.data.points!.map(p => ({ x: p.x - minX, y: p.y - minY }))
                                    }
                                }
                             }
                             return el;
                        });
                        const finalSelection = [finalElement.id];
                        recordHistory({ elements: finalElements, selectedElementIds: finalSelection });
                        setSelectedElementIds(finalSelection);
                        return finalElements;
                    });
                }
            }
            drawingElementRef.current = null;
            setActiveTool('select');
        };
    
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
    }
  }

  const getSelectedElements = useCallback(() => {
    return elements.filter(el => selectedElementIds.includes(el.id));
  }, [elements, selectedElementIds]);

  const duplicateElement = useCallback((id: string) => {
    const elementToDuplicate = elements.find(el => el.id === id);
    if (!elementToDuplicate) return;

    const newElement = {
      ...elementToDuplicate,
      id: crypto.randomUUID(),
      x: elementToDuplicate.x + 10,
      y: elementToDuplicate.y + 10,
    };

    setElements(prev => {
        const newElements = [...prev, newElement];
        recordHistory({ elements: newElements, selectedElementIds: [newElement.id] });
        return newElements;
    });
    setSelectedElementIds([newElement.id]);
  }, [elements, recordHistory]);

  const toggleLayerProperty = (id: string, property: 'isHidden' | 'isLocked') => {
    setElements(prev => {
        const newElements = prev.map(el => {
            if (el.id === id) {
                return { ...el, [property]: !el[property] };
            }
            return el;
        });
        recordHistory({ elements: newElements });
        return newElements;
    });
  }

  const toggleLayerVisibility = (id: string) => toggleLayerProperty(id, 'isHidden');
  const toggleLayerLock = useCallback((id: string) => toggleLayerProperty(id, 'isLocked'), []);
  
  const reorderLayers = (draggedId: string, targetId: string) => {
    setElements(prev => {
        const draggedIndex = prev.findIndex(el => el.id === draggedId);
        const targetIndex = prev.findIndex(el => el.id === targetId);

        if (draggedIndex === -1 || targetIndex === -1) return prev;
        
        const newElements = [...prev];
        const [draggedItem] = newElements.splice(draggedIndex, 1);
        newElements.splice(targetIndex, 0, draggedItem);
        
        recordHistory({ elements: newElements });
        return newElements;
    });
  }


  // Style Management
  const addSavedColor = (color: string) => {
    setSavedColors(prev => {
      if (!prev.includes(color)) {
        return [...prev, color];
      }
      return prev;
    });
  }

  const removeSavedColor = (index: number) => {
    setSavedColors(prev => prev.filter((_, i) => i !== index));
  }

  const addTextStyle = () => {
    const selectedElements = getSelectedElements();
    if (selectedElements.length === 1 && selectedElements[0].type === 'text') {
        const { data } = selectedElements[0];
        const newStyle: TextStyle = {
            name: data.text?.substring(0, 20) || 'New Style',
            fontFamily: data.fontFamily || 'Inter',
            fontSize: data.fontSize || 16,
            fontWeight: data.fontWeight || 'normal',
            fontStyle: data.fontStyle || 'normal',
            letterSpacing: data.letterSpacing || 0,
            lineHeight: data.lineHeight || 1.2
        };
        setSavedTextStyles(prev => [...prev, newStyle]);
    }
  }
  
  const removeTextStyle = (index: number) => {
      setSavedTextStyles(prev => prev.filter((_, i) => i !== index));
  }
  
  const applyTextStyle = (style: TextStyle) => {
      const selectedElements = getSelectedElements();
      selectedElements.forEach(selectedElement => {
        if (selectedElement && selectedElement.type === 'text') {
            updateElement(selectedElement.id, {
                data: {
                    ...selectedElement.data,
                    fontFamily: style.fontFamily,
                    fontSize: style.fontSize,
                    fontWeight: style.fontWeight,
                    fontStyle: style.fontStyle,
                    letterSpacing: style.letterSpacing,
                    lineHeight: style.lineHeight,
                }
            }, true)
        }
      });
  }

  // Zoom controls
  const setZoom = (newZoom: number) => {
      setZoomState(Math.max(0.1, Math.min(newZoom, 4)));
  }

  const zoomIn = () => {
      setZoom(zoom + 0.1);
  }

  const zoomOut = () => {
      setZoom(zoom - 0.1);
  }

  const createMask = () => {
    const selectedElements = getSelectedElements();
    if (selectedElements.length !== 2) return;

    const imageElement = selectedElements.find(el => el.type === 'image');
    const maskShape = selectedElements.find(el => el.type !== 'image');

    if (imageElement && maskShape) {
        updateElement(imageElement.id, { maskedBy: maskShape.id }, true);
        selectElement(imageElement.id);
    }
  }

  const removeMask = () => {
    const selectedElements = getSelectedElements();
    selectedElements.forEach(el => {
        if (el.maskedBy) {
            updateElement(el.id, { maskedBy: null }, true);
        }
    })
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger shortcuts if user is typing in an input
      if ((e.target as HTMLElement).tagName.toLowerCase() === 'input' || (e.target as HTMLElement).tagName.toLowerCase() === 'textarea') {
        return;
      }
      
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const isCtrlOrCmd = isMac ? e.metaKey : e.ctrlKey;

      if (e.key === 'Backspace' || e.key === 'Delete') {
          selectedElementIds.forEach(id => deleteElement(id));
          return;
      }

      if (!isCtrlOrCmd) return;

      switch (e.key) {
        case 'z':
            if (e.shiftKey) {
              redo();
            } else {
              undo();
            }
            e.preventDefault();
            break;
        case 'd':
            e.preventDefault();
            selectedElementIds.forEach(id => duplicateElement(id));
            break;
        case ']':
             e.preventDefault();
            if (e.shiftKey) {
                selectedElementIds.forEach(id => bringToFront(id));
            } else {
                selectedElementIds.forEach(id => bringForward(id));
            }
            break;
        case '[':
            e.preventDefault();
            if (e.shiftKey) {
                selectedElementIds.forEach(id => sendToBack(id));
            } else {
                selectedElementIds.forEach(id => sendBackward(id));
            }
            break;
        case 'l':
            if(e.shiftKey){
                e.preventDefault();
                selectedElementIds.forEach(id => toggleLayerLock(id));
            }
            break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedElementIds, deleteElement, undo, redo, duplicateElement, bringForward, sendBackward, bringToFront, sendToBack, toggleLayerLock]);


  const value = {
    elements,
    addElement,
    updateElement,
    updateMultipleElements,
    deleteElement,
    selectedElementIds,
    selectElement,
    deselectAll,
    getSelectedElements,
    canvasSize,
    setCanvasSize,
    background,
    setBackground,
    activeTool,
    setActiveTool,
    bringForward,
    sendBackward,
    bringToFront,
    sendToBack,
    isDrawing,
    setIsDrawing,
    undo,
    redo,
    canUndo: historyIndex > 0,
    canRedo: historyIndex < history.length - 1,
    savedColors,
    addSavedColor,
    removeSavedColor,
    savedTextStyles,
    addTextStyle,
    removeTextStyle,
    applyTextStyle,
    toggleLayerVisibility,
    toggleLayerLock,
    reorderLayers,
    zoom,
    setZoom,
    zoomIn,
    zoomOut,
    createMask,
    removeMask,
    duplicateElement,
  };
  
  if (!isMounted) {
    return null;
  }

  return <CanvasContext.Provider value={value}>{children}</CanvasContext.Provider>;
};
