import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const buildSha =
  (process.env.VERCEL_GIT_COMMIT_SHA ?? '').trim().slice(0, 7) || 'local';
const buildTime = new Date().toISOString();

export default defineConfig({
  plugins: [react()],
  define: {
    __APP_BUILD_SHA__: JSON.stringify(buildSha),
    __APP_BUILD_TIME__: JSON.stringify(buildTime),
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
        },
      },
    },
  },
});
