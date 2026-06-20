import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/Collect-it/',
  plugins: [react()],
  server: {
    port: 5173,
    open: true
  },
  build: {
    outDir: '../docs',
    sourcemap: false
  }
});
