import { PALETTE_MAP } from '../config/presets';
import type {
  BehaviourContext,
  EngineTelemetry,
  FieldVortex,
  PaletteDefinition,
  Particle,
  PlaygroundConfig,
  PointerState,
  ShockRing,
  SimulationBounds,
} from '../types/playground';
import { getEffectiveDpr } from '../utils/viewport';
import {
  applyRadialShockwave,
  createInitialVortices,
  createParticle,
  retargetParticlesForBehaviour,
  stepParticle,
} from './behaviours';
import { buildPaletteSprites, type PaletteSprites } from './sprites';

export interface ParticleEngineCallbacks {
  onTelemetry?: (telemetry: EngineTelemetry) => void;
  onFirstInteraction?: () => void;
}

export class ParticleEngine {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly trailCanvas: HTMLCanvasElement;
  private readonly trailCtx: CanvasRenderingContext2D;

  private config: PlaygroundConfig;
  private palette: PaletteDefinition;
  private sprites: PaletteSprites;
  private particles: Particle[] = [];
  private shockRings: ShockRing[] = [];
  private vortices: FieldVortex[] = createInitialVortices(3);
  private noiseSeed = Math.floor(Math.random() * 99999) + 1;

  private bounds: SimulationBounds = { width: 1, height: 1 };
  private dpr = 1;
  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private paused = false;
  private clearedBlank = false;
  private simTime = 0;
  private lastTimestamp = 0;
  private frameCounter = 0;
  private fpsSamples = 0;
  private fpsElapsed = 0;
  private lastBurstTime = 0;
  private lastDragSpawnTime = 0;
  private hasInteracted = false;

  private readonly callbacks: ParticleEngineCallbacks;

  private readonly pointer: PointerState = {
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
    vx: 0,
    vy: 0,
    active: false,
    down: false,
    justPressed: false,
  };

  private readonly boundPointerDown: (e: PointerEvent) => void;
  private readonly boundPointerMove: (e: PointerEvent) => void;
  private readonly boundPointerUp: (e: PointerEvent) => void;
  private readonly boundPointerLeave: (e: PointerEvent) => void;
  private readonly boundWindowResize: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    initialConfig: PlaygroundConfig,
    callbacks: ParticleEngineCallbacks = {},
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Could not initialize Canvas 2D context');
    }
    this.ctx = ctx;

    this.trailCanvas = document.createElement('canvas');
    const trailCtx = this.trailCanvas.getContext('2d');
    if (!trailCtx) {
      throw new Error('Could not initialize offscreen trail buffer');
    }
    this.trailCtx = trailCtx;

    this.config = { ...initialConfig };
    this.palette = PALETTE_MAP[this.config.palette];
    this.sprites = buildPaletteSprites(this.palette);
    this.callbacks = callbacks;

    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerUp = this.handlePointerUp.bind(this);
    this.boundPointerLeave = this.handlePointerLeave.bind(this);
    this.boundWindowResize = this.resize.bind(this);

    this.resize();
    this.seedParticles(this.config.particleCount);
    this.attachEvents();
    this.startLoop();
  }

  private attachEvents(): void {
    this.canvas.addEventListener('pointerdown', this.boundPointerDown);
    window.addEventListener('pointermove', this.boundPointerMove, { passive: true });
    window.addEventListener('pointerup', this.boundPointerUp, { passive: true });
    window.addEventListener('pointercancel', this.boundPointerUp, { passive: true });
    this.canvas.addEventListener('pointerleave', this.boundPointerLeave);
    window.addEventListener('resize', this.boundWindowResize);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.canvas);
    }
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    window.removeEventListener('pointercancel', this.boundPointerUp);
    this.canvas.removeEventListener('pointerleave', this.boundPointerLeave);
    window.removeEventListener('resize', this.boundWindowResize);

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const newWidth = Math.max(1, Math.floor(rect.width || window.innerWidth));
    const newHeight = Math.max(1, Math.floor(rect.height || window.innerHeight));
    const newDpr = getEffectiveDpr();

    if (
      newWidth === this.bounds.width &&
      newHeight === this.bounds.height &&
      newDpr === this.dpr
    ) {
      return;
    }

    const prevW = this.bounds.width;
    const prevH = this.bounds.height;
    const hadParticles = this.particles.length > 0 && prevW > 1 && prevH > 1;

    this.bounds = { width: newWidth, height: newHeight };
    this.dpr = newDpr;

    this.canvas.width = Math.max(1, Math.floor(newWidth * newDpr));
    this.canvas.height = Math.max(1, Math.floor(newHeight * newDpr));
    this.ctx.setTransform(newDpr, 0, 0, newDpr, 0, 0);

    this.trailCanvas.width = Math.max(1, Math.floor(newWidth * newDpr));
    this.trailCanvas.height = Math.max(1, Math.floor(newHeight * newDpr));
    this.trailCtx.setTransform(newDpr, 0, 0, newDpr, 0, 0);
    this.trailCtx.clearRect(0, 0, newWidth, newHeight);

    if (hadParticles) {
      const sx = newWidth / prevW;
      const sy = newHeight / prevH;
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.x *= sx;
        p.y *= sy;
        p.px = p.x;
        p.py = p.y;
      }
    }

    this.composeFrame();
  }

  private getCanvasPoint(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private markInteracted(): void {
    if (!this.hasInteracted) {
      this.hasInteracted = true;
      this.callbacks.onFirstInteraction?.();
    }
  }

  private handlePointerDown(e: PointerEvent): void {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.markInteracted();
    const { x, y } = this.getCanvasPoint(e);
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.prevX = x;
    this.pointer.prevY = y;
    this.pointer.vx = 0;
    this.pointer.vy = 0;
    this.pointer.active = true;
    this.pointer.down = true;
    this.pointer.justPressed = true;

    this.clearedBlank = false;
    this.spawnAt(x, y, this.config.behaviour === 'burst' ? 56 : 32);

    if (this.config.behaviour === 'repulsion') {
      applyRadialShockwave(this.particles, x, y, 290, 560);
      this.addShockRing(x, y, 210);
    } else if (this.config.behaviour === 'burst') {
      applyRadialShockwave(this.particles, x, y, 180, 260);
      this.addShockRing(x, y, 145);
    } else {
      this.addShockRing(x, y, 88);
    }

    if (this.paused) {
      this.renderParticles(0.016);
      this.composeFrame();
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;

    if (!inside && !this.pointer.down) {
      this.pointer.active = false;
      return;
    }

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const dx = x - this.pointer.x;
    const dy = y - this.pointer.y;

    this.pointer.prevX = this.pointer.x;
    this.pointer.prevY = this.pointer.y;
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.vx = Math.max(-1400, Math.min(1400, dx * 32));
    this.pointer.vy = Math.max(-1400, Math.min(1400, dy * 32));
    this.pointer.active = true;

    if (this.pointer.down) {
      this.markInteracted();
      const now = performance.now();
      const interval = this.config.behaviour === 'burst' ? 42 : 55;
      if (now - this.lastDragSpawnTime > interval && Math.hypot(dx, dy) > 4) {
        this.lastDragSpawnTime = now;
        this.clearedBlank = false;
        this.spawnAt(x, y, this.config.behaviour === 'burst' ? 14 : 6);
      }
    }
  }

  private handlePointerUp(): void {
    this.pointer.down = false;
  }

  private handlePointerLeave(): void {
    if (!this.pointer.down) {
      this.pointer.active = false;
    }
  }

  private addShockRing(x: number, y: number, maxRadius: number): void {
    const colors = this.palette.colors;
    const color = colors[Math.floor(Math.random() * colors.length)];
    this.shockRings.push({
      x,
      y,
      radius: 6,
      maxRadius,
      alpha: 0.65,
      color,
      lineWidth: 1.5,
    });
  }

  public spawnAt(x: number, y: number, amount = 28): void {
    const paletteLen = this.palette.colors.length;
    const cap = Math.max(this.config.particleCount + 360, 420);

    for (let i = 0; i < amount; i++) {
      const p = createParticle(
        i,
        amount,
        this.bounds,
        paletteLen,
        this.config.behaviour,
        { x, y },
      );
      if (this.particles.length < cap) {
        this.particles.push(p);
      } else {
        // Recycle oldest slots smoothly so performance stays locked at 60 FPS
        const replaceIdx = Math.floor(Math.random() * this.particles.length);
        this.particles[replaceIdx] = p;
      }
    }
  }

  private seedParticles(count: number): void {
    this.particles = [];
    const paletteLen = this.palette.colors.length;
    for (let i = 0; i < count; i++) {
      this.particles.push(
        createParticle(i, count, this.bounds, paletteLen, this.config.behaviour),
      );
    }
  }

  public updateConfig(nextConfig: PlaygroundConfig): void {
    const prev = this.config;
    this.config = { ...nextConfig };

    if (nextConfig.palette !== prev.palette) {
      this.palette = PALETTE_MAP[nextConfig.palette];
      this.sprites = buildPaletteSprites(this.palette);
      const len = this.palette.colors.length;
      for (let i = 0; i < this.particles.length; i++) {
        this.particles[i].colorIndex = this.particles[i].colorIndex % len;
      }
    }

    if (nextConfig.behaviour !== prev.behaviour) {
      this.vortices = createInitialVortices(nextConfig.behaviour === 'flow' ? 3 : 2);
      this.noiseSeed = Math.floor(Math.random() * 99999) + 1;
      if (this.clearedBlank || this.particles.length === 0) {
        this.seedParticles(nextConfig.particleCount);
        this.clearedBlank = false;
      } else {
        retargetParticlesForBehaviour(this.particles, this.bounds, nextConfig.behaviour);
      }
      // Subtle fade reset on behaviour switch so new pattern shines cleanly
      this.fadeTrails(0.55);
    }

    if (nextConfig.particleCount !== prev.particleCount && !this.clearedBlank) {
      this.reconcileParticleCount(nextConfig.particleCount);
    }

    if (this.paused) {
      this.composeFrame();
    }
  }

  private reconcileParticleCount(target: number): void {
    const paletteLen = this.palette.colors.length;
    if (this.particles.length < target) {
      const addCount = target - this.particles.length;
      for (let i = 0; i < addCount; i++) {
        this.particles.push(
          createParticle(
            this.particles.length,
            target,
            this.bounds,
            paletteLen,
            this.config.behaviour,
          ),
        );
      }
    } else if (this.particles.length > target) {
      this.particles.length = target;
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (!paused) {
      this.lastTimestamp = performance.now();
    }
  }

  public clear(): void {
    this.particles = [];
    this.shockRings = [];
    this.clearedBlank = true;
    this.trailCtx.clearRect(0, 0, this.bounds.width, this.bounds.height);
    this.composeFrame();
    this.emitTelemetry(0);
  }

  public resetField(nextConfig?: PlaygroundConfig): void {
    if (nextConfig) {
      this.config = { ...nextConfig };
      this.palette = PALETTE_MAP[this.config.palette];
      this.sprites = buildPaletteSprites(this.palette);
    }
    this.noiseSeed = Math.floor(Math.random() * 99999) + 1;
    this.vortices = createInitialVortices(this.config.behaviour === 'flow' ? 3 : 2);
    this.shockRings = [];
    this.clearedBlank = false;
    this.trailCtx.clearRect(0, 0, this.bounds.width, this.bounds.height);
    this.seedParticles(this.config.particleCount);
    this.composeFrame();
  }

  public exportPNG(): string | null {
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = this.canvas.width;
    exportCanvas.height = this.canvas.height;
    const ectx = exportCanvas.getContext('2d');
    if (!ectx) return null;

    ectx.fillStyle = this.config.backgroundColor;
    ectx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    this.drawAmbientBackdrop(ectx, exportCanvas.width, exportCanvas.height);
    ectx.drawImage(this.trailCanvas, 0, 0);

    const dataUrl = exportCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    link.download = `afterlight-${this.config.behaviour}-${timestamp}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return dataUrl;
  }

  private drawAmbientBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
  ): void {
    // Whisper-subtle atmospheric depth vignette so pure black feels infinite and rich
    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.48,
      Math.min(w, h) * 0.08,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72,
    );
    grad.addColorStop(0, 'rgba(34, 88, 165, 0.065)');
    grad.addColorStop(0.55, 'rgba(56, 28, 108, 0.025)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.24)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  private fadeTrails(forceAlpha?: number): void {
    const tctx = this.trailCtx;
    const { width, height } = this.bounds;
    const trailNorm = Math.max(0, Math.min(1, this.config.trailLength / 100));

    if (forceAlpha === undefined && trailNorm <= 0.02) {
      tctx.clearRect(0, 0, width, height);
      return;
    }

    // Exponential curve gives fine control across silky long-exposure light trails
    const fadeAlpha =
      forceAlpha !== undefined
        ? forceAlpha
        : 0.42 * Math.pow(1 - trailNorm * 0.96, 1.85) + 0.012;

    tctx.save();
    tctx.globalCompositeOperation = 'destination-out';
    tctx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha.toFixed(4)})`;
    tctx.fillRect(0, 0, width, height);
    tctx.restore();

    // Prevent faint 8-bit alpha stalling during ultra-long exposures
    if (forceAlpha === undefined && this.frameCounter % 22 === 0 && fadeAlpha < 0.045) {
      tctx.save();
      tctx.globalCompositeOperation = 'destination-out';
      tctx.fillStyle = 'rgba(0, 0, 0, 0.04)';
      tctx.fillRect(0, 0, width, height);
      tctx.restore();
    }
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (timestamp: number) => {
      this.rafId = requestAnimationFrame(tick);

      const rawDt = (timestamp - this.lastTimestamp) / 1000;
      this.lastTimestamp = timestamp;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (!this.paused) {
        this.frameCounter++;
        this.simTime += dt;
        this.stepSimulation(dt);
        this.renderParticles(dt);
      } else {
        this.decayShockRings(dt);
      }

      this.composeFrame();

      this.pointer.vx *= 0.84;
      this.pointer.vy *= 0.84;
      this.pointer.justPressed = false;

      // Report lightweight telemetry at ~2 Hz (never every frame!)
      this.fpsSamples++;
      this.fpsElapsed += rawDt;
      if (this.fpsElapsed >= 0.5) {
        const fps = Math.round(this.fpsSamples / Math.max(0.001, this.fpsElapsed));
        this.emitTelemetry(this.paused ? 0 : fps);
        this.fpsSamples = 0;
        this.fpsElapsed = 0;
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private emitTelemetry(fps: number): void {
    this.callbacks.onTelemetry?.({
      fps,
      activeCount: this.particles.length,
    });
  }

  private stepSimulation(dt: number): void {
    if (this.clearedBlank) return;

    // Gentle ambient fireworks in Burst mode so canvas never goes idle
    if (
      this.config.behaviour === 'burst' &&
      this.simTime - this.lastBurstTime > 1.75 / Math.max(0.45, this.config.speed)
    ) {
      this.lastBurstTime = this.simTime;
      const bx = this.bounds.width * (0.2 + Math.random() * 0.6);
      const by = this.bounds.height * (0.2 + Math.random() * 0.56);
      this.addShockRing(bx, by, 105 + Math.random() * 55);
      applyRadialShockwave(this.particles, bx, by, 210, 220);
    }

    const simCtx: BehaviourContext = {
      dt,
      time: this.simTime,
      speed: this.config.speed,
      bounds: this.bounds,
      pointer: this.pointer,
      vortices: this.vortices,
      noiseSeed: this.noiseSeed,
    };

    const list = this.particles;
    const behaviour = this.config.behaviour;
    for (let i = 0; i < list.length; i++) {
      stepParticle(list[i], behaviour, simCtx);
    }

    this.decayShockRings(dt);
  }

  private decayShockRings(dt: number): void {
    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const ring = this.shockRings[i];
      ring.radius += (ring.maxRadius - ring.radius) * Math.min(1, dt * 6.5) + 45 * dt;
      ring.alpha -= dt * 1.45;
      if (ring.alpha <= 0.01 || ring.radius >= ring.maxRadius) {
        this.shockRings.splice(i, 1);
      }
    }
  }

  private renderParticles(dt: number): void {
    this.fadeTrails();
    if (this.particles.length === 0) return;

    const tctx = this.trailCtx;
    const glowNorm = Math.max(0, Math.min(1, this.config.glowIntensity / 100));
    const trailNorm = Math.max(0, Math.min(1, this.config.trailLength / 100));
    const baseSize = this.config.particleSize;
    const colors = this.palette.colors;
    const glowSprites = this.sprites.glow;
    const bokehSprites = this.sprites.bokeh;
    const coreSprites = this.sprites.core;
    const isBurst = this.config.behaviour === 'burst';
    const isFlow = this.config.behaviour === 'flow';
    const isOrbit = this.config.behaviour === 'orbit';

    // 1. Velocity-aligned ribbon strokes (creates the silky woven art lines)
    if (trailNorm > 0.04 || isFlow || isOrbit) {
      tctx.save();
      tctx.globalCompositeOperation = 'lighter';
      tctx.lineCap = 'round';

      const lineBoost = isFlow ? 1.15 : isOrbit ? 0.92 : 0.72;
      // Group strokes loosely by palette color to reduce state churn
      const buckets: Particle[][] = colors.map(() => []);
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        if (p.bokeh) continue;
        buckets[p.colorIndex % colors.length].push(p);
      }

      for (let c = 0; c < buckets.length; c++) {
        const bucket = buckets[c];
        if (bucket.length === 0) continue;
        tctx.strokeStyle = colors[c];
        tctx.lineWidth = Math.max(0.65, baseSize * lineBoost * 0.68);
        tctx.globalAlpha = 0.22 + glowNorm * 0.34;
        tctx.beginPath();
        for (let i = 0; i < bucket.length; i++) {
          const p = bucket[i];
          const dx = p.x - p.px;
          const dy = p.y - p.py;
          const moveSq = dx * dx + dy * dy;
          if (moveSq < 0.04 || moveSq > 160 * 160) continue;
          tctx.moveTo(p.px, p.py);
          tctx.lineTo(p.x, p.y);
        }
        tctx.stroke();
      }
      tctx.restore();
    }

    // 2. Luminous particle heads & depth-of-field bokeh sprites
    tctx.save();
    tctx.globalCompositeOperation = glowNorm > 0.06 ? 'lighter' : 'source-over';

    const glowRadiusMult = 1.65 + glowNorm * 3.1;
    const drawGlow = glowNorm > 0.06;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const idx = p.colorIndex % colors.length;

      let lifeAlpha = 1;
      if (isBurst) {
        const t = Math.min(1, p.age / Math.max(0.2, p.maxAge));
        lifeAlpha = t < 0.08 ? t / 0.08 : Math.pow(1 - t, 1.35);
      }

      const alpha = p.alpha * lifeAlpha * (p.bokeh ? 0.55 + glowNorm * 0.45 : 0.72 + glowNorm * 0.28);
      if (alpha <= 0.015) continue;

      if (p.bokeh) {
        if (!drawGlow && baseSize < 1.2) continue;
        const r = baseSize * p.sizeFactor * (1.2 + glowNorm * 1.45);
        tctx.globalAlpha = Math.min(0.45, alpha * 0.55);
        tctx.drawImage(bokehSprites[idx], p.x - r, p.y - r, r * 2, r * 2);
      } else if (drawGlow) {
        const r = baseSize * p.sizeFactor * glowRadiusMult;
        tctx.globalAlpha = Math.min(1, alpha * (0.48 + glowNorm * 0.46));
        tctx.drawImage(glowSprites[idx], p.x - r, p.y - r, r * 2, r * 2);
      } else {
        const r = Math.max(0.85, baseSize * p.sizeFactor * 1.15);
        tctx.globalAlpha = Math.min(1, alpha);
        tctx.drawImage(coreSprites[idx], p.x - r, p.y - r, r * 2, r * 2);
      }
    }

    tctx.restore();
    void dt;
  }

  private composeFrame(): void {
    const { width, height } = this.bounds;
    const ctx = this.ctx;

    ctx.save();
    ctx.fillStyle = this.config.backgroundColor;
    ctx.fillRect(0, 0, width, height);
    this.drawAmbientBackdrop(ctx, width, height);

    // Draw accumulated luminous particle layer
    ctx.drawImage(this.trailCanvas, 0, 0, width, height);

    // Draw transient shock rings (never saved into trailCanvas or PNG export)
    if (this.shockRings.length > 0) {
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.shockRings.length; i++) {
        const ring = this.shockRings[i];
        ctx.strokeStyle = ring.color;
        ctx.globalAlpha = Math.max(0, ring.alpha * 0.55);
        ctx.lineWidth = ring.lineWidth;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    // Whisper-subtle pointer reticle while interacting on canvas
    if (this.pointer.active && (this.pointer.down || this.config.behaviour === 'repulsion' || this.config.behaviour === 'attraction')) {
      const r = this.pointer.down ? 24 : 16;
      ctx.strokeStyle = this.palette.accent;
      ctx.globalAlpha = this.pointer.down ? 0.34 : 0.16;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(this.pointer.x, this.pointer.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
