// Motion's animation features (animate, exit, gestures, in-view), loaded on
// demand by <LazyMotion> in main.tsx rather than with the main script. Most
// pages paint nothing with Motion before hydration, so they shouldn't pay for
// it up front. Pages whose prerendered HTML has Motion-hidden elements get this
// chunk preloaded in their head (scripts/prerender.mjs), so their animations
// still start the moment the page hydrates.
import { domAnimation } from 'motion/react';

export default domAnimation;
