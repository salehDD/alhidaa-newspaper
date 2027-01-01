# Alhidaa UI — shadcn/ui integration

Upstream: https://github.com/shadcn-ui/ui
Pinned upstream revision: 8e277dbcc3cb2753c3f0354455338f68443e63f8
License: MIT (see vendor/shadcn-registry/LICENSE.md).

All 62 files in the pinned New York v4 UI registry are copied verbatim to vendor/shadcn-registry/ui for development and review. The complete upstream monorepo is not embedded: cross-repository gitlinks were refused by the repository API. Developers can fetch the exact full project with `sh vendor/fetch-shadcn-source.sh`. Neither the upstream site nor React dependencies are deployed to readers. The vendor directory is outside the Cloudflare Pages output directory v4/.

## Existing app
Alhidaa V4 uses static HTML/CSS/JavaScript and a live editorial API. Native adapter v4/alhidaa-components.js and CSS v4/alhidaa-components.css implement selected component patterns without adding dependencies.

- Accordion, Switch, Slider, NativeSelect, Button: existing settings controls with native semantics/focus states; existing persistence retained.
- Command, InputGroup, ToggleGroup, Item, Empty: standalone news/report search with title/category/description matching, keyboard navigation, empty state, current static and live catalog. Ctrl/Cmd+K opens search.
- Shared styles: existing Alhidaa glass, light/dark tokens, reduced motion, responsive layout and RTL/LTR.

All other upstream components are available as development references, not yet ported or rendered in live V4. Further ports can be introduced individually without replacing the publishing API or navigation system.
