# ANSIZOPART — Creator Universe

A scroll-driven 3D "digital universe" site for the Ansizopart creator network — not a Linktree. A central glowing core orbits four world-nodes (Instagram, YouTube, Facebook, Music); scrolling moves the camera between them.

## Structure (in scroll order)

1. **Intro / Identity** — pinned cinematic opening: mark → wordmark → "One Creator. Many Worlds. One Place."
2. **Universe** — full orbit view with labelled nodes
3. **Instagram World** — all 5 accounts visible at once in a tilted 3D arc
4. **YouTube World** — both channels as floating screens at different depths
5. **Facebook World** — single premium portal card
6. **Featured Worlds** — Music / Memes / News / Learning
7. **Creator** — Ansizo character (reused from the Learn With Ansizo logo) with mouse parallax
8. **Contact** — Instagram + `mailto:` email, both with 3D hover tilt
9. **Return to Universe / Final Scene** — nodes converge back to the core

## Accounts included

- Instagram: ExploreTopMusics, FindUnexpectedSongs, TopMemeVerse, IndiaReport24HR, AnsizoPart (main)
- YouTube: Learn With Ansizo, ExploreTopMusics
- Facebook: AnsizoPart (official page)
- Contact: Instagram DM (@ansizopart) + ansizopart@gmail.com

## Design system

- **Colors:** near-black `#050505`, gold accent `#FFD12A`, off-white text `#F5F5F0`, muted grey secondary text, subtle gold/white borders
- **Type:** Space Grotesk (headings), Inter (body/meta)
- **3D engine:** Three.js, loaded as a classic global script (`three@0.128.0`) — not an ES module, so the site works when opened directly by double-clicking `index.html`, no local server required
- **Cursor:** gold dot → expands into a ring with an "OPEN"/"VIEW" label on hover; disabled on touch devices
- **Motion:** ambient idle animation (slow orbit rotation, particle drift, core pulse) always running; scroll eases the camera toward whichever world section is active, via `IntersectionObserver` rather than per-pixel scroll math, so fast scrolling never fights the user
- Respects `prefers-reduced-motion` (camera/particles/tilt disabled, content shown via simple fades) and adapts under 760px (flat stacked cards, no 3D transforms)

## Files

- `index.html` — full page structure and content
- `style.css` — complete design system and responsive layout
- `script.js` — Three.js universe scene, scroll/focus system, cursor, menu, reveals, parallax
- `logo-1-exploretopmusics-ig.png` through `logo-8-ansizopart-fb.png` — the 8 account logos (used across the universe core, Instagram/YouTube/Facebook worlds, and the Creator section)

All files sit flat in the same folder — no subfolders needed.

## Run locally

Just double-click `index.html`. It no longer requires a local server (the earlier version broke under `file://` because it used an ES module script, which browsers block outside of `http(s)`; this version uses a classic script instead).

A local server still works fine too, if you prefer:

```
npx serve .
```

## Deploy free on Vercel

1. Upload `index.html`, `style.css`, `script.js`, and all 8 `logo-*.png` files to the GitHub repo — same root folder, no subfolders.
2. Vercel is already linked to this repo — every commit to `main` triggers an automatic redeploy.
3. Check the Deployments tab until the build shows **Ready**, then view the live URL.

No backend, build step, or paid services are required.

## Notes / things worth knowing

- The "Ansizo character" in the Creator section is reused directly from the Learn With Ansizo logo — no separate character asset was supplied, so nothing new was invented there.
- The Three.js universe (core, orbit rings, particle field, node glow) is rendered on a canvas; all interactive cards (Instagram/YouTube/Facebook/Worlds/Contact) are ordinary HTML/CSS with 3D transforms layered on top, not objects textured into the WebGL scene — chosen for accessibility (real links, alt text, focus states) and performance over a fully WebGL-parented DOM.
- This hasn't been visually verified in a live browser from this environment — syntax and asset paths were checked programmatically, but pacing/timing constants (camera speed, intro length, node distances) are first-pass and may need tuning once you see it running.
