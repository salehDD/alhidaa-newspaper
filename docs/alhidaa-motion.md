# Alhidaa Motion integration

Motion 15.1.0 is pinned and bundled locally. The production bundle is 16838 bytes uncompressed and approximately 6.7 KB gzip; no CDN requests or React runtime are required. MIT notices are stored next to the build source and published in v4/alhidaa-motion.LICENSE.txt.

Rebuild: cd vendor/alhidaa-motion && npm ci && npm run build.

- Carousel: Motion's analytical spring replaces the final settling math, with the same 529 stiffness, 46 damping, mass 1 and initial velocity as the prior critically damped implementation. Existing coasting, gestures, card layouts, image loading, reduced-motion behavior and history are unchanged. The previous spring math remains a fallback if Motion cannot load.
- Glass: Motion springs power release rebound for controls, symbols, labels, carousel arrows and wordmark; existing organic glass lighting, physical shape and press handling remain.
- Forward transitions: Motion mini controls short opacity entry for separate tool pages and article regions; native back navigation and restored scroll positions do not replay entry effects. Settings opening animates opacity without layout movement. The prior CSS remains the fallback.
- Background ribbons, bulletin audio visualization and swipe physics remain on their dedicated existing implementations. No extra continuous background loops.

Verification: JavaScript syntax checks and deterministic numerical comparison (bidirectional critical spring). Live browser verification follows deployment. No on-device Safari performance benchmark yet.
