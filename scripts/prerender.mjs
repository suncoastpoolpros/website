// Post-build prerender script. Runs after `vite build` (client) and
// `vite build --ssr src/entry-server.tsx` (server). For each route in
// PRERENDER_ROUTES, calls render(url) to get the rendered HTML body + per-page
// meta (title, description, canonical, OG), then injects both into the static
// HTML template Vite produced and writes the result to dist/<route>/index.html.
//
// The end state: a real static site. Visiting /faq fetches a fully-rendered
// HTML file with content already in it. React still hydrates after the JS
// loads — so animations and interactivity work — but first paint is instant.

import { promises as fs } from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import vm from 'node:vm';

const ROOT = path.resolve(process.argv[1], '..', '..');
const CLIENT_DIST = path.join(ROOT, 'dist');
const SERVER_DIST = path.join(ROOT, 'dist-ssr');
const SERVER_ENTRY = path.join(SERVER_DIST, 'entry-server.js');
const TEMPLATE = path.join(CLIENT_DIST, 'index.html');

const escapeHtml = (s) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Replace or insert per-page meta tags into the HTML head. Idempotent: if a
 * tag already exists (e.g. <title> from index.html), it is replaced in-place.
 */
function injectHead(html, meta) {
  let out = html;
  const replacements = [];

  if (meta.title) {
    out = out.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtml(meta.title)}</title>`);
  }
  if (meta.description) {
    out = out.replace(
      /<meta name="description"[^>]*\/?>/,
      () => `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    );
  }
  if (meta.canonicalUrl) {
    out = out.replace(
      /<link rel="canonical"[^>]*\/?>/,
      () => `<link rel="canonical" href="${escapeHtml(meta.canonicalUrl)}" />`,
    );
  }

  // Robots noindex for opt-in pages (transactional/thank-you). Injected right
  // after the canonical so it's in the static HTML Google reads. Indexable
  // pages get no robots tag (default = index,follow).
  if (meta.noindex) {
    out = out.replace(
      '</head>',
      () => `  <meta name="robots" content="noindex,follow" />\n  </head>`,
    );
  }

  // Per-page LCP hero preload. The template ships the homepage (St. Pete) hero
  // preloads; if this page declares its own hero, swap those out so the page
  // preloads only its real LCP image (e.g. Belleair/Treasure heroes) instead of
  // wasting the critical path on an image it doesn't paint.
  if (meta.heroPreload) {
    // Drop every hero <link rel="preload" as="image"> the template hardcoded.
    out = out.replace(/\s*<link rel="preload" as="image"[^>]*\/?>/g, '');
    const h = meta.heroPreload;
    // These media queries MUST mirror how the CSS actually picks the file, or
    // the browser preloads one hero and then paints a different one —
    // downloading both. The `.hero-bg-*` rules use `image-set(… 1x, …-1920 2x)`,
    // which selects purely on DEVICE PIXEL RATIO; the preloads used to select on
    // WIDTH, so the two disagreed in both directions:
    //   • tablet/laptop ≥768px at DPR2 preloaded the 1x but painted the 2x
    //     (measured 588KB of hero on an 820px retina tablet — two full images,
    //     LCP 4.8s on Slow 4G)
    //   • ≥1536px at DPR1 preloaded the 2x but painted the 1x
    // So gate the ≥768px preloads on resolution, exactly like image-set. Mobile
    // stays width-only because `.hero-bg-mobile` ships a single DPR-agnostic
    // entry. A browser without `resolution` media support simply doesn't preload
    // and falls back to loading via CSS — slower, never wrong.
    // fetchpriority="high" is the actual LCP lever here. Halving the tablet hero
    // (330KB -> 154KB) moved tablet LCP only 2664ms -> 2516ms, because the hero
    // was not bandwidth-starved for its own size — it was queued behind the JS
    // chunks. Raising its priority lets it start ahead of them. Only one of these
    // media queries can match, so exactly one image is ever high-priority.
    //
    // A page may declare a TABLET variant. image-set() picks on DPR alone, so a
    // 2x tablet otherwise receives the full desktop/wide file (measured: 330KB
    // on an 820px tablet, LCP 2664ms vs 544ms on mobile). When `tablet` is set,
    // the 768–1023 band takes it at any DPR and the DPR split starts at 1024 —
    // which must mirror the media query on the matching `.hero-bg-*` rule.
    const wide = h.wide || h.desktop;
    const dprFloor = h.tablet ? 1024 : 768;
    const imgPreloads = [
      `<link rel="preload" as="image" fetchpriority="high" href="${escapeHtml(h.mobile)}" type="image/webp" media="(max-width: 767px)" />`,
    ];
    if (h.tablet) {
      imgPreloads.push(
        `<link rel="preload" as="image" fetchpriority="high" href="${escapeHtml(h.tablet)}" type="image/webp" media="(min-width: 768px) and (max-width: 1023px)" />`,
      );
    }
    imgPreloads.push(
      `<link rel="preload" as="image" fetchpriority="high" href="${escapeHtml(h.desktop)}" type="image/webp" media="(min-width: ${dprFloor}px) and (max-resolution: 1.99dppx)" />`,
      `<link rel="preload" as="image" fetchpriority="high" href="${escapeHtml(wide)}" type="image/webp" media="(min-width: ${dprFloor}px) and (min-resolution: 2dppx)" />`,
    );
    out = out.replace('</head>', () => `  ${imgPreloads.join('\n    ')}\n  </head>`);
  }

  // Responsive preloads for an <img>/<picture> hero (usePageMeta imagePreload).
  // Each mirrors one <source>: same srcset, sizes, media and type, so the
  // browser preloads exactly the file it then paints. hoistEarly() moves them
  // to the top of the head.
  if (meta.imagePreload && meta.imagePreload.length) {
    const tags = meta.imagePreload.map(({ srcSet, sizes, media, type }) => {
      const attrs = [
        `imagesrcset="${escapeHtml(srcSet)}"`,
        `imagesizes="${escapeHtml(sizes)}"`,
        media ? `media="${escapeHtml(media)}"` : '',
        type ? `type="${escapeHtml(type)}"` : '',
      ].filter(Boolean);
      return `<link rel="preload" as="image" fetchpriority="high" ${attrs.join(' ')} />`;
    });
    out = out.replace('</head>', () => `  ${tags.join('\n    ')}\n  </head>`);
  }

  // Per-page font preload. The template ships a default set; if this page
  // declares its own above-the-fold fonts, swap them so the route preloads only
  // the weights it actually paints (and not ones it doesn't, e.g. Caveat off the
  // homepage or Montserrat-900 on content pages).
  if (meta.fontPreload && meta.fontPreload.length) {
    out = out.replace(/\s*<link rel="preload" as="font"[^>]*\/?>/g, '');
    // De-dupe by href. Each family is now a single variable file, so a page
    // still listing weights individually (FONTS.inter400 + FONTS.inter600 …)
    // resolves to the same URL several times — emitting it twice would make the
    // browser warn and waste a head entry. An unconditional entry also wins
    // over a media-gated one for the same file.
    const seen = new Map();
    for (const f of meta.fontPreload) {
      const href = typeof f === 'string' ? f : f.href;
      const media = typeof f === 'string' ? '' : f.media;
      if (!seen.has(href) || !media) seen.set(href, media);
    }
    const fontPreloads = [...seen].map(([href, media]) => {
      const mediaAttr = media ? ` media="${escapeHtml(media)}"` : '';
      return `<link rel="preload" as="font" type="font/woff2" href="${escapeHtml(href)}" crossorigin${mediaAttr} />`;
    });
    out = out.replace('</head>', () => `  ${fontPreloads.join('\n    ')}\n  </head>`);
  }

  // OG + Twitter tags — these don't exist in index.html, so append them inside
  // <head> right before </head>.
  if (meta.title) replacements.push(`<meta property="og:title" content="${escapeHtml(meta.title)}" />`);
  if (meta.description) replacements.push(`<meta property="og:description" content="${escapeHtml(meta.description)}" />`);
  if (meta.canonicalUrl) replacements.push(`<meta property="og:url" content="${escapeHtml(meta.canonicalUrl)}" />`);
  replacements.push(`<meta property="og:type" content="website" />`);
  replacements.push(`<meta property="og:site_name" content="Suncoast Pool Pros" />`);
  // Branded 1200x630 share image → large-image link previews (iMessage, FB,
  // LinkedIn, etc.). One sitewide image. Absolute URL + VERSIONED filename so
  // it bypasses the immutable /*.png edge cache when it changes (bump -vN). This
  // also fixes the orange iMessage tile: with no og:image, iOS fell back to the
  // app icon and tinted the card from its orange sun.
  const SITEWIDE_OG = 'https://suncoastpoolpros.com/og-image-v1.png';
  const SITEWIDE_ALT = 'Suncoast Pool Pros — Flat-Rate Weekly Pool Service';
  // A route may name its own card via usePageMeta({ ogImage }). Used by the
  // approve page, whose link is texted to one person rather than shared
  // publicly, so the generic marketing banner is the wrong picture there.
  // Same versioned-filename rule applies to any override.
  //
  // An override MUST be an absolute https URL. Preview clients (iMessage,
  // Facebook, Slack) do not reliably resolve a relative og:image, and several
  // simply render no card at all — which is worse than the generic one. Eight
  // pages carried relative values here from when this field was ignored; they
  // were removed rather than silently downgraded, and this guard stops the next
  // one being introduced quietly.
  const override =
    typeof meta.ogImage === 'string' && /^https:\/\//.test(meta.ogImage) ? meta.ogImage : '';
  if (meta.ogImage && !override) {
    // Identified by canonicalUrl, not `route` — injectHead(html, meta) has no
    // route in scope, and referencing one would turn this warning into a
    // ReferenceError exactly when it first fired.
    console.warn(
      `  ⚠ ogImage ignored for ${meta.canonicalUrl ?? 'a route'}: ` +
        `"${meta.ogImage}" is not an absolute https URL.`,
    );
  }
  const OG_IMAGE = override || SITEWIDE_OG;
  // ogImageAlt on its own rewords the alt of the sitewide image (the homepage
  // does this). With an ogImage, it only applies if that image was accepted.
  const OG_ALT = (meta.ogImage ? override && meta.ogImageAlt : meta.ogImageAlt) || SITEWIDE_ALT;
  replacements.push(`<meta property="og:image" content="${escapeHtml(OG_IMAGE)}" />`);
  replacements.push(`<meta property="og:image:width" content="1200" />`);
  replacements.push(`<meta property="og:image:height" content="630" />`);
  replacements.push(`<meta property="og:image:alt" content="${escapeHtml(OG_ALT)}" />`);
  replacements.push(`<meta property="og:locale" content="en_US" />`);
  replacements.push(`<meta name="twitter:card" content="summary_large_image" />`);
  replacements.push(`<meta name="twitter:image" content="${escapeHtml(OG_IMAGE)}" />`);
  replacements.push(`<meta name="twitter:image:alt" content="${escapeHtml(OG_ALT)}" />`);
  if (meta.title) replacements.push(`<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`);
  if (meta.description) replacements.push(`<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`);

  out = out.replace('</head>', () => `  ${replacements.join('\n    ')}\n  </head>`);

  // Per-page JSON-LD, emitted STATICALLY. Previously each page injected its
  // graph from a useEffect, which means the HTML a crawler reads on first fetch
  // carries none of it — Google does render JS, but static is strictly safer and
  // costs nothing here. `data-page-schema` marks it so the client hook adopts
  // this tag instead of appending a duplicate. Escape `</script` and U+2028/9 so
  // the payload can't break out of the script element.
  if (meta.jsonLd && meta.jsonLd.length) {
    const ld = JSON.stringify(meta.jsonLd)
      .replace(/<\/script/gi, '<\\/script')
      .replace(/\u2028/g, '\\u2028')
      .replace(/\u2029/g, '\\u2029');
    out = out.replace(
      '</head>',
      () => `  <script type="application/ld+json" data-page-schema>${ld}</script>\n  </head>`,
    );
  }

  return out;
}

/**
 * Hoist React 19's auto-emitted resource links out of the app HTML.
 *
 * React 19 preloads images it renders (`<img src>`) by emitting a
 * `<link rel="preload" as="image">`. With the streaming APIs those "hoistables"
 * go into <head>; `renderToString` has no head to hoist into, so it emits them
 * INLINE at the point they were generated — i.e. inside #root. On the client,
 * React puts the same link in <head>, so the server HTML had a node the client
 * tree doesn't → hydration mismatch (React #418) on EVERY route, which forces a
 * full client re-render of the tree (see CLAUDE.md #4 and "Don't deploy
 * without"). Measured: 28/28 routes carried a stray
 * `<link rel="preload" as="image" href="/icon-mark.svg">` as #root's first child
 * and every viewport threw #418 on load.
 *
 * So: pull those links out of the body and return them for the head. The
 * preload is still emitted (same benefit), just in the right place — and the
 * hydrated tree now matches byte-for-byte.
 *
 * ORDER MATTERS: injectHead() already ran, so its `heroPreload` strip-and-
 * replace is done and these links land after it — a hero page keeps both its
 * deliberate hero set and this (tiny, deduped) logo-mark preload.
 */
function hoistResourceLinks(body) {
  const links = [];
  const cleaned = body.replace(/<link\s[^>]*rel="(?:preload|stylesheet|preconnect)"[^>]*\/?>/g, (tag) => {
    links.push(tag);
    return '';
  });
  return { cleaned, links };
}

function injectBody(html, body) {
  const { cleaned, links } = hoistResourceLinks(body);
  let out = html.replace('<div id="root"></div>', () => `<div id="root">${cleaned}</div>`);
  if (links.length) {
    // De-dupe: the same asset can be rendered more than once (the logo mark is
    // in both the navbar and the footer).
    const unique = [...new Set(links)];
    out = out.replace('</head>', () => `  ${unique.join('\n    ')}\n  </head>`);
  }
  return out;
}

/**
 * Inline the build CSS into a <style> in <head> and DROP the render-blocking
 * <link>, so first paint never waits on a stylesheet request.
 *
 * Why inline-only (not inline + async link): this is a prerendered SPA. On a
 * cold visit, inlining removes a render-blocking round-trip — the CSS arrives
 * in the same HTML response, fastest possible first paint. On in-app nav React
 * Router swaps components and never re-fetches CSS, so a cached <link> would
 * buy nothing; keeping it would just double-download the CSS on first visit.
 * The trade — each direct/hard-refresh page load re-sends ~13KB brotli of
 * inlined CSS uncached — is worth it for a marketing site optimizing cold
 * mobile landings. A <noscript> <link> covers the JS-off case.
 */
function inlineCss(html, cssHref, cssText) {
  const linkRe = new RegExp(
    `<link rel="stylesheet"[^>]*href="${cssHref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`,
  );
  if (!linkRe.test(html)) return html;
  const replacement =
    `<style>${cssText}</style>\n    ` +
    `<noscript><link rel="stylesheet" crossorigin href="${cssHref}" /></noscript>`;
  return html.replace(linkRe, () => replacement);
}

/**
 * Write dist/sitemap.xml from the routes we actually prerendered.
 *
 * Generated, not hand-maintained: the old public/sitemap.xml had to be edited by
 * hand for every new page, so a page could silently never get submitted. Here
 * the URL list can't drift — it IS the prerender output — and `noindex` pages
 * (currently /signup) drop out automatically because we read the same per-page
 * meta the <meta name="robots"> tag comes from.
 *
 * `lastmod` comes from scripts/sitemap-dates.json, which is committed. Dates are
 * deliberately NOT auto-set to the build date: that would tell Google every page
 * changed on every deploy, and an inaccurate lastmod is worse than none — Google
 * learns to ignore the field. A route missing from the JSON is genuinely new, so
 * it gets today. Bump a date by hand when a page's content meaningfully changes.
 */
async function writeSitemap(entries) {
  const datesFile = path.join(ROOT, 'scripts', 'sitemap-dates.json');
  let dates = {};
  try {
    dates = JSON.parse(await fs.readFile(datesFile, 'utf8'));
  } catch {
    console.warn('⚠ scripts/sitemap-dates.json missing — every URL will get today.');
  }

  const today = new Date().toISOString().slice(0, 10);
  const added = [];
  const body = entries
    .map(({ loc }) => {
      let lastmod = dates[loc];
      if (!lastmod) {
        lastmod = today;
        added.push(loc);
      }
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`;
    })
    .join('\n');

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    `${body}\n` +
    '</urlset>\n';
  await fs.writeFile(path.join(CLIENT_DIST, 'sitemap.xml'), xml);

  if (added.length) {
    // Persist so the new page keeps its first-seen date instead of resetting on
    // the next build. Only matters locally — a CI checkout is thrown away — so
    // commit scripts/sitemap-dates.json along with the new page.
    for (const loc of added) dates[loc] = today;
    const sorted = Object.fromEntries(entries.map(({ loc }) => [loc, dates[loc]]));
    await fs.writeFile(datesFile, JSON.stringify(sorted, null, 2) + '\n');
    console.log(`  ↳ new in sitemap (dated ${today}): ${added.join(', ')}`);
    console.log('  ↳ commit scripts/sitemap-dates.json');
  }
  console.log(`Wrote dist/sitemap.xml (${entries.length} URLs).`);
}

/**
 * Does the inline quote-request script ask for the right quote?
 *
 * It is the app's own link parser, turned to text and run with no module
 * around it, so before it goes into the HTML it is run here, in a bare
 * sandbox, against each link shape a customer can arrive on. If anything about
 * the build ever breaks that text (a bundler renaming something it leans on),
 * this returns false and the script is left out: the page then makes the
 * request itself, exactly as it did before, only later.
 */
function quotePrefetchWorks(script) {
  const cases = [
    ['/quote-1001-k7m2p9x', '', '/api/quote/k7m2p9x'],
    ['/approve-1001-k7m2p9x', '', '/api/quote/k7m2p9x'],
    ['/quote-K7M2P9X', '', '/api/quote/k7m2p9x'],
    ['/approve/', '?t=kQ7-vZ2x9AbCdEf', '/api/quote/kQ7-vZ2x9AbCdEf'],
    ['/approve/', '', null],
    ['/quote-%', '', '/api/quote/%25'],
  ];
  try {
    for (const [pathname, search, expected] of cases) {
      const asked = [];
      const sandbox = {
        location: { pathname, search },
        URLSearchParams,
        encodeURIComponent,
        decodeURIComponent,
        fetch: (url) => {
          asked.push(url);
          return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({}) });
        },
      };
      sandbox.window = sandbox;
      vm.runInNewContext(script, sandbox, { timeout: 1000 });
      const got = asked[0] ?? null;
      if (got !== expected || asked.length > 1) return false;
      if (expected && sandbox.__scppQuote?.token !== decodeURIComponent(expected.slice('/api/quote/'.length))) return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * The quote page's own speed-ups, applied to its prerendered HTML only.
 *
 * 1. THE QUOTE IS REQUESTED FROM THE HEAD. A short inline script, first thing
 *    in <head>, reads the link and asks the server for the quote while the
 *    browser is still downloading scripts. (See src/lib/quotePrefetch.ts.)
 *
 * 2. THE PAGE'S OWN SCRIPT IS PRELOADED. Routes are lazy, so the browser only
 *    learned it needed the quote page's chunk after the main script had run:
 *    a second round trip before anything could draw. Naming the chunk and the
 *    files it imports here lets them download alongside the main script.
 *    This is the route's OWN chunk, which it always needs. It is not the
 *    "prefetch other pages" pattern CLAUDE.md warns against.
 *
 * 3. THE FONT AND THE LOGO ARE ASKED FOR EARLY, with the scripts.
 */
async function boostQuotePage(html, quotePrefetchScript) {
  let out = html;
  // Both go at the very top of <head>, straight after the charset tag (which
  // must stay within the first 1024 bytes): the stylesheet inlined further down
  // is large, and anything placed after it is only seen once it has arrived.
  const early = [];

  const script = quotePrefetchScript?.();
  if (script && quotePrefetchWorks(script)) {
    const safe = script.replace(/<\/script/gi, '<\\/script');
    early.push(`<script>${safe}</script>`);
  } else {
    console.warn('⚠ Quote prefetch script failed its check: left out (the page requests the quote itself).');
  }

  const assetsDir = path.join(CLIENT_DIST, 'assets');
  const files = await fs.readdir(assetsDir);
  const chunk = files.find((f) => /^ApprovePage-[\w-]+\.js$/.test(f));
  if (!chunk) console.warn('⚠ No ApprovePage chunk found: quote page chunk not preloaded.');
  const source = chunk ? await fs.readFile(path.join(assetsDir, chunk), 'utf8') : '';
  // Static imports only (`from"./x.js"` and bare `import"./x.js"`); a dynamic
  // `import("./x.js")` is the PDF engine, fetched on demand, and stays out.
  const deps = [...source.matchAll(/(?:from|import)\s*"\.\/([\w.-]+\.js)"/g)].map((m) => m[1]);
  if (chunk) {
    for (const f of new Set([chunk, ...deps])) {
      if (!out.includes(`/assets/${f}"`)) early.push(`<link rel="modulepreload" crossorigin href="/assets/${f}">`);
    }
  }

  // The font and the header's logo too: their preload tags sit below the
  // stylesheet, so they were asked for a beat after the scripts and the logo
  // drew a frame late. Moved up, they are requested with everything else.
  const preloads = [];
  out = out.replace(/\s*<link rel="preload" as="(?:font|image)"[^>]*\/?>/g, (tag) => {
    preloads.push(tag.trim());
    return '';
  });
  early.unshift(...preloads);

  if (early.length) {
    const charset = /<meta charset="[^"]*"\s*\/?>/i;
    if (!charset.test(out)) {
      console.warn('⚠ No charset tag found in the template: quote page speed-ups left out.');
      return html;
    }
    out = out.replace(charset, (tag) => `${tag}\n    ${early.join('\n    ')}`);
  }
  return out;
}

/**
 * Each route's own JavaScript, from the build's chunk map.
 *
 * Routes are lazy (CLAUDE.md, non-negotiable 2), so without help the browser
 * learns a page's chunk only after the main script has downloaded and run, and
 * the chunks THAT chunk imports one step later still: HTML, then index.js,
 * then the route and its ~15 small dependencies. main.tsx won't hydrate until
 * the route chunk is in, so that chain was the time to interactive. Naming the
 * route chunk and everything it statically imports in the page's own head lets
 * them all download alongside index.js. Only the route's OWN code: this is not
 * the "prefetch other pages" pattern CLAUDE.md warns against.
 *
 * dist/.vite/chunk-map.json (the chunkMap plugin in vite.config.ts) says which
 * chunk holds each source module and what each chunk imports. The route ->
 * page module table is read from src/App.tsx (ROUTE_COMPONENTS and its
 * lazyRoute imports), so a new page needs nothing here. A route it can't
 * resolve just goes without, with a warning.
 */
async function loadRouteChunks() {
  let map;
  try {
    map = JSON.parse(await fs.readFile(path.join(CLIENT_DIST, '.vite', 'chunk-map.json'), 'utf8'));
  } catch {
    console.warn('⚠ No dist/.vite/chunk-map.json (chunkMap in vite.config.ts): routes get no chunk preloads.');
    return { chunksFor: () => [], featureChunks: [] };
  }
  const app = await fs.readFile(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  const modules = new Map();
  for (const m of app.matchAll(/const (\w+) = lazyRoute\(\(\) => import\('@\/([\w/.-]+)'\)/g)) {
    modules.set(m[1], `src/${m[2]}.tsx`);
  }
  const table = app.slice(app.indexOf('export const ROUTE_COMPONENTS'));
  const routes = new Map();
  for (const m of table.slice(0, table.indexOf('};')).matchAll(/'([^']+)':\s*(\w+)/g)) {
    if (modules.has(m[2])) routes.set(m[1], modules.get(m[2]));
  }
  // A chunk and every chunk it statically imports, depth first.
  const walk = (file, seen = new Set()) => {
    if (!file || seen.has(file) || !map.chunks[file]) return [];
    seen.add(file);
    return [`assets/${path.basename(file)}`, ...map.chunks[file].flatMap((f) => walk(f, seen))];
  };
  const chunksFor = (route) => {
    const source = routes.get(route === '/' ? '/' : route.replace(/\/$/, ''));
    if (!source) return [];
    const chunk = map.modules[source];
    if (!chunk) {
      console.warn(`  ⚠ ${route}: ${source} is in no chunk of this build; no chunk preloads.`);
      return [];
    }
    return walk(chunk);
  };
  // Motion's animation features load on demand (main.tsx). A page whose
  // prerendered HTML has elements Motion hides until it animates them names
  // the features chunk too, so on desktop its entrance animations start as
  // soon as the page hydrates; pages without (the homepage) leave it out of
  // their first load entirely.
  const featureChunks = walk(map.modules['src/lib/motionFeatures.ts']);
  if (!featureChunks.length) console.warn('⚠ Motion features chunk not found in the chunk map.');
  return { chunksFor, featureChunks };
}

// An element Motion renders hidden, to animate in: its server render puts the
// `initial` values inline, and every one of the site's starts from opacity 0.
const MOTION_HIDDEN = /<body[\s\S]*style="[^"]*opacity:0[;"]/;

/**
 * Put the preloads first in the head, straight after the viewport tag.
 *
 * The inlined stylesheet is ~270 KB (~37 KB brotli) and sits above the font
 * preloads, React's logo-mark preloads and the hero's, so the browser only
 * found them once that much had arrived. Here they go first, with the route's
 * own chunk preloads: the hero image (the LCP element) first, then the fonts,
 * the other images, then the scripts. The same move boostQuotePage() makes for
 * the quote page, which keeps its own.
 *
 * AFTER the viewport tag, not the charset: a preload's `media` is evaluated
 * when the tag is seen, and before the viewport tag a phone still has the
 * default 980px layout width, so a phone took the desktop hero's
 * `(min-width: 768px)` preload too and downloaded both images.
 */
function hoistEarly(html, chunkFiles) {
  const hero = [];
  const fonts = [];
  const images = [];
  let out = html.replace(/\s*<link rel="preload" as="(font|image)"[^>]*\/?>/g, (tag, as) => {
    const t = tag.trim();
    if (as === 'font') fonts.push(t);
    else if (t.includes('fetchpriority="high"')) hero.push(t);
    else images.push(t);
    return '';
  });
  const scripts = [...new Set(chunkFiles)]
    .filter((f) => !out.includes(`/${f}"`))
    .map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`);
  const early = [...hero, ...fonts, ...images, ...scripts];
  if (!early.length) return out;
  const viewport = /<meta name="viewport"[^>]*>/i;
  if (!viewport.test(out)) {
    console.warn('⚠ No viewport tag in the template: preloads left where they were.');
    return html;
  }
  return out.replace(viewport, (tag) => `${tag}\n    ${early.join('\n    ')}`);
}

async function run() {
  const template = await fs.readFile(TEMPLATE, 'utf8');
  // Bun-style file URL import for the SSR bundle so Node ESM resolves correctly.
  const { render, PRERENDER_ROUTES, NOT_FOUND_ROUTE, QUOTE_ROUTE, quotePrefetchScript } = await import(
    pathToFileURL(SERVER_ENTRY).href
  );

  // Read the build CSS once so we can inline it into every page's <head>
  // (kills the render-blocking stylesheet request). The href in the template
  // is hashed by Vite; resolve it to a file under dist/.
  const cssHref = (template.match(/<link rel="stylesheet"[^>]*href="([^"]+)"/) || [])[1];
  let cssText = '';
  if (cssHref) {
    cssText = await fs.readFile(path.join(CLIENT_DIST, cssHref.replace(/^\//, '')), 'utf8');
  } else {
    console.warn('⚠ No stylesheet <link> found in template — skipping CSS inline.');
  }

  const { chunksFor, featureChunks } = await loadRouteChunks();

  let count = 0;
  const sitemapEntries = [];
  for (const route of PRERENDER_ROUTES) {
    let body, meta;
    try {
      const out = render(route);
      body = out.html;
      meta = out.meta;
    } catch (err) {
      console.error(`✗ ${route} — render failed:`, err.message);
      continue;
    }

    let html = template;
    html = injectHead(html, meta);
    html = injectBody(html, body);
    if (cssText) html = inlineCss(html, cssHref, cssText);
    if (route === QUOTE_ROUTE) html = await boostQuotePage(html, quotePrefetchScript);
    else html = hoistEarly(html, [...chunksFor(route), ...(MOTION_HIDDEN.test(html) ? featureChunks : [])]);

    const outDir = route === '/'
      ? CLIENT_DIST
      : path.join(CLIENT_DIST, route.replace(/^\//, ''));
    const outFile = path.join(outDir, 'index.html');
    await fs.mkdir(outDir, { recursive: true });
    await fs.writeFile(outFile, html);
    count++;
    // Indexable pages go in the sitemap, keyed by the page's own canonical URL
    // so the two can never disagree.
    if (!meta.noindex && meta.canonicalUrl) {
      sitemapEntries.push({ loc: meta.canonicalUrl });
    }
    console.log(`✓ ${route} → ${path.relative(ROOT, outFile)} (${html.length} bytes)`);
  }

  // The 404 page. Cloudflare Pages serves dist/404.html, with a real 404
  // status, for any path that has no prerendered file and no _redirects rule.
  // Rendering it from the app (rather than a hand-written public/404.html) gives
  // it the real site header and footer, and its asset URLs are this build's, so
  // they can't go stale. On the client it hydrates through the catch-all route,
  // whose chunk main.tsx preloads first (see preloadCatchAll in App.tsx).
  // A 404 has no canonical URL, so the template's homepage canonical and og:url
  // are dropped rather than left pointing home.
  {
    const { html: body, meta } = render(NOT_FOUND_ROUTE);
    let html = injectHead(template, { ...meta, canonicalUrl: undefined });
    html = html.replace(/\s*<link rel="canonical"[^>]*\/?>/, '');
    html = injectBody(html, body);
    if (cssText) html = inlineCss(html, cssHref, cssText);
    html = hoistEarly(html, []);
    const outFile = path.join(CLIENT_DIST, '404.html');
    await fs.writeFile(outFile, html);
    console.log(`✓ 404 → ${path.relative(ROOT, outFile)} (${html.length} bytes)`);
  }

  await writeSitemap(sitemapEntries);

  // Strip build-only assets that Vite copies straight out of public/. These are
  // never referenced by any CSS, HTML or preload — public/fonts/_orig holds the
  // UNSUBSET originals kept purely as the source for scripts/subset-fonts.mjs —
  // so shipping them just pushes dead weight to the edge on every deploy. The
  // chunk map (.vite/) was only for loadRouteChunks().
  for (const dead of ['fonts/_orig', '.vite']) {
    const target = path.join(CLIENT_DIST, dead);
    try {
      await fs.rm(target, { recursive: true, force: true });
      console.log(`Pruned dist/${dead} (build-only, never served)`);
    } catch {
      /* nothing to prune */
    }
  }
  console.log(`\nPrerendered ${count}/${PRERENDER_ROUTES.length} routes.`);
}

run().catch((err) => {
  console.error('Prerender failed:', err);
  process.exit(1);
});
