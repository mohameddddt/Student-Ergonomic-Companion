import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = resolve(here, '..');

// One HTML file per page, so every page keeps its URL (desk-check.html, ...)
// and in-page anchors work without a client-side router.
const PAGES = ['index', 'desk-check', 'posture', 'stretches', 'habits', 'help', 'accessibility', 'privacy'];

// In development, serve the sibling folders (the mobile app, the current
// website and the shared engines) so links like ../app/index.html work.
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
function siblings() {
  return {
    name: 'serve-siblings',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = decodeURIComponent((req.url || '').split('?')[0]);
        const m = path.match(/^\/(app|website|shared|docs)\/(.*)$/);
        if (!m) return next();
        let file = join(repo, m[1], m[2] || 'index.html');
        if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
        if (!file.startsWith(repo) || !existsSync(file)) return next();
        res.setHeader('Content-Type', TYPES[extname(file)] || 'application/octet-stream');
        createReadStream(file).pipe(res);
      });
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), siblings()],
  server: { fs: { allow: [repo] } },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: { input: Object.fromEntries(PAGES.map((p) => [p, resolve(here, p + '.html')])) }
  }
});
