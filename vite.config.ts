import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base './' ensures OpenGame static build requirement (no leading '/' paths)
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    assetsDir: 'assets',
    sourcemap: false,
  },
});
