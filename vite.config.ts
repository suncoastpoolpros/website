import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

// Writes dist/.vite/chunk-map.json: the chunk each source module ended up in,
// and the chunks each chunk statically imports. The prerender reads it to name
// a route's own chunks in that page's head (loadRouteChunks in
// scripts/prerender.mjs), then deletes it. Vite's own manifest can't do this:
// once small chunks are merged (experimentalMinChunkSize), a page module that
// was folded into a shared chunk no longer has an entry there.
const SITE_LIB = /\/src\/lib\/(usePageMeta|serverMeta|breadcrumbSchema|businessSchema|reviews|serviceTiles|cities|contact|services)\.ts$/;

const chunkMap = (): Plugin => ({
  name: 'suncoast-chunk-map',
  apply: 'build',
  generateBundle(_options, bundle) {
    const modules: Record<string, string> = {};
    const chunks: Record<string, string[]> = {};
    for (const out of Object.values(bundle)) {
      if (out.type !== 'chunk') continue;
      chunks[out.fileName] = out.imports;
      for (const id of out.moduleIds) {
        if (id.startsWith(path.join(__dirname, 'src'))) modules[path.relative(__dirname, id)] = out.fileName;
      }
    }
    this.emitFile({ type: 'asset', fileName: '.vite/chunk-map.json', source: JSON.stringify({ modules, chunks }) });
  },
});

// The day of the build (UTC), for the sample service report's date: the
// prerendered HTML and the browser's first render both start from it, so they
// match, and the page then moves it to the visitor's own most recent Thursday
// (src/lib/reportDate.ts). Both builds (client and SSR) run in one `npm run
// build`, so they agree.
const BUILD_DATE = new Date().toISOString().slice(0, 10);

export default defineConfig({
  plugins: [react(), tailwindcss(), chunkMap()],
  define: {
    __BUILD_DATE__: JSON.stringify(BUILD_DATE),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  // Build-time hardening for production bundles only (Vite's `serve` ignores
  // these so dev still has full console output):
  //   - drop `console.*` and `debugger` calls so failed-submit reasons and
  //     dev-time noise don't leak to visitors' browser consoles
  //   - strip legal/license comments to shave a few bytes off the bundle
  esbuild: {
    drop: ['console', 'debugger'],
    legalComments: 'none',
  },
  build: {
    rollupOptions: {
      output: {
        // Group big shared deps into stable chunks so the browser fetches a
        // few well-sized files instead of dozens of micro-chunks. Each tiny
        // chunk costs a mobile round-trip; consolidating them lowers TTI.
        // (manualChunks is ignored for SSR builds — only applies to the client.)
        manualChunks: (id) => {
          // The small data and helper modules nearly every page imports (page
          // meta, schema builders, contact details, cities, reviews, service
          // tiles), as one file. Left to Rollup each became its own 0.2 to 2 KB
          // chunk, a request apiece on every page. Only pure modules belong
          // here; nothing admin- or quote-only. (Rollup's experimentalMinChunkSize
          // was tried instead: it folded these into chunks like adminApi and
          // NotFoundPage, so the homepage downloaded admin and 404 code.)
          if (SITE_LIB.test(id)) return 'site';
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('react-router')) return 'router';
          if (id.includes('/react-dom/') || id.includes('/react/')) return 'react';
          // No 'motion' group: forcing all of Motion into one chunk put every
          // API any page uses (and the animation features) in front of every
          // page. Left to Rollup, the core LazyMotion/MotionConfig/m code rides
          // with the main script, the features load on demand (main.tsx) and
          // page-only APIs go with their pages.
          if (id.includes('/lucide-react/')) return 'icons';
          return undefined;
        },
      },
    },
  },
  // SSR build (npm run build:ssr) bundles src/entry-server.tsx for Node so
  // scripts/prerender.mjs can import it. noExternal: true forces all deps —
  // including Tailwind-derived imports and motion — to be inlined into the
  // server bundle, which avoids ESM resolution issues when the script imports
  // dist-ssr/entry-server.js at build time.
  ssr: {
    noExternal: true,
  },
});
