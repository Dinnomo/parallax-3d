import React, { useState, useEffect, useRef, useCallback, useLayoutEffect } from 'react';
import { Plus } from 'lucide-react';
import { Layer, ToolSettings, RenderSettings, Point } from './types';
import LayerItem from './components/LayerItem';
import ToolsPanel from './components/ToolsPanel';
import EffectControls from './components/EffectControls';
import { generateParallaxGif } from './utils/gifExporter';

// Canvas drawing size (larger for freedom)
const WIDTH = 2000;
const HEIGHT = 1400;

// Export capture size (the visible "Safe Zone")
const EXPORT_WIDTH = 1200;
const EXPORT_HEIGHT = 800;

function App() {
  // --- State ---
  const [layers, setLayers] = useState<Layer[]>([
    { id: 'l1', name: 'Background', visible: true, opacity: 1, depth: 0 },
    { id: 'l2', name: 'Midground', visible: true, opacity: 1, depth: 4 },
    { id: 'l3', name: 'Foreground', visible: true, opacity: 1, depth: 8 },
  ]);
  const [activeLayerId, setActiveLayerId] = useState<string>('l3');
  
  const [toolSettings, setToolSettings] = useState<ToolSettings>({
    tool: 'brush',
    color: '#3b82f6',
    size: 15
  });

  const [renderSettings, setRenderSettings] = useState<RenderSettings>({
    parallaxEnabled: true,
    parallaxStrength: 30,
    dofEnabled: true,
    focusDepth: 8,
    blurStrength: 1.5
  });

  const [isDrawing, setIsDrawing] = useState(false);
  const [mousePos, setMousePos] = useState<Point>({ x: 0, y: 0 });
  const [frozenParallaxOffset, setFrozenParallaxOffset] = useState<Point>({ x: 0, y: 0 });
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [workspaceScale, setWorkspaceScale] = useState(0.5);

  // --- Refs ---
  const canvasMap = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const drawingRef = useRef<{ 
    lastPos: Point | null, 
    isDrawing: boolean 
  }>({ lastPos: null, isDrawing: false });
  const containerRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<Map<string, ImageData[]>>(new Map());

  // --- Workspace Scaling Logic ---
  const updateScale = useCallback(() => {
    if (!containerRef.current) return;
    const padding = 80; // Margin around the canvas to ensure labels and guides are clear
    const availableWidth = containerRef.current.clientWidth - padding;
    const availableHeight = containerRef.current.clientHeight - padding;
    
    // Calculate scale to fit the whole 2000x1400 workspace inside the container
    const scaleX = availableWidth / WIDTH;
    const scaleY = availableHeight / HEIGHT;
    
    // Use the smaller scale to ensure fit, with a max cap of 1.0 (original size)
    const newScale = Math.max(0.1, Math.min(scaleX, scaleY, 1.0));
    setWorkspaceScale(newScale);
  }, []);

  // Use ResizeObserver for more reliable layout updates than just window resize
  useLayoutEffect(() => {
    if (!containerRef.current) return;
    
    const resizeObserver = new ResizeObserver(() => {
      updateScale();
    });
    
    resizeObserver.observe(containerRef.current);
    updateScale(); // Initial call
    
    return () => resizeObserver.disconnect();
  }, [updateScale]);

  // --- Undo Logic ---
  const saveHistory = (layerId: string) => {
    const canvas = canvasMap.current.get(layerId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const snapshot = ctx.getImageData(0, 0, WIDTH, HEIGHT);
    if (!historyRef.current.has(layerId)) historyRef.current.set(layerId, []);
    const stack = historyRef.current.get(layerId)!;
    stack.push(snapshot);
    if (stack.length > 20) stack.shift();
  };

  const handleUndo = () => {
    if (isDrawing) return;
    const stack = historyRef.current.get(activeLayerId);
    if (!stack || stack.length === 0) return;
    const canvas = canvasMap.current.get(activeLayerId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const previousState = stack.pop();
    if (previousState) ctx.putImageData(previousState, 0, 0);
  };

  // --- Parallax Logic ---
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const x = (e.clientX - window.innerWidth / 2) / (window.innerWidth / 2);
    const y = (e.clientY - window.innerHeight / 2) / (window.innerHeight / 2);
    setMousePos({ x, y });
    if (drawingRef.current.isDrawing) draw(e.clientX, e.clientY);
  }, [activeLayerId, toolSettings]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    saveHistory(activeLayerId);
    setIsDrawing(true);
    drawingRef.current.isDrawing = true;
    setFrozenParallaxOffset({ ...mousePos }); 
    draw(e.clientX, e.clientY);
  };

  const handleMouseUp = () => {
    setIsDrawing(false);
    drawingRef.current.isDrawing = false;
    drawingRef.current.lastPos = null;
  };

  // --- Drawing Logic ---
  const draw = (clientX: number, clientY: number) => {
    const canvas = canvasMap.current.get(activeLayerId);
    if (!canvas || !containerRef.current) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    
    // Coordinate mapping using getBoundingClientRect handles all scale/transform variations
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) * (WIDTH / rect.width);
    const y = (clientY - rect.top) * (HEIGHT / rect.height);

    ctx.globalCompositeOperation = toolSettings.tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = toolSettings.color;
    ctx.lineWidth = toolSettings.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (drawingRef.current.lastPos) {
      ctx.beginPath();
      ctx.moveTo(drawingRef.current.lastPos.x, drawingRef.current.lastPos.y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
    drawingRef.current.lastPos = { x, y };
  };

  // --- Layer Management ---
  const addLayer = () => {
    const newId = `l${Date.now()}`;
    const newLayer: Layer = {
      id: newId,
      name: `Layer ${layers.length + 1}`,
      visible: true,
      opacity: 1,
      depth: 5
    };
    setLayers([...layers, newLayer]);
    setActiveLayerId(newId);
  };

  const updateLayer = (id: string, updates: Partial<Layer>) => {
    setLayers(layers.map(l => l.id === id ? { ...l, ...updates } : l));
  };

  const deleteLayer = (id: string) => {
    if (layers.length <= 1) return;
    const newLayers = layers.filter(l => l.id !== id);
    setLayers(newLayers);
    historyRef.current.delete(id);
    if (activeLayerId === id) setActiveLayerId(newLayers[newLayers.length - 1].id);
  };

  const reorderLayers = (draggedId: string, targetId: string) => {
    if (draggedId === targetId) return;
    const oldIndex = layers.findIndex(l => l.id === draggedId);
    const newIndex = layers.findIndex(l => l.id === targetId);
    const newLayers = [...layers];
    const [removed] = newLayers.splice(oldIndex, 1);
    newLayers.splice(newIndex, 0, removed);
    setLayers(newLayers);
  };

  const getLayerStyle = (layer: Layer) => {
    const pos = isDrawing ? frozenParallaxOffset : mousePos;
    let translateX = 0;
    let translateY = 0;
    if (renderSettings.parallaxEnabled) {
      const depthFactor = 0.1 + (layer.depth / 10) * 1.5;
      translateX = -pos.x * renderSettings.parallaxStrength * depthFactor;
      translateY = -pos.y * renderSettings.parallaxStrength * depthFactor * 0.5;
    }
    let blur = 0;
    if (renderSettings.dofEnabled) {
      const dist = Math.abs(layer.depth - renderSettings.focusDepth);
      blur = dist * renderSettings.blurStrength;
    }
    return {
      transform: `translate(${translateX}px, ${translateY}px)`,
      filter: `blur(${blur}px)`,
      opacity: layer.visible ? layer.opacity : 0,
      zIndex: layers.findIndex(l => l.id === layer.id)
    };
  };

  const handleExport = async () => {
    setIsExporting(true);
    setExportProgress(0);
    try {
      const blob = await generateParallaxGif(
        layers,
        canvasMap.current,
        renderSettings,
        WIDTH,
        HEIGHT,
        EXPORT_WIDTH,
        EXPORT_HEIGHT,
        (p) => setExportProgress(Math.round(p * 100))
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'parallax-art.gif';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert('Failed to generate GIF.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-zinc-950 text-zinc-200 overflow-hidden select-none">
      <div className="w-80 flex flex-col bg-zinc-900 border-r border-zinc-800 shadow-2xl z-20">
        <div className="p-4 border-b border-zinc-800">
          <h1 className="text-xl font-bold tracking-tight text-white">Parallax Paint 3D</h1>
          <p className="text-xs text-zinc-500 mt-1">Free drawing workspace.</p>
        </div>
        <ToolsPanel settings={toolSettings} onChange={setToolSettings} onUndo={handleUndo} />
        <div className="flex-1 overflow-y-auto flex flex-col">
          <div className="flex items-center justify-between p-4 pb-2">
            <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">Layers</h3>
            <button onClick={addLayer} className="p-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-zinc-300 transition-colors"><Plus size={14} /></button>
          </div>
          <div className="flex flex-col-reverse">
            {layers.map((layer) => (
              <LayerItem
                key={layer.id}
                layer={layer}
                isActive={activeLayerId === layer.id}
                onSelect={setActiveLayerId}
                onToggleVisible={(id) => updateLayer(id, { visible: !layer.visible })}
                onUpdateDepth={(id, depth) => updateLayer(id, { depth })}
                onDelete={deleteLayer}
                onReorder={reorderLayers}
                onRename={(id, name) => updateLayer(id, { name })}
              />
            ))}
          </div>
        </div>
        <EffectControls settings={renderSettings} onChange={setRenderSettings} onExport={handleExport} isExporting={isExporting} />
      </div>

      <div 
        ref={containerRef} 
        className="flex-1 relative bg-[#09090b] overflow-hidden cursor-crosshair flex items-center justify-center" 
        onMouseMove={handleMouseMove} 
        onMouseDown={handleMouseDown} 
        onMouseUp={handleMouseUp} 
        onMouseLeave={handleMouseUp}
      >
        {/* Subtle dot grid background */}
        <div className="relative pointer-events-none opacity-5 absolute inset-0 z-0" style={{ backgroundImage: 'radial-gradient(circle, #3f3f46 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

        {/* 
            Centered Workspace Wrapper 
            Matches the VISUAL size of the workspace after scaling so flex centering works reliably.
        */}
        <div 
          className="relative overflow-visible" 
          style={{ width: WIDTH * workspaceScale, height: HEIGHT * workspaceScale }}
        >
          <div 
            className="absolute top-0 left-0 origin-top-left" 
            style={{ width: WIDTH, height: HEIGHT, transform: `scale(${workspaceScale})` }}
          >
            {layers.map((layer) => (
              <canvas
                key={layer.id}
                ref={(el) => { if (el) canvasMap.current.set(layer.id, el); else canvasMap.current.delete(layer.id); }}
                width={WIDTH}
                height={HEIGHT}
                className="absolute top-0 left-0 transition-transform duration-75 ease-out will-change-transform"
                style={getLayerStyle(layer)}
              />
            ))}

            {/* 
                Export Viewport Guide Overlay 
                Fixed relative to the 2000x1400 workspace. 
            */}
            <div 
              className="absolute pointer-events-none ring-1 ring-white/20 z-[100]" 
              style={{ 
                left: (WIDTH - EXPORT_WIDTH) / 2, 
                top: (HEIGHT - EXPORT_HEIGHT) / 2, 
                width: EXPORT_WIDTH, 
                height: EXPORT_HEIGHT,
                boxShadow: '0 0 0 4000px rgba(9, 9, 11, 0.6)'
              }} 
            >
              <div className="absolute -top-10 left-0">
                <div className="text-[28px] font-black text-white/20 uppercase tracking-[0.2em] whitespace-nowrap">GIF EXPORT AREA</div>
                <div className="text-[12px] text-white/10 uppercase tracking-widest -mt-1">Everything inside this frame is recorded</div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Global info overlay */}
        <div className="absolute bottom-6 right-8 pointer-events-none text-zinc-600 text-[10px] text-right uppercase tracking-[0.15em] opacity-40 leading-relaxed font-medium">
            <p>Infinite drawing space enabled</p>
            <p>Parallax depth overflow allowed</p>
            <p>Viewport: {Math.round(workspaceScale * 100)}% scale</p>
        </div>
      </div>
    </div>
  );
}

export default App;