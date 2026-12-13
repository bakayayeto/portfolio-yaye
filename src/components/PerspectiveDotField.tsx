import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const DOT_COUNT = 1500;
const DEPTH_NEAR = -2;
const DEPTH_FAR = -45;
const DEPTH_SPAN = DEPTH_NEAR - DEPTH_FAR; // 43 units
const MAX_MAGNETIC_OFFSET = 0.45;
const DRIFT_SPEED = 0.15; // units/sec forward Z-drift
const IDLE_RETURN_MS = 1800;

/**
 * Soft circular radial sprite texture so every Three.js point renders as
 * a crisp luminous orb instead of a harsh square pixel.
 */
function createCircularDotTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const center = size / 2;
    const grad = ctx.createRadialGradient(center, center, 1, center, center, center);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.18)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

interface PointerTracker {
  x: number;
  y: number;
  active: boolean;
  lastMoveMs: number;
}

function DotTunnelPoints({
  pointerRef,
}: {
  pointerRef: React.MutableRefObject<PointerTracker>;
}) {
  const geometryRef = useRef<THREE.BufferGeometry>(null);

  const dotTexture = useMemo(() => createCircularDotTexture(), []);
  useEffect(() => {
    return () => {
      dotTexture.dispose();
    };
  }, [dotTexture]);

  // Pre-allocate all typed buffers once so useFrame runs with zero GC allocations
  const { positions, colors, homePositions, currentOffsets, parallaxFactors } = useMemo(() => {
    const pos = new Float32Array(DOT_COUNT * 3);
    const col = new Float32Array(DOT_COUNT * 3);
    const home = new Float32Array(DOT_COUNT * 3);
    const offsets = new Float32Array(DOT_COUNT * 2);
    const parallax = new Float32Array(DOT_COUNT);

    const white = new THREE.Color('#fafafa');
    const mint = new THREE.Color('#21ffc0');
    const tmpColor = new THREE.Color();

    // Arrange dots in layered radial perspective rings receding toward (0, 0, -45)
    // combined with subtle organic jitter so it reads as an architectural 3D tunnel
    const ringCount = 30;
    const dotsPerRing = Math.floor(DOT_COUNT / ringCount);

    for (let i = 0; i < DOT_COUNT; i++) {
      const i3 = i * 3;
      const ringIdx = Math.floor(i / dotsPerRing);
      const slotIdx = i % dotsPerRing;

      // Depth distributed evenly from -2 to -45 with light organic stagger
      const tDepth = (ringIdx + Math.random() * 0.85) / ringCount;
      const z = DEPTH_NEAR - tDepth * DEPTH_SPAN;

      // Radial tunnel distribution: inner focal halo + outer architectural depth walls
      const angle =
        (slotIdx / dotsPerRing) * Math.PI * 2 + ringIdx * 0.21 + (Math.random() - 0.5) * 0.14;
      const layerBand = Math.random();
      const radius =
        layerBand < 0.28
          ? 1.4 + Math.random() * 3.8 // inner focal corridor
          : 4.2 + Math.pow(Math.random(), 0.72) * 14.5; // deep tunnel walls

      // Slight vertical aspect weighting for widescreen viewports
      const x = Math.cos(angle) * radius * 1.32;
      const y = Math.sin(angle) * radius * 0.92;

      home[i3] = x;
      home[i3 + 1] = y;
      home[i3 + 2] = z;

      pos[i3] = x;
      pos[i3 + 1] = y;
      pos[i3 + 2] = z;

      // Closer / mid dots respond slightly more to magnetic cursor pull
      const depthNorm = THREE.MathUtils.clamp((z - DEPTH_FAR) / DEPTH_SPAN, 0.12, 1.0);
      parallax[i] = 0.28 + depthNorm * 0.72;

      // Subtle #21ffc0 mint tint near focal center; soft off-white (#fafafa) further out
      const focalProximity = THREE.MathUtils.clamp(1 - radius / 7.5, 0, 1);
      const mintMix = focalProximity * (0.35 + Math.random() * 0.35);
      tmpColor.copy(white).lerp(mint, mintMix);

      // Low luminous intensity (0.15 - 0.45) attenuated gently with distance
      const baseIntensity = (0.15 + Math.random() * 0.3) * (0.45 + depthNorm * 0.55);
      col[i3] = tmpColor.r * baseIntensity;
      col[i3 + 1] = tmpColor.g * baseIntensity;
      col[i3 + 2] = tmpColor.b * baseIntensity;
    }

    return {
      positions: pos,
      colors: col,
      homePositions: home,
      currentOffsets: offsets,
      parallaxFactors: parallax,
    };
  }, []);

  useFrame((_, rawDelta) => {
    const geo = geometryRef.current;
    if (!geo) return;

    const delta = Math.min(rawDelta, 0.05);
    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    const pointer = pointerRef.current;
    const now = performance.now();
    const isCursorPulling = pointer.active && now - pointer.lastMoveMs < IDLE_RETURN_MS;

    // Gentle fade factor as cursor slows/stops so dots glide softly home
    const idleFade = isCursorPulling
      ? THREE.MathUtils.clamp(1 - Math.max(0, now - pointer.lastMoveMs - 700) / 1100, 0, 1)
      : 0;

    // Cursor target projected onto a gentle world-space focal plane
    const cursorWorldX = pointer.x * 6.5;
    const cursorWorldY = pointer.y * 4.2;

    for (let i = 0; i < DOT_COUNT; i++) {
      const i3 = i * 3;
      const i2 = i * 2;

      // Calm forward Z-drift wrapping seamlessly from z > 0 back to z = -45
      let hz = homePositions[i3 + 2] + DRIFT_SPEED * delta;
      if (hz > 0) {
        hz -= 45;
      }
      homePositions[i3 + 2] = hz;

      const hx = homePositions[i3];
      const hy = homePositions[i3 + 1];

      // Depth-scaled magnetic bias toward cursor direction, strictly clamped to <= 0.45 units
      let targetOx = 0;
      let targetOy = 0;

      if (idleFade > 0.001) {
        const dx = cursorWorldX - hx * 0.38;
        const dy = cursorWorldY - hy * 0.38;
        const dist = Math.hypot(dx, dy) + 0.001;

        // Iron-filing magnetic lean: smooth falloff, never sticking directly onto pointer
        const influence = (1 / (1 + dist * 0.24)) * parallaxFactors[i] * idleFade;
        const pullMag = Math.min(MAX_MAGNETIC_OFFSET, influence * MAX_MAGNETIC_OFFSET * 1.45);

        targetOx = (dx / dist) * pullMag;
        targetOy = (dy / dist) * pullMag;
      }

      // Smooth spring lerp (0.05) toward magnetic offset or back home to (0, 0)
      const ox = currentOffsets[i2] + (targetOx - currentOffsets[i2]) * 0.05;
      const oy = currentOffsets[i2 + 1] + (targetOy - currentOffsets[i2 + 1]) * 0.05;

      currentOffsets[i2] = ox;
      currentOffsets[i2 + 1] = oy;

      arr[i3] = hx + ox;
      arr[i3 + 1] = hy + oy;
      arr[i3 + 2] = hz;
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geometryRef}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={dotTexture}
        size={0.145}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.95}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export function PerspectiveDotField() {
  const pointerRef = useRef<PointerTracker>({
    x: 0,
    y: 0,
    active: false,
    lastMoveMs: 0,
  });

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
      pointerRef.current.active = true;
      pointerRef.current.lastMoveMs = performance.now();
    };

    const handleLeave = () => {
      pointerRef.current.active = false;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    window.addEventListener('blur', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handleLeave);
      window.removeEventListener('blur', handleLeave);
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 bg-[#0a0a0a]"
      aria-hidden="true"
    >
      <Canvas
        camera={{ position: [0, 0, 5.2], fov: 58, near: 0.1, far: 75 }}
        dpr={[1, 1.75]}
        gl={{ antialias: false, powerPreference: 'high-performance', alpha: false }}
      >
        <color attach="background" args={['#0a0a0a']} />
        <fog attach="fog" args={['#0a0a0a', 14, 48]} />
        <DotTunnelPoints pointerRef={pointerRef} />
      </Canvas>

      {/* Subtle vanishing-point radial vignette for editorial contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(33, 255, 192, 0.035) 0%, rgba(10, 10, 10, 0) 42%, rgba(10, 10, 10, 0.62) 100%)',
        }}
      />
    </div>
  );
}
