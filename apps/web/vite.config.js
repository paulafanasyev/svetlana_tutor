import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';
import chineseFrp from './frp-chinese-plugin.js';
import nooContent from './frp-noo-content.js';

// SINGLE=1 keeps the one-file demo available; BASE is overridden by Pages in CI.
// The single-file plugin inlines dynamic imports, which Rollup cannot combine with manualChunks.
const single = !!process.env.SINGLE;
const piperStubPath = fileURLToPath(new URL('./src/audio/piperDisabledStub.js', import.meta.url));

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const piperDevOptIn = command === 'serve'
    && mode === 'development'
    && env.VITE_ENABLE_PIPER_TTS === 'true';

  return {
    base: process.env.BASE || './',
    plugins: [react(), chineseFrp(), nooContent(), ...(single ? [viteSingleFile()] : [])],
    define: {
      __PIPER_DEV_ALLOWED__: JSON.stringify(piperDevOptIn),
    },
    resolve: {
      alias: command === 'build'
        ? [{ find: '@mintplex-labs/piper-tts-web', replacement: piperStubPath }]
        : [],
    },
    build: {
      target: 'es2020',
      chunkSizeWarningLimit: 4000,
      rollupOptions: {
        output: single ? {} : {
          manualChunks(id) {
            if (/[\\/]node_modules[\\/](react|react-dom|react-router-dom|react-router|scheduler)[\\/]/.test(id)) return 'vendor';
          },
        },
      },
    },
  };
});
