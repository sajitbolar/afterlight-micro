import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Relative base ensures assets resolve cleanly under GitHub Pages repository subpaths.
export default defineConfig({
  base: './',
  plugins: [react()],
});
