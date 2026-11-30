import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // No GitHub Pages o site fica em /filazero/; localmente fica na raiz.
  base: process.env.VITE_BASE || '/',
  server: { host: true, port: 5200 },
});
