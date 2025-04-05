import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// the sandbox app; the library itself is built with tsc
export default defineConfig({
  root: 'sandbox',
  plugins: [react()],
  build: { outDir: '../dist-sandbox', emptyOutDir: true },
});
