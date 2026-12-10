import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Khi dev: mọi request /api được chuyển tới backend (cổng 3000)
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
});
