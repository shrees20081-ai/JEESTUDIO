import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'node:url';
import {defineConfig} from 'vite';
import {
  resolveSiteOrigin,
  rewriteIndexHtmlForOrigin,
  rewriteRobotsForOrigin,
  rewriteSitemapForOrigin,
} from './server/buildSeoRewriter.ts';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds, and stamps absolute SEO URLs using VITE_SITE_URL / Netlify URL.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(ROOT_DIR, 'dist');
          const srcAssets = path.resolve(ROOT_DIR, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          const siteOrigin = resolveSiteOrigin(process.env);
          if (!siteOrigin) return;

          const sitemapPath = path.resolve(distDir, 'sitemap.xml');
          if (fs.existsSync(sitemapPath)) {
            const xml = fs.readFileSync(sitemapPath, 'utf8');
            fs.writeFileSync(sitemapPath, rewriteSitemapForOrigin(xml, siteOrigin), 'utf8');
          }

          const robotsPath = path.resolve(distDir, 'robots.txt');
          if (fs.existsSync(robotsPath)) {
            const robots = fs.readFileSync(robotsPath, 'utf8');
            fs.writeFileSync(robotsPath, rewriteRobotsForOrigin(robots, siteOrigin), 'utf8');
          }

          const indexPath = path.resolve(distDir, 'index.html');
          if (fs.existsSync(indexPath)) {
            const html = fs.readFileSync(indexPath, 'utf8');
            fs.writeFileSync(indexPath, rewriteIndexHtmlForOrigin(html, siteOrigin), 'utf8');
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(ROOT_DIR, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/@supabase/')) {
              return 'vendor-supabase';
            }
            if (id.includes('node_modules/lucide-react/')) {
              return 'vendor-icons';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // Allow AI Studio Cloud Run dev & shared preview hosts behind the reverse proxy
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
