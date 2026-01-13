import { Layer, RenderSettings } from '../types';

declare global {
  interface Window {
    GIF: any;
  }
}

/**
 * Generates a GIF by simulating camera movement (parallax) and capturing frames.
 * Now crops the source canvas to the defined export dimensions.
 */
export const generateParallaxGif = (
  layers: Layer[],
  canvasMap: Map<string, HTMLCanvasElement>,
  settings: RenderSettings,
  canvasWidth: number,
  canvasHeight: number,
  exportWidth: number,
  exportHeight: number,
  onProgress: (progress: number) => void
): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    if (!window.GIF) {
      reject(new Error("GIF.js library not loaded"));
      return;
    }

    const workerBlob = new Blob([`importScripts('https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js');`], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(workerBlob);

    const gif = new window.GIF({
      workers: 2,
      quality: 10,
      width: exportWidth,
      height: exportHeight,
      workerScript: workerUrl,
      background: '#09090b', 
      transparent: null
    });

    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = exportWidth;
    tempCanvas.height = exportHeight;
    const ctx = tempCanvas.getContext('2d');

    if (!ctx) {
      reject(new Error("Could not create context"));
      return;
    }

    const frames = 16; 
    const duration = 2000;
    const delay = duration / frames;
    const wobbleAmount = settings.parallaxStrength * 0.8; 

    for (let i = 0; i < frames; i++) {
      const t = (i / frames) * Math.PI * 2;
      const offsetX = Math.sin(t) * wobbleAmount;
      const offsetY = Math.cos(t) * (wobbleAmount * 0.3);

      // Clear frame with the app's dark theme color
      ctx.fillStyle = '#09090b'; 
      ctx.fillRect(0, 0, exportWidth, exportHeight);

      layers.forEach(layer => {
        if (!layer.visible) return;
        const sourceCanvas = canvasMap.get(layer.id);
        if (!sourceCanvas) return;

        const depthFactor = 0.1 + (layer.depth / 10) * 1.5;
        const drawX = -offsetX * depthFactor;
        const drawY = -offsetY * depthFactor;

        let blurAmount = 0;
        if (settings.dofEnabled) {
          const dist = Math.abs(layer.depth - settings.focusDepth);
          blurAmount = dist * settings.blurStrength;
        }

        ctx.save();
        // 1. Center the context on the export frame
        ctx.translate(exportWidth / 2, exportHeight / 2);
        
        // 2. Apply parallax movement
        ctx.translate(drawX, drawY);
        
        // 3. Offset back to draw the larger source canvas centered
        ctx.translate(-canvasWidth / 2, -canvasHeight / 2);
        
        ctx.globalAlpha = layer.opacity;
        if (blurAmount > 0) {
          ctx.filter = `blur(${blurAmount}px)`;
        }

        ctx.drawImage(sourceCanvas, 0, 0);
        ctx.restore();
      });

      gif.addFrame(ctx, { copy: true, delay: delay });
    }

    gif.on('progress', (p: number) => {
      onProgress(p);
    });

    gif.on('finished', (blob: Blob) => {
      URL.revokeObjectURL(workerUrl);
      resolve(blob);
    });

    gif.render();
  });
};