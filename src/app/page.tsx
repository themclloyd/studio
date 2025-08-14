// @/app/page.tsx
'use client';

import { CanvasProvider, CanvasContext } from '@/components/canvas-flow/CanvasProvider';
import { Header } from '@/components/canvas-flow/Header';
import { Sidebar } from '@/components/canvas-flow/Sidebar';
import { Canvas } from '@/components/canvas-flow/Canvas';
import { PropertiesPanel } from '@/components/canvas-flow/PropertiesPanel';
import React from 'react';

function AppContent() {
    const { zoom } = React.useContext(CanvasContext);
    
    return (
        <div className="flex flex-col h-screen w-full bg-background font-sans text-foreground">
            <Header />
            <div className="flex flex-1 h-[calc(100vh-4rem)]">
                <Sidebar />
                <main className="flex-1 flex items-center justify-center p-4 lg:p-8 bg-muted/40 overflow-auto">
                    <div style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}>
                         <Canvas />
                    </div>
                </main>
                <PropertiesPanel />
            </div>
        </div>
    )
}

export default function Home() {
  return (
    <CanvasProvider>
      <AppContent />
    </CanvasProvider>
  );
}
