import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Everything (JS, CSS, fonts, data) is inlined into dist/index.html,
// so the calculator works by simply opening the file in a browser.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: {
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 5_000,
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
