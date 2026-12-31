import {
  BACKGROUND_PRESETS,
  BEHAVIOURS,
  PALETTES,
  PARTICLE_LIMITS,
} from '../config/presets';
import type {
  BehaviourId,
  PaletteId,
  PlaygroundConfig,
  SavedCreation,
} from '../types/playground';
import {
  BehaviourIcon,
  ClearIcon,
  ExportIcon,
  PauseIcon,
  PlayIcon,
  ResetIcon,
  ShuffleIcon,
} from './Icons';
import { SavedCreations } from './SavedCreations';
import { Slider } from './Slider';

interface ControlPanelProps {
  config: PlaygroundConfig;
  isCompact: boolean;
  paused: boolean;
  activeCount: number;
  fps: number;
  savedCreations: SavedCreation[];
  onChangeBehaviour: (behaviour: BehaviourId) => void;
  onChangePalette: (palette: PaletteId) => void;
  onUpdateConfig: (partial: Partial<PlaygroundConfig>) => void;
  onTogglePause: () => void;
  onRandomise: () => void;
  onClear: () => void;
  onReset: () => void;
  onExport: () => void;
  onSaveCreation: (name: string) => void;
  onLoadCreation: (creation: SavedCreation) => void;
  onDeleteCreation: (id: string) => void;
  onSharePreset: (config: PlaygroundConfig) => void;
}

export function ControlPanel({
  config,
  isCompact,
  paused,
  activeCount,
  fps,
  savedCreations,
  onChangeBehaviour,
  onChangePalette,
  onUpdateConfig,
  onTogglePause,
  onRandomise,
  onClear,
  onReset,
  onExport,
  onSaveCreation,
  onLoadCreation,
  onDeleteCreation,
  onSharePreset,
}: ControlPanelProps) {
  const limits = isCompact ? PARTICLE_LIMITS.mobile : PARTICLE_LIMITS.desktop;
  const isCustomBg = !BACKGROUND_PRESETS.some(
    (b) => b.hex.toLowerCase() === config.backgroundColor.toLowerCase(),
  );

  return (
    <div className="panel-inner">
      {/* Behaviour Presets */}
      <section className="panel-section">
        <div className="section-header-row">
          <h2 className="section-heading">Behaviour</h2>
          <span className="telemetry-inline" aria-live="off">
            {activeCount.toLocaleString()} pts · {paused ? 'paused' : `${fps} fps`}
          </span>
        </div>
        <div className="behaviour-grid" role="group" aria-label="Particle behaviour presets">
          {BEHAVIOURS.map((item) => {
            const active = config.behaviour === item.id;
            return (
              <button
                key={item.id}
                id={`behaviour-${item.id}`}
                type="button"
                className={`behaviour-btn${active ? ' is-active' : ''}${
                  item.id === 'burst' ? ' is-wide' : ''
                }`}
                onClick={() => onChangeBehaviour(item.id)}
                title={item.description}
                aria-pressed={active}
              >
                <BehaviourIcon id={item.id} className="behaviour-icon" />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Core Simulation Controls */}
      <section className="panel-section">
        <h2 className="section-heading">Parameters</h2>
        <div className="sliders-stack">
          <Slider
            id="slider-particle-count"
            label="Particles"
            value={Math.min(limits.max, Math.max(limits.min, config.particleCount))}
            min={limits.min}
            max={limits.max}
            step={limits.step}
            displayValue={config.particleCount.toLocaleString()}
            onChange={(particleCount) => onUpdateConfig({ particleCount })}
          />
          <Slider
            id="slider-speed"
            label="Speed"
            value={config.speed}
            min={0.1}
            max={3.0}
            step={0.05}
            displayValue={`${config.speed.toFixed(2)}×`}
            onChange={(speed) => onUpdateConfig({ speed })}
          />
          <Slider
            id="slider-size"
            label="Size"
            value={config.particleSize}
            min={0.5}
            max={5.0}
            step={0.1}
            displayValue={`${config.particleSize.toFixed(1)} px`}
            onChange={(particleSize) => onUpdateConfig({ particleSize })}
          />
          <Slider
            id="slider-trail"
            label="Trail length"
            value={config.trailLength}
            min={0}
            max={100}
            step={1}
            displayValue={`${config.trailLength}%`}
            onChange={(trailLength) => onUpdateConfig({ trailLength })}
          />
          <Slider
            id="slider-glow"
            label="Glow intensity"
            value={config.glowIntensity}
            min={0}
            max={100}
            step={1}
            displayValue={`${config.glowIntensity}%`}
            onChange={(glowIntensity) => onUpdateConfig({ glowIntensity })}
          />
        </div>
      </section>

      {/* Colour Palettes */}
      <section className="panel-section">
        <h2 className="section-heading">Palette</h2>
        <div className="palette-grid" role="group" aria-label="Colour palettes">
          {PALETTES.map((pal) => {
            const active = config.palette === pal.id;
            return (
              <button
                key={pal.id}
                id={`palette-${pal.id}`}
                type="button"
                className={`palette-btn${active ? ' is-active' : ''}`}
                onClick={() => onChangePalette(pal.id)}
                aria-pressed={active}
                title={`${pal.name} palette`}
              >
                <span className="palette-dots" aria-hidden="true">
                  {pal.colors.slice(0, 4).map((hex, i) => (
                    <span
                      key={i}
                      className="palette-dot"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
                <span className="palette-name">{pal.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Background Customisation */}
      <section className="panel-section">
        <div className="section-header-row">
          <h2 className="section-heading">Background</h2>
          <span className="mono-chip">{config.backgroundColor.toUpperCase()}</span>
        </div>
        <div className="bg-swatches" role="group" aria-label="Background presets">
          {BACKGROUND_PRESETS.map((bg) => {
            const active =
              config.backgroundColor.toLowerCase() === bg.hex.toLowerCase();
            return (
              <button
                key={bg.id}
                id={`bg-${bg.id}`}
                type="button"
                className={`bg-swatch${active ? ' is-active' : ''}`}
                style={{ backgroundColor: bg.hex }}
                onClick={() => onUpdateConfig({ backgroundColor: bg.hex })}
                title={bg.name}
                aria-label={`${bg.name} background`}
                aria-pressed={active}
              />
            );
          })}
          <label
            className={`bg-swatch bg-swatch-custom${isCustomBg ? ' is-active' : ''}`}
            title="Custom background colour"
            style={isCustomBg ? { backgroundColor: config.backgroundColor } : undefined}
          >
            <input
              id="bg-custom-picker"
              type="color"
              value={config.backgroundColor}
              onChange={(e) => onUpdateConfig({ backgroundColor: e.target.value })}
              aria-label="Pick custom background colour"
            />
            {!isCustomBg && <span className="custom-plus" aria-hidden="true">+</span>}
          </label>
        </div>
      </section>

      {/* Artwork Actions */}
      <section className="panel-section">
        <h2 className="section-heading">Artwork</h2>
        <div className="actions-grid">
          <button
            id="btn-pause-toggle"
            type="button"
            className={`action-btn${paused ? ' is-highlight' : ''}`}
            onClick={onTogglePause}
            aria-label={paused ? 'Resume simulation' : 'Pause simulation'}
          >
            {paused ? <PlayIcon className="icon-sm" /> : <PauseIcon className="icon-sm" />}
            <span>{paused ? 'Resume' : 'Pause'}</span>
          </button>
          <button
            id="btn-randomise"
            type="button"
            className="action-btn"
            onClick={onRandomise}
            aria-label="Randomise artwork configuration"
          >
            <ShuffleIcon className="icon-sm" />
            <span>Randomise</span>
          </button>
          <button
            id="btn-reset"
            type="button"
            className="action-btn"
            onClick={onReset}
            aria-label="Reseed particles"
          >
            <ResetIcon className="icon-sm" />
            <span>Reseed</span>
          </button>
          <button
            id="btn-clear"
            type="button"
            className="action-btn"
            onClick={onClear}
            aria-label="Clear canvas"
          >
            <ClearIcon className="icon-sm" />
            <span>Clear</span>
          </button>
        </div>
        <button
          id="btn-export-png"
          type="button"
          className="export-btn"
          onClick={onExport}
        >
          <ExportIcon className="icon-sm" />
          <span>Export PNG</span>
        </button>
      </section>

      {/* Local Saved Creations & Preset Sharing */}
      <SavedCreations
        creations={savedCreations}
        onSave={onSaveCreation}
        onLoad={onLoadCreation}
        onDelete={onDeleteCreation}
        onShare={onSharePreset}
        currentConfig={config}
      />
    </div>
  );
}
