import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { gameData, genshinConfig } from './src/data/genshin';
import { buildPriceExport } from './src/model/export';
import { DEFAULT_SETTINGS } from './src/state/defaults';

// The browser extension for stygian.moe, built into extension/dist. Content scripts cannot be ES modules,
// so each entry is built separately as a classic script: `--mode content`, then `--mode background`.
const root = fileURLToPath(new URL('.', import.meta.url));

/** A snapshot of prices.json inside the extension, used until the site's copy can be fetched. */
function bundledPrices(): Plugin {
  return {
    name: 'bundled-prices',
    generateBundle() {
      const prices = buildPriceExport(gameData, genshinConfig, DEFAULT_SETTINGS, new Date().toISOString().slice(0, 10));
      this.emitFile({ type: 'asset', fileName: 'prices.json', source: JSON.stringify(prices) });
    },
  };
}

export default defineConfig(({ mode }) => ({
  publicDir: mode === 'content' ? `${root}extension/public` : false,
  plugins: mode === 'background' ? [bundledPrices()] : [],
  build: {
    outDir: `${root}extension/dist`,
    emptyOutDir: mode === 'content',
    lib: {
      entry: `${root}extension/src/${mode}.ts`,
      formats: ['iife'],
      name: `wishGap_${mode}`,
      fileName: () => `${mode}.js`,
    },
  },
}));
