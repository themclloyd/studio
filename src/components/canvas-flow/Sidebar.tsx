// @/components/canvas-flow/Sidebar.tsx
'use client';

import { useContext } from 'react';
import { LayoutTemplate, Shapes, Type as TypeIcon, Image as ImageIcon, Upload, Square, Circle, Minus, Triangle } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CanvasContext } from './CanvasProvider';
import Image from 'next/image';

const TemplateItem = ({ src, hint }: { src: string, hint: string }) => (
  <button className="w-full overflow-hidden rounded-md border border-border transition-transform hover:scale-105 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2">
    <Image src={src} alt="Template" width={200} height={250} className="object-cover w-full" data-ai-hint={hint} />
  </button>
);

export function SidebarContent() {
  const { addElement } = useContext(CanvasContext);
  return (
    <Tabs defaultValue="elements" className="flex flex-col h-full w-full">
      <div className="p-2">
        <TabsList className="grid w-full grid-cols-5 h-auto">
          <TabsTrigger value="templates" className="flex-col gap-1 p-2"><LayoutTemplate className="h-5 w-5" /> <span className="text-xs">Templates</span></TabsTrigger>
          <TabsTrigger value="elements" className="flex-col gap-1 p-2"><Shapes className="h-5 w-5" /> <span className="text-xs">Elements</span></TabsTrigger>
          <TabsTrigger value="text" className="flex-col gap-1 p-2"><TypeIcon className="h-5 w-5" /> <span className="text-xs">Text</span></TabsTrigger>
          <TabsTrigger value="photos" className="flex-col gap-1 p-2"><ImageIcon className="h-5 w-5" /> <span className="text-xs">Photos</span></TabsTrigger>
          <TabsTrigger value="uploads" className="flex-col gap-1 p-2"><Upload className="h-5 w-5" /> <span className="text-xs">Uploads</span></TabsTrigger>
        </TabsList>
      </div>
      <ScrollArea className="flex-1">
        <TabsContent value="templates" className="p-4 mt-0">
          <div className="grid grid-cols-2 gap-4">
            <TemplateItem src="https://placehold.co/200x250.png" hint="event poster" />
            <TemplateItem src="https://placehold.co/200x250.png" hint="social media post" />
            <TemplateItem src="https://placehold.co/200x250.png" hint="business card" />
            <TemplateItem src="https://placehold.co/200x250.png" hint="presentation slide" />
          </div>
        </TabsContent>
        <TabsContent value="elements" className="p-4 mt-0">
          <div className="space-y-4">
            <h4 className="font-medium">Shapes</h4>
            <div className="grid grid-cols-3 gap-2">
              <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => addElement('rect', { color: '#46B5D1' })}><Square className="h-8 w-8" /> Rect</Button>
              <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => addElement('rect', { color: '#9F5BBA', borderRadius: 100 })}><Circle className="h-8 w-8" /> Circle</Button>
              <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => addElement('rect', { height: 5, width: 200, color: '#333333' })}><Minus className="h-8 w-8" /> Line</Button>
              <Button variant="outline" className="h-20 flex-col gap-2" onClick={() => addElement('triangle', { color: '#FBBF24' })}><Triangle className="h-8 w-8" /> Triangle</Button>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="text" className="p-4 mt-0">
          <div className="space-y-2">
            <Button className="w-full text-3xl font-bold h-auto py-2" variant="outline" onClick={() => addElement('text', { text: 'Heading', fontSize: 48, width: 300, height: 60 })}>Add a heading</Button>
            <Button className="w-full text-xl font-semibold h-auto py-2" variant="outline" onClick={() => addElement('text', { text: 'Subheading', fontSize: 32, width: 250, height: 45 })}>Add a subheading</Button>
            <Button className="w-full text-base h-auto py-2" variant="outline" onClick={() => addElement('text', { text: 'Some body text', fontSize: 16, width: 200, height: 25 })}>Add body text</Button>
          </div>
        </TabsContent>
        <TabsContent value="photos" className="p-4 mt-0">
          <div className="grid grid-cols-2 gap-2">
              {[...Array(8)].map((_, i) => (
                  <button key={i} className="w-full overflow-hidden rounded-md border border-border" onClick={() => addElement('image', { src: `https://placehold.co/400x300.png?id=${i}`})}>
                      <Image src={`https://placehold.co/400x300.png?id=${i}`} alt={`Stock photo ${i}`} width={150} height={100} className="object-cover w-full h-full" data-ai-hint="nature landscape" />
                  </button>
              ))}
          </div>
        </TabsContent>
        <TabsContent value="uploads" className="p-4 mt-0 text-center">
            <Button variant="default"><Upload className="mr-2 h-4 w-4" /> Upload Media</Button>
            <p className="text-xs text-muted-foreground mt-2">Drag & drop images here</p>
        </TabsContent>
      </ScrollArea>
    </Tabs>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-80 bg-card border-r">
      <SidebarContent />
    </aside>
  );
}
