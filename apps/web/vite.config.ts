import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@calculus-studio/math-engine': path.resolve(__dirname, '../../packages/math-engine/src/index.ts'),
      '@calculus-studio/curriculum': path.resolve(__dirname, '../../packages/curriculum/src/index.ts'),
      '@calculus-studio/visualizers-2d': path.resolve(__dirname, '../../packages/visualizers-2d/src/index.ts'),
      '@calculus-studio/visualizers-3d': path.resolve(__dirname, '../../packages/visualizers-3d/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    chunkSizeWarningLimit: 1800,
  },
});
