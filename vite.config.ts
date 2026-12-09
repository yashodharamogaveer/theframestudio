import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  const envLocalPath = path.resolve(__dirname, '.env.local');
  const localEnv = fs.existsSync(envLocalPath)
    ? dotenv.parse(fs.readFileSync(envLocalPath))
    : {};

  const stripQuotes = (v?: string) => (v ?? '').trim().replace(/^["']|["']$/g, '').trim();
  const resolvedUrl = stripQuotes(process.env.VITE_SUPABASE_URL || localEnv.VITE_SUPABASE_URL);
  const resolvedAnon = stripQuotes(process.env.VITE_SUPABASE_ANON_KEY || localEnv.VITE_SUPABASE_ANON_KEY);

  const defineOverrides: Record<string, string> = {};
  if (resolvedUrl) {
    defineOverrides['import.meta.env.VITE_SUPABASE_URL'] = JSON.stringify(resolvedUrl);
  }
  if (resolvedAnon) {
    defineOverrides['import.meta.env.VITE_SUPABASE_ANON_KEY'] = JSON.stringify(resolvedAnon);
  }

  return {
    define: defineOverrides,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: null,
        manifestFilename: 'admin-manifest.webmanifest',
        includeAssets: [
          'admin-icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          id: '/admin',
          name: 'FrameStudio Admin',
          short_name: 'FS Admin',
          description: 'Standalone mobile-first administration console for FrameStudio video production agency.',
          theme_color: '#162C22',
          background_color: '#162C22',
          display: 'standalone',
          orientation: 'any',
          start_url: '/admin',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          navigateFallback: null,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
              handler: 'NetworkOnly',
            },
            {
              urlPattern: ({ url }) =>
                url.pathname === '/admin' ||
                url.pathname.startsWith('/admin/') ||
                url.pathname === '/login' ||
                url.pathname === '/forgot-password' ||
                url.pathname === '/reset-password',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'admin-shell-cache',
                networkTimeoutSeconds: 4,
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      // Keep the Admin PWA manifest restricted to /admin.html rather than public index.html
      {
        name: 'scope-admin-pwa-manifest',
        enforce: 'post',
        transformIndexHtml: {
          order: 'post',
          handler(html, ctx) {
            const withoutManifest = html.replace(/<link[^>]*rel=["']manifest["'][^>]*>\s*/gi, '');
            if (ctx.path.endsWith('admin.html')) {
              return withoutManifest.replace(
                '</head>',
                '    <link rel="manifest" href="/admin-manifest.webmanifest" />\n  </head>'
              );
            }
            return withoutManifest;
          },
        },
      },
      // Rewrites /admin, /admin/*, /login, /forgot-password, /reset-password to /admin.html
      {
        name: 'admin-route-rewrite',
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (req.url && (req.method === 'GET' || req.method === 'HEAD')) {
              const pathname = req.url.split('?')[0];
              const isAdminRoute =
                pathname === '/admin' ||
                pathname.startsWith('/admin/') ||
                pathname === '/login' ||
                pathname === '/forgot-password' ||
                pathname === '/reset-password';
              if (isAdminRoute && !pathname.includes('.')) {
                const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
                req.url = `/admin.html${query}`;
              }
            }
            next();
          });
        },
        configurePreviewServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (req.url && (req.method === 'GET' || req.method === 'HEAD')) {
              const pathname = req.url.split('?')[0];
              const isAdminRoute =
                pathname === '/admin' ||
                pathname.startsWith('/admin/') ||
                pathname === '/login' ||
                pathname === '/forgot-password' ||
                pathname === '/reset-password';
              if (isAdminRoute && !pathname.includes('.')) {
                const query = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
                req.url = `/admin.html${query}`;
              }
            }
            next();
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      sourcemap: false,
      minify: true,
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          admin: path.resolve(__dirname, 'admin.html'),
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
