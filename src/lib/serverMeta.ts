// Mutable singleton populated during server-side render. The prerender script
// reads it after renderToString to know what <title>, description, canonical,
// and OG tags to inject into the HTML head for the current route.
//
// On the client this module exists but is never read — usePageMeta updates the
// real DOM head via useEffect. The synchronous part runs during render too,
// which is the only path that runs on the server.

export type SsrMeta = {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  /** Absolute URL of a per-route share image, overriding the sitewide one the
   *  prerender injects. Path-only routes should still pass a full URL — link
   *  preview clients do not resolve relative paths. */
  ogImage?: string;
  /** Alt text for the above. Ignored unless ogImage is set. */
  ogImageAlt?: string;
  /** Per-page LCP hero image to preload, responsive by viewport. The prerender
   *  writes these as <link rel="preload" as="image"> into the page's head so
   *  each route preloads its OWN hero instead of the global default. */
  heroPreload?: {
    mobile: string;
    /** Optional 768–1023 variant. image-set() selects on DPR alone, so without
     *  this a 2x tablet is served the full desktop/wide file. */
    tablet?: string;
    desktop: string;
    wide?: string;
  };
  /** Responsive preloads for an <img>/<picture> LCP hero (heroPreload is for
   *  CSS backgrounds). Each becomes <link rel="preload" as="image"
   *  fetchpriority="high" imagesrcset imagesizes [media] [type]> at the top of
   *  the prerendered head. Its srcset, sizes, media and type must be exactly
   *  the <source> the browser picks, or it downloads two files: build both
   *  from the same constants. */
  imagePreload?: Array<{ srcSet: string; sizes: string; media?: string; type?: string }>;
  /** Per-page above-the-fold font files to preload. Each route preloads only the
   *  weights it paints above the fold. A string preloads unconditionally; an
   *  `{ href, media }` entry scopes it to a viewport (e.g. desktop-only fonts). */
  fontPreload?: Array<string | { href: string; media: string }>;
  /** Structured data for this route, emitted as a <script type="application/ld+json">
   *  in the PRERENDERED head. Prefer this over a client-side useEffect: an
   *  effect-injected graph only exists after hydration, so the static HTML a
   *  crawler reads first carries none of it. */
  jsonLd?: unknown[];
  /** When true, the page emits <meta name="robots" content="noindex,follow">
   *  so it's kept out of search results (e.g. transactional/thank-you pages)
   *  while still crawlable and prerendered. */
  noindex?: boolean;
};

let current: SsrMeta = {};

export const setSsrMeta = (m: SsrMeta) => {
  // Last writer wins. In practice usePageMeta is called once per page, so this
  // is fine. If multiple pages ever render to one HTML doc, this needs scoping.
  current = { ...current, ...m };
};

export const readSsrMeta = (): SsrMeta => current;

export const resetSsrMeta = () => {
  current = {};
};
