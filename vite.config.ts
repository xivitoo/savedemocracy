import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

const rawBase = process.env.VITE_BASE_PATH || '/';
const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

function buildManifest(basePath: string) {
  const isProdSubpath = basePath === '/savedemocracy/';
  const scope = isProdSubpath ? 'https://xiviot.com/savedemocracy/' : basePath;
  const startUrl = isProdSubpath ? 'https://xiviot.com/savedemocracy/' : basePath;

  return JSON.stringify(
    {
      id: startUrl,
      name: 'Save Democracy by XivIoT',
      short_name: 'SaveDemoc',
      description:
        'Juego de estrategia política en tiempo real e inteligencia geopolítica en dos actos: Conquista Nacional y Hegemonía Global.',
      lang: 'es-ES',
      dir: 'ltr',
      start_url: startUrl,
      scope,
      display: 'standalone',
      orientation: 'any',
      theme_color: '#0f0f0f',
      background_color: '#fafafa',
      categories: ['games', 'strategy', 'simulation'],
      icons: [
        {
          src: './pwa-192x192.png',
          sizes: '192x192',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: './pwa-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'any',
        },
        {
          src: './pwa-maskable-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable',
        },
      ],
    },
    null,
    2
  );
}

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const cartoApiKey = process.env.VITE_CARTODB_API_KEY ?? env.VITE_CARTODB_API_KEY ?? '';
  const cartoTileUrl = process.env.VITE_CARTODB_TILE_URL ?? env.VITE_CARTODB_TILE_URL ?? '';

  return {
    base: normalizedBase,
    define: {
      'import.meta.env.VITE_CARTODB_API_KEY': JSON.stringify(cartoApiKey),
      'import.meta.env.VITE_CARTODB_TILE_URL': JSON.stringify(cartoTileUrl),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'dynamic-pwa-manifest',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (req.url && req.url.endsWith('manifest.webmanifest')) {
              res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
              res.end(buildManifest(normalizedBase));
              return;
            }
            next();
          });
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          if (fs.existsSync(distDir)) {
            fs.writeFileSync(
              path.join(distDir, 'manifest.webmanifest'),
              buildManifest(normalizedBase),
              'utf-8'
            );
          }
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
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
