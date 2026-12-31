# AFTERLIGHT Micro

A responsive generative particle art playground built with Vite, React, TypeScript, HTML Canvas 2D, and vanilla CSS. No backend, authentication, or external APIs.

## Features

- **Full-screen interactive Canvas 2D engine** powered by `requestAnimationFrame`, device pixel ratio scaling, offscreen trail buffering, and pre-rendered additive glow/bokeh sprites.
- **Direct interaction**: click or tap to spawn particles, move to bend fields, drag to swirl/stir/plow/paint sparks.
- **Five distinct particle behaviours**:
  1. **Orbit** — Harmonic orbital ribbons precessing around a luminous core.
  2. **Flow field** — Multi-vortex curl-noise fluid currents with seamless edge wrapping.
  3. **Attraction** — Softened gravitational wells folding particles into caustic arcs.
  4. **Repulsion** — Elastic breathing field parting around a kinetic shield and click shockwaves.
  5. **Burst** — Radial explosion impulses with exponential drag and curling embers.
- **Controls & appearance**: particle count, speed, size, trail length, glow intensity, six curated colour palettes, and background customisation (presets + custom colour picker).
- **Artwork actions**: pause/resume, randomise, reseed, clear canvas, and high-resolution PNG export.
- **Saved creations (local)**: save/reopen presets in `localStorage` and copy shareable `#cfg=` preset URLs.
- **Responsive layout**: compact collapsible right sidebar on desktop; collapsible bottom control drawer with mobile-tuned particle limits on smaller viewports.

## Keyboard Shortcuts

- `Space` — Pause / Resume
- `R` — Randomise preset
- `C` — Clear canvas
- `1`–`5` — Switch behaviour
- `H` — Toggle control panel

## Development

```bash
npm install
npm run dev
npm test
npm run lint
npm run build
```

## GitHub Pages Deployment

`vite.config.ts` uses `base: './'` so assets resolve cleanly under any repository subpath (`https://<user>.github.io/<repo>/`). A ready-to-use GitHub Actions workflow is included at `.github/workflows/deploy.yml`.
