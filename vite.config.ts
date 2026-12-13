import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { gameData, genshinConfig } from './src/data/genshin';
import { buildPriceExport } from './src/model/export';
import { DEFAULT_SETTINGS } from './src/state/defaults';

const pricesJson = () => JSON.stringify(buildPriceExport(gameData, genshinConfig, DEFAULT_SETTINGS, new Date().toISOString().slice(0, 10)));

/** Publishes prices.json (latest version, default settings) next to the site for the browser extension. */
function priceExport(): Plugin {
  return {
    name: 'price-export',
    configureServer(server) {
      server.middlewares.use('/prices.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.end(pricesJson());
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'prices.json', source: pricesJson() });
    },
  };
}

// Everything (JS, CSS, fonts, data) is inlined into dist/index.html,
// so the calculator works by simply opening the file in a browser.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile(), priceExport()],
  build: {
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 5_000,
  },
  test: {
    include: ['src/**/*.test.ts', 'extension/**/*.test.ts'],
  },
});
