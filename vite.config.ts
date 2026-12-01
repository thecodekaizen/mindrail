/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { cpSync, createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { handleSync, memoryStore } from './api/sync.ts';

const contentDir = resolve(import.meta.dirname, 'content');

/**
 * Editions live in /content (the pipeline's output), not /public.
 * Dev: serve them at /content/*. Build: copy them into dist/content.
 * Also emits the service worker with the hashed asset list baked in.
 */
function mindrailStatic(): Plugin {
  let outDir = 'dist';
  return {
    name: 'mindrail-static',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      // Same handler as the Vercel function, with an in-memory store (data resets on restart).
      const syncStore = memoryStore();
      server.middlewares.use('/api/sync', async (req, res) => {
        const chunks: Buffer[] = [];
        for await (const c of req) chunks.push(c as Buffer);
        const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks);
        const out = await handleSync(new Request(`http://localhost${req.originalUrl ?? '/api/sync'}`, { method: req.method, headers: req.headers as Record<string, string>, body }), syncStore);
        res.statusCode = out.status;
        out.headers.forEach((v, k) => res.setHeader(k, v));
        res.end(await out.text());
      });
      server.middlewares.use('/content', (req, res, next) => {
        const file = join(contentDir, decodeURIComponent((req.url ?? '/').split('?')[0]!));
        if (!file.startsWith(contentDir) || !existsSync(file) || !statSync(file).isFile()) return next();
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        createReadStream(file).pipe(res);
      });
    },
    generateBundle(_options, bundle) {
      // Precache code, styles and Latin font subsets; other scripts' subsets cache on first use.
      const assets = Object.keys(bundle)
        .filter((name) => !/\.woff2?$/.test(name) || /-latin-(wght|standard|full)/.test(name))
        .map((name) => `/${name}`);
      const version = Date.now().toString(36);
      const template = readFileSync(resolve(import.meta.dirname, 'sw/sw.js'), 'utf8');
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template
          .replace('__BUILD_VERSION__', version)
          .replace('__PRECACHE_ASSETS__', JSON.stringify([...new Set(['/', '/index.html', '/manifest.webmanifest', '/icons/icon.svg', ...assets])])),
      });
    },
    writeBundle() {
      cpSync(contentDir, join(outDir, 'content'), { recursive: true });
    },
  };
}

export default defineConfig({
  plugins: [react(), mindrailStatic()],
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
  },
});
