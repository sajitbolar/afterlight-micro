import { useState } from 'react';
import { BEHAVIOUR_MAP, PALETTE_MAP } from '../config/presets';
import type { PlaygroundConfig, SavedCreation } from '../types/playground';
import { BookmarkIcon, ChevronIcon, ClearIcon, ShareIcon } from './Icons';

interface SavedCreationsProps {
  creations: SavedCreation[];
  onSave: (name: string) => void;
  onLoad: (creation: SavedCreation) => void;
  onDelete: (id: string) => void;
  onShare: (config: PlaygroundConfig) => void;
  currentConfig: PlaygroundConfig;
}

export function SavedCreations({
  creations,
  onSave,
  onLoad,
  onDelete,
  onShare,
  currentConfig,
}: SavedCreationsProps) {
  const [open, setOpen] = useState(false);
  const [draftName, setDraftName] = useState('');

  const handleSave = () => {
    const trimmed = draftName.trim();
    const fallbackName = `${BEHAVIOUR_MAP[currentConfig.behaviour].name} · ${PALETTE_MAP[currentConfig.palette].name}`;
    onSave(trimmed || fallbackName);
    setDraftName('');
  };

  return (
    <section className="panel-section saved-section">
      <button
        id="toggle-saved-creations"
        type="button"
        className="accordion-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
      >
        <span className="section-heading">
          Saved creations
          {creations.length > 0 && (
            <span className="saved-count">{creations.length}</span>
          )}
        </span>
        <ChevronIcon
          direction={open ? 'up' : 'down'}
          className="icon-xs muted-icon"
        />
      </button>

      {open && (
        <div className="saved-body">
          <div className="saved-actions-row">
            <input
              id="saved-name-input"
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave();
              }}
              placeholder="Preset name..."
              className="saved-input"
              maxLength={32}
              aria-label="Name for saved creation"
            />
            <button
              id="btn-save-creation"
              type="button"
              className="mini-btn"
              onClick={handleSave}
              title="Save current configuration locally"
            >
              <BookmarkIcon className="icon-xs" />
              Save
            </button>
            <button
              id="btn-share-preset"
              type="button"
              className="mini-btn icon-only"
              onClick={() => onShare(currentConfig)}
              title="Copy shareable preset link"
              aria-label="Copy shareable preset link"
            >
              <ShareIcon className="icon-xs" />
            </button>
          </div>

          {creations.length === 0 ? (
            <p className="saved-empty">
              Stored locally in your browser. Save presets or copy a share link.
            </p>
          ) : (
            <ul className="saved-list">
              {creations.map((item) => {
                const pal = PALETTE_MAP[item.config.palette];
                return (
                  <li key={item.id} className="saved-item">
                    <button
                      type="button"
                      className="saved-load-btn"
                      onClick={() => onLoad(item)}
                      title={`Load ${item.name}`}
                    >
                      <span
                        className="saved-swatch"
                        style={{
                          background: `linear-gradient(135deg, ${pal.colors[0]}, ${pal.colors[1]}, ${pal.colors[3]})`,
                        }}
                      />
                      <span className="saved-item-name">{item.name}</span>
                    </button>
                    <button
                      type="button"
                      className="saved-delete-btn"
                      onClick={() => onDelete(item.id)}
                      aria-label={`Delete ${item.name}`}
                      title="Delete saved creation"
                    >
                      <ClearIcon className="icon-xs" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
