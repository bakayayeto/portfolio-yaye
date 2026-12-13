/**
 * ============================================================================
 * PORTFOLIO PROJECTS CATALOG (Structured Placeholder Data)
 * ============================================================================
 * All views (3D Spiral Gallery, Editorial List View, and Case Study Drawer)
 * are powered directly by this file.
 *
 * HOW TO SWAP IN YOUR OWN PROJECTS:
 * 1. Replace `coverImage` with your own high-resolution image URL or local
 *    asset path (e.g. `/media/project-01.webp`).
 * 2. Optional `.mp4` video loops: add a `videoLoop` URL (e.g. `/media/demo.mp4`)
 *    on any project — the Case Study Drawer automatically renders an auto-playing
 *    muted `<video loop playsInline>` hero when `videoLoop` is provided.
 * 3. Update `title`, `category`, `role`, `client`, `year`, `tech_stack`,
 *    `summary`, `description`, `liveUrl`, and `githubUrl` for each item.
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
  /** Subtle fallback palette for instant WebGL canvas placeholder while coverImage streams */
  fallbackPalette: [string, string, string];
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'kinetik-audio',
    index: '01',
    title: 'kinetik audio engine',
    category: 'creative engineering',
    role: 'lead audio & webgl engineer',
    client: 'kinetik labs',
    year: '2026',
    tech_stack: ['Web Audio API', 'Three.js', 'GLSL', 'TypeScript', 'WASM'],
    summary:
      'Real-time procedural sound synthesis paired with GPU-instanced acoustic particle fields running at 120fps in the browser.',
    description: [
      'Kinetik Audio Engine explores zero-sample sound architecture for interactive web installations. Rather than downloading heavy audio stems, every mechanical click, spatial reverb tail, and harmonic swell is synthesized on the fly via custom AudioWorklet nodes.',
      'A custom GLSL vertex shader reads real-time FFT magnitude bins directly into a 40,000-point displacement lattice, creating an instantaneous feedback loop between pointer velocity, acoustic timbre, and architectural light.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://example.com/kinetik-audio',
    githubUrl: 'https://github.com/example/kinetik-audio',
    fallbackPalette: ['#0d1715', '#162b26', '#21ffc0'],
  },
  {
    id: 'monolith-os',
    index: '02',
    title: 'monolith spatial os',
    category: 'interface architecture',
    role: 'principal frontend architect',
    client: 'monolith collective',
    year: '2026',
    tech_stack: ['React 19', 'React Three Fiber', 'GSAP', 'Tailwind CSS', 'WebGPU'],
    summary:
      'A tactile spatial desktop environment for reviewing generative architectural models and collaborative shader pipelines.',
    description: [
      'Designed as an editorial counter-statement to cluttered CAD toolbars, Monolith Spatial OS strips windowing down to hairline grids, dark obsidian surfaces, and gesture-driven depth layers.',
      'Engineers inspect multi-gigabyte point clouds with sub-millisecond inertial scroll physics, snapping between orthographic schematic views and free-orbit inspection chambers seamlessly.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1614850523296-d8c1af93d400?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://example.com/monolith-os',
    githubUrl: 'https://github.com/example/monolith-os',
    fallbackPalette: ['#121216', '#22242e', '#6ee7d8'],
  },
  {
    id: 'helios-shader-lab',
    index: '03',
    title: 'helios shader foundry',
    category: 'graphics & shaders',
    role: 'creative technologist',
    client: 'helios digital',
    year: '2025',
    tech_stack: ['GLSL', 'Three.js', 'TypeScript', 'Vite', 'Node Graph'],
    summary:
      'Browser-native PBR material authoring suite featuring live raymarched signed distance field previews and instant WGSL export.',
    description: [
      'Helios Shader Foundry empowers design teams to author iridescent glass, brushed obsidian metal, and fluid refraction shaders without leaving the browser.',
      'Each node compiles incrementally into optimized fragment programs with hot-swapped uniforms, allowing art directors to test lighting probes and export production-ready shader modules in one click.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://example.com/helios-foundry',
    githubUrl: 'https://github.com/example/helios-foundry',
    fallbackPalette: ['#141219', '#2b1e36', '#21ffc0'],
  },
  {
    id: 'vortex-telemetry',
    index: '04',
    title: 'vortex orbital telemetry',
    category: 'data visualization',
    role: 'full-stack graphics engineer',
    client: 'vortex aerospace',
    year: '2025',
    tech_stack: ['Three.js', 'WebSockets', 'Rust', 'TypeScript', 'D3'],
    summary:
      'Low-latency 3D orbital trajectory visualization streaming live satellite ephemeris data across 1,400 concurrent tracks.',
    description: [
      'Built for mission operators who need clarity under dense telemetry loads, Vortex renders orbital corridors, ground-station visibility cones, and signal degradation heatmaps on a high-contrast dark canvas.',
      'Custom instanced line geometry and binary WebSocket delta compression cut browser memory usage by 68% while maintaining locked frame pacing during peak downlink bursts.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://example.com/vortex-telemetry',
    githubUrl: 'https://github.com/example/vortex-telemetry',
    fallbackPalette: ['#0a131c', '#12263a', '#38bdf8'],
  },
  {
    id: 'obsidian-commerce',
    index: '05',
    title: 'obsidian atelier flagship',
    category: 'interactive commerce',
    role: 'interactive director & dev',
    client: 'atelier noir',
    year: '2025',
    tech_stack: ['React', 'GSAP', 'Three.js', 'Tailwind CSS', 'Headless CMS'],
    summary:
      'Editorial brutalist luxury flagship featuring inertial 3D garment inspection, micro-acoustic feedback, and zero-layout-shift transitions.',
    description: [
      'Atelier Noir sought an online flagship that mirrored the physical silence and materiality of their Paris showroom. Every interaction pairs razor-thin typography with weighted scroll damping and tactile micro-clicks.',
      'High-resolution fabric macro scans transition seamlessly into interactive WebGL drapes, elevating average session duration by 2.4x while preserving sub-second first contentful paint.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://example.com/obsidian-atelier',
    githubUrl: 'https://github.com/example/obsidian-atelier',
    fallbackPalette: ['#171316', '#2c2028', '#21ffc0'],
  },
  {
    id: 'aether-synth',
    index: '06',
    title: 'aether modular synth',
    category: 'web audio & instruments',
    role: 'creator & dsp engineer',
    client: 'independent release',
    year: '2025',
    tech_stack: ['Web Audio API', 'TypeScript', 'Canvas 2D', 'MIDI API', 'React'],
    summary:
      'Polyphonic patch-bay synthesizer with oscilloscope telemetry, hardware WebMIDI controller sync, and generative Euclidean sequencing.',
    description: [
      'Aether translates Eurorack modular synthesis into an ultra-crisp monochrome studio instrument. Users route oscillators, resonant filters, and stochastic LFOs with zero-latency visual cable physics.',
      'Supports full hardware WebMIDI input, real-time dual-trace oscilloscope rendering, and instant JSON preset sharing directly through URL hashes.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://example.com/aether-synth',
    githubUrl: 'https://github.com/example/aether-synth',
    fallbackPalette: ['#0f1414', '#1b2726', '#21ffc0'],
  },
  {
    id: 'chrono-index',
    index: '07',
    title: 'chrono design index',
    category: 'editorial archive',
    role: 'design engineer',
    client: 'chrono press',
    year: '2024',
    tech_stack: ['TypeScript', 'GSAP', 'React', 'WebGL Postprocessing', 'CSS Grid'],
    summary:
      'An interactive chronological archive documenting 40 years of Swiss typographic systems and experimental computational poster art.',
    description: [
      'Chrono Design Index pairs strict Swiss hairline grids with fluid cursor-tracking media previews and keyboard-first archival navigation.',
      'Readers switch effortlessly between a spatial timeline and a dense typographic index, uncovering high-resolution specimen sheets, grid overlays, and curatorial essays.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1618172193763-c511deb635ca?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://example.com/chrono-index',
    githubUrl: 'https://github.com/example/chrono-index',
    fallbackPalette: ['#141414', '#262626', '#a3e635'],
  },
  {
    id: 'solstice-field',
    index: '08',
    title: 'solstice acoustic pavilion',
    category: 'spatial installation',
    role: 'technical director',
    client: 'biennale of sound',
    year: '2024',
    tech_stack: ['Three.js', 'GLSL', 'Web Audio API', 'OSC', 'TypeScript'],
    summary:
      'Companion WebGL digital twin for a 16-channel architectural sound pavilion, translating live spatial acoustics into luminous ribbon geometry.',
    description: [
      'Commissioned alongside a physical architectural pavilion, Solstice lets remote visitors walk through a real-time acoustic twin where 16 virtual loudspeakers sculpt generative light planes in obsidian space.',
      'Binaural HRTF panning adapts dynamically to camera yaw and elevation, giving headphone listeners an authentic sense of physical enclosure.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1604076913837-52ab5629fba9?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://example.com/solstice-pavilion',
    githubUrl: 'https://github.com/example/solstice-pavilion',
    fallbackPalette: ['#111118', '#1f2335', '#21ffc0'],
  },
];
