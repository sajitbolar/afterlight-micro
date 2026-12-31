import { BEHAVIOURS, PALETTES, PARTICLE_LIMITS } from '../config/presets';
import type {
  BehaviourId,
  PaletteId,
  PlaygroundConfig,
  SavedCreation,
} from '../types/playground';

const STORAGE_KEY = 'afterlight-micro:saved-creations:v1';
const HASH_PREFIX = '#cfg=';
const MAX_SAVED = 24;

const VALID_BEHAVIOURS = new Set<BehaviourId>(BEHAVIOURS.map((b) => b.id));
const VALID_PALETTES = new Set<PaletteId>(PALETTES.map((p) => p.id));

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function isValidHex(color: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(color);
}

export function sanitizeConfig(
  raw: unknown,
  fallback: PlaygroundConfig,
): PlaygroundConfig {
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<PlaygroundConfig>;

  return {
    behaviour:
      typeof obj.behaviour === 'string' &&
      VALID_BEHAVIOURS.has(obj.behaviour as BehaviourId)
        ? (obj.behaviour as BehaviourId)
        : fallback.behaviour,
    palette:
      typeof obj.palette === 'string' &&
      VALID_PALETTES.has(obj.palette as PaletteId)
        ? (obj.palette as PaletteId)
        : fallback.palette,
    backgroundColor:
      typeof obj.backgroundColor === 'string' && isValidHex(obj.backgroundColor)
        ? obj.backgroundColor
        : fallback.backgroundColor,
    particleCount:
      typeof obj.particleCount === 'number' && Number.isFinite(obj.particleCount)
        ? Math.round(clamp(obj.particleCount, PARTICLE_LIMITS.mobile.min, PARTICLE_LIMITS.desktop.max))
        : fallback.particleCount,
    speed:
      typeof obj.speed === 'number' && Number.isFinite(obj.speed)
        ? Number(clamp(obj.speed, 0.1, 3.0).toFixed(2))
        : fallback.speed,
    particleSize:
      typeof obj.particleSize === 'number' && Number.isFinite(obj.particleSize)
        ? Number(clamp(obj.particleSize, 0.5, 5.0).toFixed(1))
        : fallback.particleSize,
    trailLength:
      typeof obj.trailLength === 'number' && Number.isFinite(obj.trailLength)
        ? Math.round(clamp(obj.trailLength, 0, 100))
        : fallback.trailLength,
    glowIntensity:
      typeof obj.glowIntensity === 'number' && Number.isFinite(obj.glowIntensity)
        ? Math.round(clamp(obj.glowIntensity, 0, 100))
        : fallback.glowIntensity,
  };
}

export function loadSavedCreations(): SavedCreation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedCreation =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.createdAt === 'number' &&
        item.config &&
        typeof item.config === 'object',
    );
  } catch {
    return [];
  }
}

export function saveCreationsToStorage(creations: SavedCreation[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(creations.slice(0, MAX_SAVED)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function buildShareUrl(config: PlaygroundConfig): string {
  const payload = JSON.stringify(config);
  const encoded = btoa(payload)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const url = new URL(window.location.href);
  url.hash = `${HASH_PREFIX}${encoded}`;
  return url.toString();
}

export function readConfigFromUrlHash(fallback: PlaygroundConfig): PlaygroundConfig | null {
  try {
    const hash = window.location.hash;
    if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
    const base64 = hash
      .slice(HASH_PREFIX.length)
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const decoded = atob(padded);
    const parsed = JSON.parse(decoded);
    return sanitizeConfig(parsed, fallback);
  } catch {
    return null;
  }
}
