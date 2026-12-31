import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlPanel } from './components/ControlPanel';
import {
  ChevronIcon,
  PauseIcon,
  PlayIcon,
  ShuffleIcon,
  SlidersIcon,
} from './components/Icons';
import {
  ParticleCanvas,
  type ParticleCanvasHandle,
} from './components/ParticleCanvas';
import {
  BEHAVIOUR_MAP,
  BEHAVIOURS,
  createRandomConfig,
  getDefaultConfig,
  PARTICLE_LIMITS,
} from './config/presets';
import type {
  BehaviourId,
  EngineTelemetry,
  PaletteId,
  PlaygroundConfig,
  SavedCreation,
} from './types/playground';
import {
  buildShareUrl,
  loadSavedCreations,
  readConfigFromUrlHash,
  saveCreationsToStorage,
} from './utils/storage';
import { detectCompactViewport } from './utils/viewport';

export default function App() {
  const [isCompact, setIsCompact] = useState<boolean>(() => detectCompactViewport());
  const [config, setConfig] = useState<PlaygroundConfig>(() => {
    const compact = detectCompactViewport();
    const defaults = getDefaultConfig(compact);
    return readConfigFromUrlHash(defaults) ?? defaults;
  });
  const [paused, setPaused] = useState(false);
  const [panelOpen, setPanelOpen] = useState<boolean>(() => !detectCompactViewport());
  const [telemetry, setTelemetry] = useState<EngineTelemetry>(() => ({
    fps: 60,
    activeCount: config.particleCount,
  }));
  const [hasInteracted, setHasInteracted] = useState(false);
  const [savedCreations, setSavedCreations] = useState<SavedCreation[]>(() =>
    loadSavedCreations(),
  );
  const [toast, setToast] = useState<string | null>(null);

  const canvasRef = useRef<ParticleCanvasHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Track responsive layout shifts cleanly between desktop sidebar and mobile drawer
  useEffect(() => {
    const onResize = () => {
      const compact = window.innerWidth < 860;
      setIsCompact((prev) => {
        if (prev !== compact) {
          setPanelOpen(!compact);
          setConfig((cfg) => {
            const limits = compact ? PARTICLE_LIMITS.mobile : PARTICLE_LIMITS.desktop;
            if (cfg.particleCount > limits.max) {
              return { ...cfg, particleCount: limits.max };
            }
            return cfg;
          });
        }
        return compact;
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleUpdateConfig = useCallback((partial: Partial<PlaygroundConfig>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleChangeBehaviour = useCallback((behaviour: BehaviourId) => {
    setConfig((prev) => ({ ...prev, behaviour }));
  }, []);

  const handleChangePalette = useCallback((palette: PaletteId) => {
    setConfig((prev) => ({ ...prev, palette }));
  }, []);

  const handleTogglePause = useCallback(() => {
    setPaused((prev) => !prev);
  }, []);

  const handleRandomise = useCallback(() => {
    setConfig((prev) => {
      const next = createRandomConfig(isCompact, prev);
      canvasRef.current?.resetField(next);
      return next;
    });
    setPaused(false);
    showToast('Randomised preset');
  }, [isCompact, showToast]);

  const handleClear = useCallback(() => {
    canvasRef.current?.clear();
    showToast('Canvas cleared · Click or tap to spawn');
  }, [showToast]);

  const handleReset = useCallback(() => {
    canvasRef.current?.resetField(config);
    setPaused(false);
    showToast('Particles reseeded');
  }, [config, showToast]);

  const handleExport = useCallback(() => {
    const url = canvasRef.current?.exportPNG();
    if (url) {
      showToast('Exported PNG artwork');
    }
  }, [showToast]);

  const handleSaveCreation = useCallback(
    (name: string) => {
      const entry: SavedCreation = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name,
        createdAt: Date.now(),
        config: { ...config },
      };
      setSavedCreations((prev) => {
        const next = [entry, ...prev].slice(0, 24);
        saveCreationsToStorage(next);
        return next;
      });
      showToast(`Saved "${name}"`);
    },
    [config, showToast],
  );

  const handleLoadCreation = useCallback(
    (creation: SavedCreation) => {
      const limits = isCompact ? PARTICLE_LIMITS.mobile : PARTICLE_LIMITS.desktop;
      const nextConfig: PlaygroundConfig = {
        ...creation.config,
        particleCount: Math.max(
          limits.min,
          Math.min(limits.max, creation.config.particleCount),
        ),
      };
      setConfig(nextConfig);
      canvasRef.current?.resetField(nextConfig);
      setPaused(false);
      showToast(`Loaded "${creation.name}"`);
    },
    [isCompact, showToast],
  );

  const handleDeleteCreation = useCallback((id: string) => {
    setSavedCreations((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveCreationsToStorage(next);
      return next;
    });
  }, []);

  const handleSharePreset = useCallback(
    async (targetConfig: PlaygroundConfig) => {
      const shareUrl = buildShareUrl(targetConfig);
      window.history.replaceState(null, '', shareUrl);
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Share link copied');
      } catch {
        showToast('Preset URL updated in address bar');
      }
    },
    [showToast],
  );

  // Subtle keyboard shortcuts (ignored when typing inside inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePause();
      } else if (e.key === 'r' || e.key === 'R') {
        handleRandomise();
      } else if (e.key === 'c' || e.key === 'C') {
        handleClear();
      } else if (e.key === 'h' || e.key === 'H') {
        setPanelOpen((prev) => !prev);
      } else if (e.key >= '1' && e.key <= '5') {
        const idx = Number(e.key) - 1;
        if (BEHAVIOURS[idx]) {
          handleChangeBehaviour(BEHAVIOURS[idx].id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleChangeBehaviour, handleClear, handleRandomise, handleTogglePause]);

  const activeBehaviour = BEHAVIOUR_MAP[config.behaviour];

  return (
    <div
      className={`app-shell${panelOpen && !isCompact ? ' has-sidebar' : ''}${
        isCompact ? ' is-compact' : ''
      }`}
      style={{ backgroundColor: config.backgroundColor }}
    >
      <main className="stage" aria-label="Particle art stage">
        <ParticleCanvas
          ref={canvasRef}
          config={config}
          paused={paused}
          onTelemetry={setTelemetry}
          onFirstInteraction={() => setHasInteracted(true)}
        />

        {/* Minimal floating brand identity */}
        <header className="stage-brand">
          <h1 className="brand-title">
            AFTERLIGHT
            <span className="brand-sub">Micro</span>
          </h1>
        </header>

        {/* Subtle desktop toggle button when sidebar is collapsed */}
        {!isCompact && !panelOpen && (
          <button
            id="btn-expand-sidebar"
            type="button"
            className="floating-toggle"
            onClick={() => setPanelOpen(true)}
            aria-label="Open controls panel"
          >
            <SlidersIcon className="icon-sm" />
            <span>Controls</span>
          </button>
        )}

        {/* Quiet interaction hint — fades smoothly after first pointer interaction */}
        <p
          className={`stage-hint${hasInteracted ? ' is-hidden' : ''}`}
          aria-hidden={hasInteracted}
        >
          {activeBehaviour.hint}
        </p>

        {/* Transient feedback toast */}
        {toast && (
          <div className="toast-pill" role="status" aria-live="polite">
            {toast}
          </div>
        )}

        {/* Mobile collapsed floating pill bar */}
        {isCompact && (
          <div className={`mobile-dock${panelOpen ? ' is-drawer-open' : ''}`}>
            <button
              id="mobile-toggle-pause"
              type="button"
              className="dock-icon-btn"
              onClick={handleTogglePause}
              aria-label={paused ? 'Resume simulation' : 'Pause simulation'}
            >
              {paused ? <PlayIcon className="icon-sm" /> : <PauseIcon className="icon-sm" />}
            </button>
            <button
              id="mobile-randomise"
              type="button"
              className="dock-icon-btn"
              onClick={handleRandomise}
              aria-label="Randomise"
            >
              <ShuffleIcon className="icon-sm" />
            </button>
            <button
              id="mobile-toggle-panel"
              type="button"
              className="dock-controls-btn"
              onClick={() => setPanelOpen((prev) => !prev)}
              aria-expanded={panelOpen}
              aria-controls="control-drawer"
            >
              <SlidersIcon className="icon-sm" />
              <span>{panelOpen ? 'Close' : activeBehaviour.name}</span>
              <ChevronIcon
                direction={panelOpen ? 'down' : 'up'}
                className="icon-xs"
              />
            </button>
          </div>
        )}
      </main>

      {/* Desktop compact sidebar / Mobile collapsible bottom sheet */}
      <aside
        id="control-drawer"
        className={`control-panel${panelOpen ? ' is-open' : ' is-closed'}${
          isCompact ? ' is-mobile-sheet' : ' is-desktop-sidebar'
        }`}
        aria-label="Particle controls"
      >
        <div className="panel-header">
          {isCompact ? (
            <button
              type="button"
              className="sheet-handle-btn"
              onClick={() => setPanelOpen(false)}
              aria-label="Collapse control panel"
            >
              <span className="sheet-handle" />
            </button>
          ) : (
            <>
              <span className="panel-title">Controls</span>
              <button
                id="btn-collapse-sidebar"
                type="button"
                className="panel-collapse-btn"
                onClick={() => setPanelOpen(false)}
                aria-label="Hide controls sidebar"
                title="Hide controls (H)"
              >
                <ChevronIcon direction="right" className="icon-sm" />
              </button>
            </>
          )}
        </div>

        <div className="panel-scroll">
          <ControlPanel
            config={config}
            isCompact={isCompact}
            paused={paused}
            activeCount={telemetry.activeCount}
            fps={telemetry.fps}
            savedCreations={savedCreations}
            onChangeBehaviour={handleChangeBehaviour}
            onChangePalette={handleChangePalette}
            onUpdateConfig={handleUpdateConfig}
            onTogglePause={handleTogglePause}
            onRandomise={handleRandomise}
            onClear={handleClear}
            onReset={handleReset}
            onExport={handleExport}
            onSaveCreation={handleSaveCreation}
            onLoadCreation={handleLoadCreation}
            onDeleteCreation={handleDeleteCreation}
            onSharePreset={handleSharePreset}
          />
        </div>

        {!isCompact && (
          <footer className="panel-footer">
            <span>Space pause · R random · C clear · 1–5 mode · H hide</span>
          </footer>
        )}
      </aside>
    </div>
  );
}
