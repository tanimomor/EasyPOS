import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  // In development the app calls /api on its own address and Vite passes it to the API, so there is no CORS to set up.
  server: { port: 5173, proxy: { '/api': { target: process.env.API_URL ?? 'http://localhost:4000', changeOrigin: true } } },
  test: { environment: 'jsdom', globals: true, setupFiles: ['./src/test/setup.ts'], css: false },
});
