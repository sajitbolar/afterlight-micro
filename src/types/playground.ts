export type BehaviourId = 'orbit' | 'flow' | 'attraction' | 'repulsion' | 'burst';

export type PaletteId =
  | 'afterlight'
  | 'biolume'
  | 'prism'
  | 'nebula'
  | 'ember'
  | 'monochrome';

export interface PaletteDefinition {
  id: PaletteId;
  name: string;
  colors: readonly string[];
  accent: string;
}

export interface BackgroundPreset {
  id: string;
  name: string;
  hex: string;
}

export interface BehaviourDefinition {
  id: BehaviourId;
  name: string;
  description: string;
  /** Subtle tuning multiplier or short micro-label shown as title/aria */
  hint: string;
}

export interface PlaygroundConfig {
  behaviour: BehaviourId;
  palette: PaletteId;
  backgroundColor: string;
  particleCount: number;
  speed: number;
  particleSize: number;
  trailLength: number; // 0 to 100
  glowIntensity: number; // 0 to 100
}

export interface SavedCreation {
  id: string;
  name: string;
  createdAt: number;
  config: PlaygroundConfig;
}

export interface EngineTelemetry {
  fps: number;
  activeCount: number;
}

export interface PointerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  prevX: number;
  prevY: number;
  active: boolean; // hovering or touching
  down: boolean; // mouse pressed or touch dragging
  justPressed: boolean;
}

export interface Particle {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  /** Normalized rest/anchor position [0..1] for repulsion / spatial memory */
  homeX: number;
  homeY: number;
  /** Orbit & harmonic characteristics */
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
  orbitTilt: number;
  /** General particle attributes */
  sizeFactor: number;
  alpha: number;
  colorIndex: number;
  /** 0 = normal crisp dot/ribbon, 1 = soft bokeh halo dot */
  bokeh: number;
  /** Lifecycle for burst mode (and respawn transitions) */
  age: number;
  maxAge: number;
  seed: number;
  /** If spawned by click/tap impulse */
  spawned: boolean;
}

export interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

export interface FieldVortex {
  nx: number; // normalized 0..1
  ny: number;
  strength: number; // signed: + CCW, - CW
  phase: number;
  speed: number;
  radius: number; // normalized falloff
}

export interface SimulationBounds {
  width: number;
  height: number;
}

export interface BehaviourContext {
  dt: number; // clamped delta time in seconds (~0.016)
  time: number; // elapsed simulation seconds
  speed: number;
  bounds: SimulationBounds;
  pointer: PointerState;
  vortices: readonly FieldVortex[];
  noiseSeed: number;
}
