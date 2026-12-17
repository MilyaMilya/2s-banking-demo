import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const localPath = (relativePath: string) => fileURLToPath(new URL(relativePath, import.meta.url));

export default defineConfig({
  root: localPath('./src'),
  publicDir: false,
  cacheDir: localPath('./node_modules/.vite'),
  server: {
    fs: {
      allow: [localPath('./src'), localPath('./shared'), localPath('./data/products.json'), localPath('./node_modules')],
    },
  },
  build: {
    outDir: localPath('./dist/web'),
    emptyOutDir: true,
  },
});
