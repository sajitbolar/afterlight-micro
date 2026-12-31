import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { ParticleEngine } from '../engine/ParticleEngine';
import type { EngineTelemetry, PlaygroundConfig } from '../types/playground';

export interface ParticleCanvasHandle {
  clear: () => void;
  resetField: (nextConfig?: PlaygroundConfig) => void;
  exportPNG: () => string | null;
}

interface ParticleCanvasProps {
  config: PlaygroundConfig;
  paused: boolean;
  onTelemetry?: (telemetry: EngineTelemetry) => void;
  onFirstInteraction?: () => void;
}

export const ParticleCanvas = forwardRef<ParticleCanvasHandle, ParticleCanvasProps>(
  function ParticleCanvas({ config, paused, onTelemetry, onFirstInteraction }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const engineRef = useRef<ParticleEngine | null>(null);
    const initialConfigRef = useRef<PlaygroundConfig>(config);
    const callbacksRef = useRef({ onTelemetry, onFirstInteraction });

    useEffect(() => {
      callbacksRef.current = { onTelemetry, onFirstInteraction };
    }, [onTelemetry, onFirstInteraction]);

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const engine = new ParticleEngine(canvas, initialConfigRef.current, {
        onTelemetry: (telemetry) => callbacksRef.current.onTelemetry?.(telemetry),
        onFirstInteraction: () => callbacksRef.current.onFirstInteraction?.(),
      });
      engineRef.current = engine;

      return () => {
        engine.destroy();
        engineRef.current = null;
      };
    }, []);

    useEffect(() => {
      engineRef.current?.updateConfig(config);
    }, [config]);

    useEffect(() => {
      engineRef.current?.setPaused(paused);
    }, [paused]);

    useImperativeHandle(
      ref,
      () => ({
        clear: () => engineRef.current?.clear(),
        resetField: (nextConfig?: PlaygroundConfig) =>
          engineRef.current?.resetField(nextConfig),
        exportPNG: () => engineRef.current?.exportPNG() ?? null,
      }),
      [],
    );

    return (
      <canvas
        ref={canvasRef}
        id="particle-canvas"
        className="particle-canvas"
        aria-label="Interactive generative particle canvas"
      />
    );
  },
);
