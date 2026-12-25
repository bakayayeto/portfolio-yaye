/**
 * ============================================================================
 * COMPUTER SCIENCE PORTFOLIO PROJECTS CATALOG
 * ============================================================================
 * All views (3D Curved Spiral Gallery, Editorial List View, and Case Study
 * Drawer) are powered directly from this file.
 *
 * HOW TO SWAP IN YOUR OWN MEDIA:
 * 1. Replace `coverImage` with your own screenshot URL or local asset path
 *    (e.g. `/media/ya-yey-preview.webp`).
 * 2. Optional `.mp4` video loops: add a `videoLoop` URL (e.g. `/media/demo.mp4`)
 *    on any project — the Case Study Drawer automatically renders an auto-playing
 *    muted `<video loop playsInline>` hero when `videoLoop` is provided.
 * 3. Update `liveUrl` and `githubUrl` to point directly to your live deployments
 *    and repositories under `https://github.com/bakayayeto`.
 * ============================================================================
 */

export interface ProjectItem {
  id: string;
  index: string;
  title: string;
  category: string;
  role: string;
  client: string;
  year: string;
  tech_stack: string[];
  summary: string;
  description: string[];
  coverImage: string;
  /** Optional muted autoplay .mp4/.webm loop for the case study hero */
  videoLoop?: string;
  liveUrl: string;
  githubUrl: string;
  /** Optional direct download / releases URL for desktop installers or mobile APKs */
  downloadUrl?: string;
  /** Optional custom CTA label for downloadUrl */
  downloadLabel?: string;
  /** When true, clicking the focused 3D card opens liveUrl directly in a new tab */
  openLiveOnCardClick?: boolean;
  /** Subtle fallback palette for instant WebGL canvas placeholder while coverImage streams */
  fallbackPalette: [string, string, string];
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'ya-yey-lyrics-overlay',
    index: '01',
    title: 'ya yey • desktop lyrics & focus overlay',
    category: 'desktop app',
    role: 'creator • systems & ui engineer',
    client: 'open-source release',
    year: '2026',
    tech_stack: [
      'Tauri v2',
      'Rust',
      'React & TypeScript',
      'Windows SMTC',
      'SQLite',
      'Spotify PKCE',
    ],
    summary:
      'Ultra-lightweight (~30–50MB RAM) transparent, click-through Windows Spotify lyrics overlay with an interactive 3D living-room web showcase and signed auto-updates.',
    description: [
      'Engineered with Tauri v2, Rust, and Windows SMTC media-session hooks (with optional Spotify OAuth 2.0 PKCE + Windows Credential Manager fallback) to render real-time synced LRCLIB lyrics over any full-screen app using Ctrl+Shift+L click-through locking and bundled SQLite offline caching.',
      'Includes offline Hangul/Kana/Cyrillic romanization, dual-monitor DPI-safe position memory, curated eye-friendly light themes, Ed25519 signed auto-updates, and an interactive 3D cozy living-room companion site deployed on Vercel with live GitHub Releases downloads.'
    ],
    coverImage: '/media/ya-yey-frontpage.png',
    liveUrl: 'https://ya-yey.vercel.app',
    githubUrl: 'https://github.com/bakayayeto/ya-yey',
    openLiveOnCardClick: true,
    fallbackPalette: ['#1c1814', '#2e261f', '#21ffc0'],
  },
  {
    id: 'snaplytics-studio-suite',
    index: '02',
    title: 'snaplytics • studio analytics & kiosk suite',
    category: 'full-stack & ml analytics',
    role: 'full-stack & analytics engineer',
    client: 'heigen studio • cs thesis',
    year: '2026',
    tech_stack: [
      'Django REST',
      'Python',
      'XGBoost & SVD++',
      'Electron',
      'Expo / React Native',
      'PostgreSQL',
    ],
    summary:
      'Multi-app studio booking, customer renewal analytics, and ML package recommendation monorepo uniting a Django REST API, Electron staff admin app, and Expo self-service kiosk.',
    description: [
      'Built for Heigen Studio as an end-to-end production monorepo: a Django 5 + Django REST Framework API backed by PostgreSQL, an Electron desktop staff suite (Chart.js KPI dashboards, customer/coupon/loyalty workflows, PDF exports, and audit logs), and an Expo React Native customer booking kiosk.',
      'Integrates scikit-learn, XGBoost, and a scikit-surprise SVD++ collaborative package recommender for personalized returning-customer suggestions and renewal prediction, complete with one-click Windows service orchestration and Cloudflare/ngrok tunnel sharing.'
    ],
    coverImage: '/media/snaplytics-frontpage.png',
    liveUrl: 'https://thesis.pinoyflex.tv',
    githubUrl: 'https://github.com/bakayayeto/Snaplytics',
    openLiveOnCardClick: true,
    fallbackPalette: ['#121216', '#1c2b36', '#21ffc0'],
  },
  {
    id: 'git-ui-time-machine',
    index: '03',
    title: 'git ui • interactive git branch time-machine',
    category: 'desktop app & dev tooling',
    role: 'creator • rust & ui engineer',
    client: 'open-source release',
    year: '2026',
    tech_stack: [
      'Tauri v2',
      'Rust & git2',
      'React & TypeScript',
      'Canvas 2D DAG',
      'Framer Motion',
      'Ed25519 Auto-Update',
    ],
    summary:
      'Interactive Git branch time-machine and tactile QoL desktop GUI built with Tauri v2 + Rust libgit2, featuring Ed25519 signed auto-updating Windows installers and a live browser sandbox.',
    description: [
      'Engineered with Tauri v2, Rust, and git2 (libgit2) executing DAG revwalks, unified diffs, staging, discard-to-HEAD, branching, stashes, and remote pull/push off the main thread for 60fps responsiveness — paired with an isomorphic-git + LightningFS live browser sandbox so anyone can test commits, staging, and time-scrubbing directly in the browser.',
      'Features a high-DPI pannable/zoomable Commit DAG canvas with deterministic branch lanes, a Time-Machine scrubber with live cumulative file-hotspot heatmaps, mechanical Framer Motion rolling odometers, a fanning Branch & Stash Wallet, procedural Web Audio feedback, and Ed25519 signed Windows (.exe / .msi) auto-updating installers.'
    ],
    coverImage: '/media/git-ui-frontpage.png',
    liveUrl: '/git-ui/',
    githubUrl: 'https://github.com/bakayayeto/GIT-GUI',
    downloadUrl: 'https://github.com/bakayayeto/GIT-GUI/releases/latest',
    openLiveOnCardClick: true,
    fallbackPalette: ['#0a0a0a', '#171717', '#21ffc0'],
  },
  {
    id: 'cartledger-expense-tracker',
    index: '04',
    title: 'cartledger • tiktok shop, shopee & spend ledger',
    category: 'mobile app & on-device ml',
    role: 'creator • mobile & algorithms engineer',
    client: 'open-source release',
    year: '2026',
    tech_stack: [
      'Expo / React Native',
      'TypeScript',
      'SQLite & IndexedDB',
      'Naive Bayes + TF-IDF',
      'EWMA Forecaster',
      'Android APK Auto-Update',
    ],
    summary:
      'Local-first TikTok Shop, Shopee, and personal expense tracker for Android & Web featuring an on-device Naive Bayes auto-categorizer, EWMA burn-rate forecasting, Android Share Sheet ingestion, and zero-server GitHub Releases APK auto-updates.',
    description: [
      'Built with Expo (React Native + TypeScript) using a platform-split local-first storage architecture — WAL-mode expo-sqlite on Android and IndexedDB with localStorage fallback on Web — so every peso tracked stays completely private on-device with zero login walls or cloud subscriptions.',
      'Powered by three on-device TypeScript algorithms: a multi-stage Shopee/TikTok Shop share-link & OpenGraph parser with CORS-safe slug fallback, a Naive Bayes + TF-IDF categorizer with Filipino/SEA e-commerce priors and online incremental learning on user recategorization, and an EWMA burn-rate budget forecaster rendered via an animated SVG budget ring and spend sparklines — plus Android Share Sheet bridging and in-app GitHub Releases APK self-updates.'
    ],
    coverImage: '/media/cartledger-frontpage.png',
    liveUrl: '/cartledger/',
    githubUrl: 'https://github.com/bakayayeto/cartledger',
    downloadUrl: 'https://github.com/bakayayeto/cartledger/releases/latest',
    downloadLabel: 'download android apk (.apk)',
    openLiveOnCardClick: true,
    fallbackPalette: ['#0a0a0a', '#141414', '#21ffc0'],
  },
  {
    id: 'omnimedia-local-suite',
    index: '05',
    title: 'omnimedia • local media, converter & archive suite',
    category: 'desktop app & local wasm',
    role: 'creator • rust & frontend engineer',
    client: 'open-source release',
    year: '2026',
    tech_stack: [
      'Tauri v2',
      'Rust',
      'FFmpeg & yt-dlp',
      'React & TypeScript',
      'fflate & Canvas',
      'Zip Slip Guard',
    ],
    summary:
      'Dual-target local-first media converter, Zip Slip-safe archive extractor, and asset backup suite pairing Tauri v2 + Rust sidecars on desktop with zero-server fflate & Canvas processing in the browser.',
    description: [
      'Engineered with a unified single-screen obsidian workspace that automatically routes dropped media, images, archives, and public URLs to the right local engine—wrapping native FFmpeg and yt-dlp sidecar binaries plus Rust zip/tar/flate2 extractors (with canonical Zip Slip directory-traversal protection) for hardware-speed, zero-upload batch processing.',
      'Automatically falls back to genuine in-browser HTML5 Canvas image conversion (PNG, JPG, WEBP, AVIF) and fflate ZIP/TAR/GZ extraction when opened on the web, complete with live CLI previews, programmatic SEO preset routes, offline Pro license gating, and automated GitHub Actions Windows (.exe / .msi) release builds.'
    ],
    coverImage: '/media/omnimedia-frontpage.png',
    liveUrl: '/omnimedia/',
    githubUrl: 'https://github.com/bakayayeto/OmniMedia',
    downloadUrl: 'https://github.com/bakayayeto/OmniMedia/releases/latest',
    downloadLabel: 'download windows installer (.exe / .msi)',
    openLiveOnCardClick: true,
    fallbackPalette: ['#0a0a0a', '#121212', '#21ffc0'],
  },
  {
    id: 'poyo-p2p-beam',
    index: '06',
    title: 'poyo • minimalist p2p file beam & synced notes',
    category: 'p2p web app & pwa',
    role: 'creator • webrtc & ui engineer',
    client: 'open-source release',
    year: '2026',
    tech_stack: [
      'WebRTC DataChannels',
      'Web Crypto AES-GCM',
      'React 19 & TypeScript',
      'Tailwind CSS v4',
      'WSS Signaling Relay',
      'PWA & QR Pairing',
    ],
    summary:
      'Zero-cloud, end-to-end encrypted peer-to-peer lossless file beam and live synced notes web app & installable Mobile/Desktop PWA with instant QR pairing and device-origin indicators.',
    description: [
      'Streams images, videos, and multi-GB files bit-for-bit at 100% original quality (zero compression) directly over ordered WebRTC DataChannels in 64 KB chunks with bufferedAmountLowThreshold backpressure, inline original-resolution media previews, and one-tap downloads.',
      'Pairs a Swiss Specimen Sheet interface with live synced notes tagged by subtle mobile/desktop device icons, ephemeral Web Crypto AES-GCM 256-bit encryption, one-tap SVG QR room pairing (?room=CODE), a zero-server MQTT-over-WSS signaling relay with BroadcastChannel fallback, and one-click Mobile & Desktop PWA installation.'
    ],
    coverImage: '/media/poyo-frontpage.png',
    liveUrl: '/poyo/',
    githubUrl: 'https://github.com/bakayayeto/portfolio-yaye',
    openLiveOnCardClick: true,
    fallbackPalette: ['#fcfcfb', '#141413', '#d9381e'],
  },
  {
    id: 'audio-reactive-3d-portfolio',
    index: '07',
    title: 'audio-reactive 3d portfolio',
    category: 'creative engineering',
    role: 'designer & webgl engineer',
    client: 'personal flagship',
    year: '2026',
    tech_stack: ['React Three Fiber', 'Three.js', 'GLSL', 'Web Audio API', 'GSAP'],
    summary:
      'Curved cylindrical 3D spiral showcase featuring infinite modular helix wrapping, inertial drag physics, and a zero-asset procedural Web Audio DSP synthesizer.',
    description: [
      'Designed around strict Swiss editorial minimalism, this portfolio bends subdivided card meshes directly onto a vertical cylindrical helix wall so every item hugs the orbital path as you scroll infinitely from project 01 through 08 and back.',
      'Every scroll detent, hover chime, and case-study swell is synthesized in real time through a DynamicsCompressor-mastered Web Audio graph with zero external audio files.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1618172193763-c511deb635ca?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://github.com/bakayayeto/portfolio',
    githubUrl: 'https://github.com/bakayayeto/portfolio',
    fallbackPalette: ['#141414', '#262626', '#21ffc0'],
  },
  {
    id: 'mini-c-compiler-vm',
    index: '08',
    title: 'mini-c compiler & bytecode vm',
    category: 'compilers & languages',
    role: 'compiler engineer',
    client: 'systems coursework',
    year: '2025',
    tech_stack: ['C++20', 'LLVM IR', 'Custom Bytecode VM', 'CMake', 'Catch2'],
    summary:
      'End-to-end compiler toolchain for a C-like language featuring a hand-written lexer, recursive-descent parser, SSA AST optimizer, and register/stack bytecode VM.',
    description: [
      'Implemented from first principles in modern C++20 without parser generators, the compiler lowers typed functions, pointers, structs, and control flow into a clean typed AST before running constant folding, dead-code elimination, and tail-call optimization passes.',
      'Supports two interchangeable backends: a custom compact bytecode virtual machine with step-through debugger and heap mark-and-sweep GC, alongside an optional LLVM IR emitter for native machine code generation.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://github.com/bakayayeto',
    githubUrl: 'https://github.com/bakayayeto',
    fallbackPalette: ['#141219', '#2b1e36', '#21ffc0'],
  },
];
