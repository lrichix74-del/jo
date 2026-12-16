import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  optimizeDeps: {
    exclude: ['@imgly/background-removal'],
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
