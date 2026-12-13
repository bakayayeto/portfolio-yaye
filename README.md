# portfolio • 2026

An audio-reactive 3D spiral portfolio website built with **Vite**, **React**, **TypeScript**, **Three.js / React Three Fiber**, **GSAP**, **Tailwind CSS**, and a zero-asset procedural **Web Audio API** synthesizer.

## Features

- **Procedural Web Audio Engine (`src/audio/spiralSoundEngine.ts`):** Real-time Web Audio synthesis with zero `.mp3`/`.wav` downloads — mechanical scroll detent ticks (`180Hz -> 60Hz` over `18ms` with `45ms` cooldown), hover micro-clicks (`12ms` filtered noise + `1200Hz` sine), and warm low-pass harmonic case-study swells (`110Hz` + `165Hz`).
- **Inverted Curtain Entry Gate (`src/components/EntryGate.tsx`):** Full-viewport `#fafafa` loading gate (`00` → `100`) with **enter with sound** and **enter without sound** choices.
- **Interactive 3D Spiral Gallery (`src/components/SpiralGallery.tsx`):** Cylindrical helix layout with smooth `lerp` wheel/drag/keyboard physics, velocity tilt, depth-based obsidian fade, `#21ffc0` hover framing, and bottom-left editorial HUD.
- **Minimal Editorial List View (`src/components/ListView.tsx`):** Full-width hairline index rows with a GSAP-smoothed `320×200` cursor-following floating preview card.
- **Case Study Drawer & About/Contact Overlays (`src/components/ProjectDetailDrawer.tsx`, `src/components/AboutContactModal.tsx`):** Full-screen slide-over project drawer (supports optional `.mp4` video loops and `"next project →"` navigation) and an editorial About/Contact modal with one-click email copy + `"copied"` toast feedback.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Customizing Projects

All views are powered from `src/data/projects.ts`. Edit `PROJECTS` to swap in your own titles, descriptions, high-res cover images, and optional `videoLoop` `.mp4` assets.

## Publish to GitHub

After creating an empty repository `bakayayeto/portfolio` on GitHub, push the committed `main` branch with:

```bash
git remote add origin https://github.com/bakayayeto/portfolio.git
git push -u origin main
```
