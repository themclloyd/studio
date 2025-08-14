import { CanvasProvider } from '@/components/canvas-flow/CanvasProvider';
import { Header } from '@/components/canvas-flow/Header';
import { Sidebar } from '@/components/canvas-flow/Sidebar';
import { Canvas } from '@/components/canvas-flow/Canvas';
import { PropertiesPanel } from '@/components/canvas-flow/PropertiesPanel';

export default function Home() {
  return (
    <CanvasProvider>
      <div className="flex flex-col h-screen w-full bg-background font-sans text-foreground">
        <Header />
        <div className="flex flex-1 h-[calc(100vh-4rem)]">
          <Sidebar />
          <main className="flex-1 flex items-center justify-center p-4 lg:p-8 bg-muted/40 overflow-auto">
            <Canvas />
          </main>
          <PropertiesPanel />
        </div>
      </div>
    </CanvasProvider>
  );
}
