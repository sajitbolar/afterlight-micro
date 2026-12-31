import type { PaletteDefinition } from '../types/playground';

export interface PaletteSprites {
  glow: HTMLCanvasElement[];
  bokeh: HTMLCanvasElement[];
  core: HTMLCanvasElement[];
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [120, 200, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function makeSpriteCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D context for sprite generation');
  }
  return [canvas, ctx];
}

/**
 * Generates pre-rendered radial glow, soft bokeh disc, and crisp core sprites.
 * Drawing sprites with additive blending avoids costly Canvas2D shadowBlur stalls.
 */
export function buildPaletteSprites(palette: PaletteDefinition): PaletteSprites {
  const glow: HTMLCanvasElement[] = [];
  const bokeh: HTMLCanvasElement[] = [];
  const core: HTMLCanvasElement[] = [];

  for (const hex of palette.colors) {
    const [r, g, b] = hexToRgb(hex);

    // 1. Soft luminous radial glow with hot white-tinted inner core
    {
      const size = 64;
      const half = size / 2;
      const [c, ctx] = makeSpriteCanvas(size);
      const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0.0, `rgba(255, 255, 255, 0.96)`);
      grad.addColorStop(0.14, `rgba(${Math.min(255, r + 90)}, ${Math.min(255, g + 90)}, ${Math.min(255, b + 90)}, 0.85)`);
      grad.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, 0.42)`);
      grad.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, 0.11)`);
      grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      glow.push(c);
    }

    // 2. Out-of-focus bokeh disc (subtle optical depth-of-field feel)
    {
      const size = 64;
      const half = size / 2;
      const [c, ctx] = makeSpriteCanvas(size);
      const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0.0, `rgba(${r}, ${g}, ${b}, 0.24)`);
      grad.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, 0.26)`);
      grad.addColorStop(0.78, `rgba(${Math.min(255, r + 50)}, ${Math.min(255, g + 50)}, ${Math.min(255, b + 50)}, 0.36)`);
      grad.addColorStop(0.88, `rgba(${r}, ${g}, ${b}, 0.08)`);
      grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      bokeh.push(c);
    }

    // 3. Crisp small dot sprite for low/zero glow mode
    {
      const size = 24;
      const half = size / 2;
      const [c, ctx] = makeSpriteCanvas(size);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.beginPath();
      ctx.arc(half, half, half * 0.72, 0, Math.PI * 2);
      ctx.fill();
      core.push(c);
    }
  }

  return { glow, bokeh, core };
}
