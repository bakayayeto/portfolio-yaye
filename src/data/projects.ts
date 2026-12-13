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
  /** Subtle fallback palette for instant WebGL canvas placeholder while coverImage streams */
  fallbackPalette: [string, string, string];
}

export const PROJECTS: ProjectItem[] = [
  {
    id: 'ya-yey-lyrics-overlay',
    index: '01',
    title: 'ya yey • desktop lyrics overlay',
    category: 'desktop systems',
    role: 'creator & systems engineer',
    client: 'open-source release',
    year: '2026',
    tech_stack: ['Tauri v2', 'Rust', 'Windows SMTC API', 'TypeScript', 'Web Audio'],
    summary:
      'Ultra-lightweight (<50MB RAM) click-through desktop lyrics overlay hooked directly into Windows System Media Transport Controls and a native Rust audio pipeline.',
    description: [
      'Ya Yey replaces bloated Electron music overlays with a native Tauri v2 + Rust architecture that idles below 50MB RAM. By subscribing directly to the Windows SMTC COM interface, it captures real-time track metadata and timeline position with millisecond precision across Spotify, browsers, and local media players.',
      'A custom Win32 transparent click-through window layer pairs with synced LRC parsing and local fallback caching so floating lyrics stay crisp over full-screen games, code editors, and video calls without stealing focus.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://github.com/bakayayeto',
    githubUrl: 'https://github.com/bakayayeto',
    fallbackPalette: ['#0d1715', '#162b26', '#21ffc0'],
  },
  {
    id: 'neural-pathfinder-visualizer',
    index: '02',
    title: 'neural pathfinder visualizer',
    category: 'algorithms & graphics',
    role: 'graphics & algorithms dev',
    client: 'cs algorithms capstone',
    year: '2026',
    tech_stack: ['TypeScript', 'WebGL', 'A* / Dijkstra', 'RRT*', 'GLSL'],
    summary:
      'Interactive 3D graph and heuristic pathfinding sandbox comparing A*, Dijkstra, Bidirectional Search, and RRT* across procedural obstacle terrains in real time.',
    description: [
      'Built to make heuristic graph search tangible, Neural Pathfinder renders 100,000+ instanced voxel nodes and dynamic open/closed priority frontiers directly on the GPU while stepping deterministic TypeScript graph solvers at variable speeds.',
      'Users sculpt weighted cost fields, inject diagonal clearance constraints, and inspect real-time metrics including nodes expanded, branching factor, heuristic admissibility, and path optimality.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1614850523296-d8c1af93d400?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://github.com/bakayayeto',
    githubUrl: 'https://github.com/bakayayeto',
    fallbackPalette: ['#121216', '#22242e', '#21ffc0'],
  },
  {
    id: 'mini-c-compiler-vm',
    index: '03',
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
  {
    id: 'distributed-raft-kv',
    index: '04',
    title: 'distributed raft kv-store',
    category: 'distributed systems',
    role: 'backend systems engineer',
    client: 'distributed systems lab',
    year: '2025',
    tech_stack: ['Go', 'gRPC', 'Raft Consensus', 'Protobuf', 'BoltDB'],
    summary:
      'Fault-tolerant replicated key-value store implementing Raft leader election, persistent write-ahead logs, snapshot compaction, and linearizable client reads.',
    description: [
      'Engineered to survive network partitions, packet drops, and sudden node crashes without losing committed writes. Each cluster replica communicates over multiplexed gRPC streams using strict term validation and heartbeat quorum leases.',
      'Includes a deterministic chaos-testing harness simulating split-brain partitions and asymmetric latency spikes, plus an embedded telemetry UI showing live commit indices, term transitions, and log compaction snapshots.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://github.com/bakayayeto',
    githubUrl: 'https://github.com/bakayayeto',
    fallbackPalette: ['#0a131c', '#12263a', '#38bdf8'],
  },
  {
    id: 'realtime-sign-language-vision',
    index: '05',
    title: 'real-time sign language vision',
    category: 'ai & computer vision',
    role: 'ml & edge vision engineer',
    client: 'accessibility research',
    year: '2025',
    tech_stack: ['Python', 'PyTorch', 'OpenCV', 'ONNX Runtime', 'WebAssembly'],
    summary:
      'Low-latency hand-landmark gesture classifier translating continuous fingerspelling and dynamic sign sequences directly on edge hardware and in the browser.',
    description: [
      'Combines a 21-keypoint skeletal landmark extractor with a quantized lightweight temporal transformer trained in PyTorch, eliminating lighting sensitivity and background clutter while keeping model weights under 6MB.',
      'Exported to ONNX Runtime with WebAssembly/WebGL execution providers to achieve sub-25ms inference per frame completely client-side with zero video frames leaving the user device.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://github.com/bakayayeto',
    githubUrl: 'https://github.com/bakayayeto',
    fallbackPalette: ['#171316', '#2c2028', '#21ffc0'],
  },
  {
    id: 'kernel-ebpf-firewall',
    index: '06',
    title: 'kernel-space packet firewall',
    category: 'networking & security',
    role: 'systems & kernel developer',
    client: 'linux networking project',
    year: '2025',
    tech_stack: ['C', 'Linux eBPF', 'XDP', 'RingBuf', 'TypeScript'],
    summary:
      'High-throughput eBPF/XDP packet filtering engine dropping malformed floods at NIC driver speed paired with a live ring-buffer traffic telemetry dashboard.',
    description: [
      'Attached directly at the Linux Express Data Path (XDP) hook before sk_buff allocation, the C eBPF program inspects L2/L3/L4 headers in nanoseconds to enforce token-bucket rate limits and dynamic CIDR blocklists stored in BPF hash maps.',
      'Per-CPU ring buffers stream real-time drop counters, protocol histograms, and anomaly alerts to a lightweight user-space daemon and dark-mode telemetry UI without degrading forwarding throughput.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://github.com/bakayayeto',
    githubUrl: 'https://github.com/bakayayeto',
    fallbackPalette: ['#0f1414', '#1b2726', '#21ffc0'],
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
    id: 'git-graph-time-machine',
    index: '08',
    title: 'git-graph & branch time-machine',
    category: 'developer tooling',
    role: 'rust & wasm engineer',
    client: 'dev-tools experiment',
    year: '2024',
    tech_stack: ['Rust', 'WebAssembly', 'React', 'Canvas 2D', 'TypeScript'],
    summary:
      'Interactive commit DAG visualizer and repository state replay tool powered by a Rust-compiled WebAssembly graph layout engine.',
    description: [
      'Parses complex multi-branch Git histories inside a WebAssembly module built in Rust, computing topological lane assignments, merge-base ancestry highlights, and reflog transitions at 60fps for repositories with 10,000+ commits.',
      'An interactive time-scrubber lets students and engineers step forward and backward through rebases, cherry-picks, and merge conflicts to understand Git internals visually.'
    ],
    coverImage:
      'https://images.unsplash.com/photo-1604076913837-52ab5629fba9?auto=format&fit=crop&w=1400&q=85',
    liveUrl: 'https://github.com/bakayayeto',
    githubUrl: 'https://github.com/bakayayeto',
    fallbackPalette: ['#111118', '#1f2335', '#21ffc0'],
  },
];
