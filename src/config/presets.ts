import type {
  BackgroundPreset,
  BehaviourDefinition,
  BehaviourId,
  PaletteDefinition,
  PaletteId,
  PlaygroundConfig,
} from '../types/playground';

export const BEHAVIOURS: readonly BehaviourDefinition[] = [
  {
    id: 'orbit',
    name: 'Orbit',
    description: 'Harmonic orbital ribbons weaving around a luminous core',
    hint: 'Click to seed a ring · Drag to bend the orbit',
  },
  {
    id: 'flow',
    name: 'Flow field',
    description: 'Multi-vortex curl currents tracing fluid streamlines',
    hint: 'Click to inject droplets · Drag to stir currents',
  },
  {
    id: 'attraction',
    name: 'Attraction',
    description: 'Gravitational convergence forming luminous caustic folds',
    hint: 'Move to pull particles · Drag to sweep gravity well',
  },
  {
    id: 'repulsion',
    name: 'Repulsion',
    description: 'Elastic harmonic field parting around a kinetic shield',
    hint: 'Move to part the field · Click for a shockwave',
  },
  {
    id: 'burst',
    name: 'Burst',
    description: 'Radial explosion impulses with drifting embers',
    hint: 'Click to detonate · Drag to paint sparks',
  },
];

export const PALETTES: readonly PaletteDefinition[] = [
  {
    id: 'afterlight',
    name: 'Afterlight',
    colors: ['#1e6bff', '#22d8ff', '#5e5cff', '#a855f7', '#e0f2ff', '#38bdf8'],
    accent: '#22d8ff',
  },
  {
    id: 'biolume',
    name: 'Biolume',
    colors: ['#0052ff', '#00d9ff', '#38f2e6', '#0ea5e9', '#67e8f9', '#d8fbff'],
    accent: '#38f2e6',
  },
  {
    id: 'prism',
    name: 'Prism',
    colors: ['#22d3ee', '#34d399', '#fbbf24', '#fb7185', '#a78bfa', '#60a5fa'],
    accent: '#60a5fa',
  },
  {
    id: 'nebula',
    name: 'Nebula',
    colors: ['#4f46e5', '#9333ea', '#e879f9', '#38bdf8', '#c084fc', '#f5f3ff'],
    accent: '#c084fc',
  },
  {
    id: 'ember',
    name: 'Ember',
    colors: ['#f43f5e', '#fb923c', '#fbbf24', '#e879f9', '#8b5cf6', '#ffe4e6'],
    accent: '#fb923c',
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    colors: ['#64748b', '#94a3b8', '#cbd5e1', '#e2e8f0', '#f8fafc', '#93c5fd'],
    accent: '#e2e8f0',
  },
];

export const BACKGROUND_PRESETS: readonly BackgroundPreset[] = [
  { id: 'void', name: 'Void', hex: '#020308' },
  { id: 'obsidian', name: 'Obsidian', hex: '#06070d' },
  { id: 'midnight', name: 'Midnight', hex: '#070d1c' },
  { id: 'indigo', name: 'Indigo', hex: '#0d071b' },
  { id: 'slate', name: 'Slate', hex: '#0c1218' },
];

export const PALETTE_MAP: Record<PaletteId, PaletteDefinition> = PALETTES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PaletteId, PaletteDefinition>,
);

export const BEHAVIOUR_MAP: Record<BehaviourId, BehaviourDefinition> = BEHAVIOURS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BehaviourId, BehaviourDefinition>,
);

export const PARTICLE_LIMITS = {
  desktop: { min: 120, max: 3200, defaultCount: 1600, step: 40 },
  mobile: { min: 80, max: 1400, defaultCount: 680, step: 20 },
} as const;

export function getDefaultConfig(isMobile: boolean): PlaygroundConfig {
  return {
    behaviour: 'orbit',
    palette: 'afterlight',
    backgroundColor: '#020308',
    particleCount: isMobile
      ? PARTICLE_LIMITS.mobile.defaultCount
      : PARTICLE_LIMITS.desktop.defaultCount,
    speed: 1.0,
    particleSize: isMobile ? 1.8 : 1.7,
    trailLength: 78,
    glowIntensity: 72,
  };
}

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function createRandomConfig(
  isMobile: boolean,
  current?: PlaygroundConfig,
): PlaygroundConfig {
  const limits = isMobile ? PARTICLE_LIMITS.mobile : PARTICLE_LIMITS.desktop;
  const behaviourChoices = BEHAVIOURS.map((b) => b.id).filter(
    (id) => !current || id !== current.behaviour || Math.random() < 0.2,
  );
  const paletteChoices = PALETTES.map((p) => p.id).filter(
    (id) => !current || id !== current.palette || Math.random() < 0.25,
  );

  const behaviour = pickRandom(behaviourChoices);
  const palette = pickRandom(paletteChoices);
  const backgroundColor = pickRandom(BACKGROUND_PRESETS).hex;

  const baseCount =
    behaviour === 'flow'
      ? randomRange(limits.max * 0.45, limits.max * 0.85)
      : behaviour === 'burst'
        ? randomRange(limits.max * 0.35, limits.max * 0.72)
        : randomRange(limits.max * 0.38, limits.max * 0.8);

  const particleCount = Math.round(baseCount / limits.step) * limits.step;

  return {
    behaviour,
    palette,
    backgroundColor,
    particleCount: Math.max(limits.min, Math.min(limits.max, particleCount)),
    speed: Number(randomRange(0.7, 1.85).toFixed(2)),
    particleSize: Number(randomRange(1.1, 2.8).toFixed(1)),
    trailLength: Math.round(
      behaviour === 'repulsion'
        ? randomRange(25, 65)
        : behaviour === 'flow'
          ? randomRange(72, 92)
          : randomRange(45, 90),
    ),
    glowIntensity: Math.round(randomRange(48, 95)),
  };
}
