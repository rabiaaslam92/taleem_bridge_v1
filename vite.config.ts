import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Runs the Vercel functions in /api during `npm run dev` (no Vercel CLI needed). */
function apiDev(): Plugin {
  return {
    name: 'taleembridge-api-dev',
    apply: 'serve',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();
        const url = new URL(req.url, 'http://localhost');
        const file = resolve('api', `${url.pathname.slice(5)}.ts`);
        if (!existsSync(file)) {
          res.statusCode = 404;
          return res.end('{"error":"not found"}');
        }
        let raw = '';
        for await (const chunk of req) raw += chunk;
        const r = req as any;
        r.query = Object.fromEntries(url.searchParams);
        r.body = raw ? (() => { try { return JSON.parse(raw); } catch { return raw; } })() : undefined;
        const w = res as any;
        w.status = (c: number) => { res.statusCode = c; return w; };
        w.json = (o: unknown) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return w; };
        w.send = (b: unknown) => { res.end(b as any); return w; };
        try {
          const mod = await server.ssrLoadModule(file);
          await mod.default(r, w);
        } catch (e) {
          console.error(e);
          res.statusCode = 500;
          res.end('{"error":"dev_api_error"}');
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // expose server-only env vars (.env / .env.local) to the dev API functions
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));
  return {
    plugins: [
      react(),
      tailwindcss(),
      apiDev(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icons/*.svg', 'icons/*.png'],
        manifest: {
          name: 'تعلیم برِج — خواتین کے تعلیمی راستے',
          short_name: 'تعلیم برِج',
          description: 'بالغ خواتین کے لیے تعلیم کا آسان راستہ، قریبی مراکز اور ایک سال کا پلان',
          lang: 'ur',
          dir: 'rtl',
          theme_color: '#0e3f4c',
          background_color: '#f6f8f4',
          display: 'standalone',
          start_url: '/',
          icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.pathname.startsWith('/audio/'),
              handler: 'CacheFirst',
              options: { cacheName: 'audio', expiration: { maxEntries: 80 } },
            },
            {
              urlPattern: ({ url }) => url.pathname === '/api/voice' && url.searchParams.get('task') === 'tts',
              handler: 'CacheFirst',
              options: { cacheName: 'tts', expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 } },
            },
          ],
        },
      }),
    ],
    build: { target: 'es2020', chunkSizeWarningLimit: 900 },
  };
});
