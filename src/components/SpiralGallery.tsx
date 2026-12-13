import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { ArrowUpRight } from 'lucide-react';
import { PROJECTS, type ProjectItem } from '../data/projects';
import { soundEngine } from '../audio/spiralSoundEngine';

interface SpiralGalleryProps {
  onSelectProject: (project: ProjectItem) => void;
  isModalOpen: boolean;
}

const CARD_WIDTH = 2.75;
const CARD_HEIGHT = 1.72;
const ANGLE_STEP = (Math.PI * 2) / 5.5;
const HELIX_RADIUS = 3.2;
const VERTICAL_STEP = 1.25;

/**
 * Generates an instant high-res dark editorial procedural texture so cards
 * render cleanly on frame 0 and stay resilient if external images are slow or offline.
 */
function createFallbackCanvasTexture(project: ProjectItem): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const [c0, c1, c2] = project.fallbackPalette;
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, c0);
    grad.addColorStop(0.65, c1);
    grad.addColorStop(1, '#0a0a0a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle atmospheric radial glow
    const rad = ctx.createRadialGradient(
      canvas.width * 0.68,
      canvas.height * 0.35,
      20,
      canvas.width * 0.68,
      canvas.height * 0.35,
      460
    );
    rad.addColorStop(0, `${c2}33`);
    rad.addColorStop(1, 'rgba(10,10,10,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle Swiss architectural grid lines
    ctx.strokeStyle = 'rgba(250,250,250,0.08)';
    ctx.lineWidth = 1;
    for (let x = 128; x < canvas.width; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 128; y < canvas.height; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Minimal editorial index mark
    ctx.fillStyle = 'rgba(250,250,250,0.7)';
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`[${project.index}]`, 48, 72);

    ctx.fillStyle = 'rgba(250,250,250,0.9)';
    ctx.font = '600 54px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(project.title, 48, canvas.height - 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function useProjectTexture(project: ProjectItem): THREE.Texture {
  const fallbackTexture = useMemo(() => createFallbackCanvasTexture(project), [project]);
  const [texture, setTexture] = useState<THREE.Texture>(fallbackTexture);

  useEffect(() => {
    setTexture(fallbackTexture);
    let cancelled = false;
    let loadedTexture: THREE.Texture | null = null;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if (cancelled) return;
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.needsUpdate = true;
      loadedTexture = tex;
      setTexture(tex);
    };
    img.onerror = () => {
      // Quietly preserve procedural fallback texture without console noise
    };
    img.src = project.coverImage;

    return () => {
      cancelled = true;
      if (loadedTexture) {
        loadedTexture.dispose();
      }
    };
  }, [project.coverImage, fallbackTexture]);

  useEffect(() => {
    return () => {
      fallbackTexture.dispose();
    };
  }, [fallbackTexture]);

  return texture;
}

interface SpiralCardProps {
  project: ProjectItem;
  index: number;
  currentScrollRef: React.MutableRefObject<number>;
  velocityRef: React.MutableRefObject<number>;
  hoveredIndex: number | null;
  setHoveredIndex: (index: number | null) => void;
  onCardClick: (index: number) => void;
}

function SpiralCard({
  project,
  index,
  currentScrollRef,
  velocityRef,
  hoveredIndex,
  setHoveredIndex,
  onCardClick,
}: SpiralCardProps) {
  const groupRef = useRef<THREE.Group>(null);
  const imageMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const borderMatRef = useRef<THREE.LineBasicMaterial>(null);
  const backingMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const texture = useProjectTexture(project);
  const isHovered = hoveredIndex === index;

  // Reusable border geometry (crisp 1px frame outline around card)
  const borderGeometry = useMemo(() => {
    const planeGeo = new THREE.PlaneGeometry(CARD_WIDTH + 0.03, CARD_HEIGHT + 0.03);
    const edges = new THREE.EdgesGeometry(planeGeo);
    planeGeo.dispose();
    return edges;
  }, []);

  useEffect(() => {
    return () => {
      borderGeometry.dispose();
    };
  }, [borderGeometry]);

  const mintColor = useMemo(() => new THREE.Color('#21ffc0'), []);
  const hairlineColor = useMemo(() => new THREE.Color('#fafafa'), []);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const currentScroll = currentScrollRef.current;
    const velocity = velocityRef.current;

    // Exact Helix Positioning
    const offset = index - currentScroll;
    const theta = offset * ANGLE_STEP;
    const x = Math.sin(theta) * HELIX_RADIUS;
    const z = Math.cos(theta) * HELIX_RADIUS - HELIX_RADIUS;
    const y = -offset * VERTICAL_STEP;

    group.position.set(x, y, z);
    group.rotation.set(0, theta * 0.85, -velocity * 0.035);

    // Depth-based brightness & scale attenuation
    // Front card sits near z = 0; background cards dip below z = -2.2 down to -6.4
    const absOffset = Math.abs(offset);
    const depthFade =
      z >= -2.2
        ? THREE.MathUtils.clamp(1 - Math.abs(z) * 0.12, 0.72, 1.0)
        : THREE.MathUtils.clamp(
            THREE.MathUtils.mapLinear(z, -2.2, -6.2, 0.72, 0.08),
            0.06,
            0.72
          );

    const distanceFade = THREE.MathUtils.clamp(1 - Math.max(0, absOffset - 2.6) * 0.35, 0.08, 1);
    const finalVisibility = depthFade * distanceFade;

    const baseScale = THREE.MathUtils.lerp(0.9, 1.0, THREE.MathUtils.clamp(1 - absOffset * 0.35, 0, 1));
    const hoverBoost = isHovered && z > -2.6 ? 1.035 : 1.0;
    const targetScale = baseScale * hoverBoost;

    const lerpRate = 1 - Math.exp(-10 * delta);
    group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x, targetScale, lerpRate));

    if (imageMatRef.current) {
      const shade = isHovered && z > -2.6 ? Math.min(1, finalVisibility * 1.12) : finalVisibility;
      imageMatRef.current.color.setRGB(shade, shade, shade);
      imageMatRef.current.opacity = THREE.MathUtils.clamp(finalVisibility * 1.15, 0.08, 1);
    }

    if (backingMatRef.current) {
      backingMatRef.current.opacity = THREE.MathUtils.clamp(finalVisibility, 0.08, 0.96);
    }

    if (borderMatRef.current) {
      const showMint = isHovered && z > -2.8;
      borderMatRef.current.color.copy(showMint ? mintColor : hairlineColor);
      borderMatRef.current.opacity = showMint
        ? 0.98
        : THREE.MathUtils.clamp(finalVisibility * 0.24, 0.03, 0.24);
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (hoveredIndex !== index) {
      soundEngine.playHoverBlip();
      setHoveredIndex(index);
    }
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (hoveredIndex === index) {
      setHoveredIndex(null);
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onCardClick(index);
  };

  return (
    <group ref={groupRef}>
      {/* Obsidian card backing */}
      <mesh position={[0, 0, -0.015]}>
        <planeGeometry args={[CARD_WIDTH + 0.02, CARD_HEIGHT + 0.02]} />
        <meshBasicMaterial
          ref={backingMatRef}
          color="#171717"
          transparent
          opacity={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Main project artwork plane */}
      <mesh
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <planeGeometry args={[CARD_WIDTH, CARD_HEIGHT]} />
        <meshBasicMaterial
          ref={imageMatRef}
          map={texture}
          transparent
          opacity={1}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Crisp 1px Hairline / #21ffc0 Hover Border */}
      <lineSegments geometry={borderGeometry} position={[0, 0, 0.01]}>
        <lineBasicMaterial ref={borderMatRef} color="#fafafa" transparent opacity={0.2} />
      </lineSegments>
    </group>
  );
}

interface SpiralSceneProps {
  targetScrollRef: React.MutableRefObject<number>;
  currentScrollRef: React.MutableRefObject<number>;
  velocityRef: React.MutableRefObject<number>;
  hoveredIndex: number | null;
  setHoveredIndex: (index: number | null) => void;
  onActiveIndexChange: (index: number) => void;
  onCardClick: (index: number) => void;
}

function SpiralScene({
  targetScrollRef,
  currentScrollRef,
  velocityRef,
  hoveredIndex,
  setHoveredIndex,
  onActiveIndexChange,
  onCardClick,
}: SpiralSceneProps) {
  const lastSnappedRef = useRef<number>(0);

  useFrame(() => {
    const prev = currentScrollRef.current;
    const next = THREE.MathUtils.lerp(prev, targetScrollRef.current, 0.08);
    const velocity = (next - prev) * 18;

    currentScrollRef.current = next;
    velocityRef.current = THREE.MathUtils.clamp(velocity, -3.5, 3.5);

    const snapped = THREE.MathUtils.clamp(Math.round(next), 0, PROJECTS.length - 1);
    if (snapped !== lastSnappedRef.current) {
      lastSnappedRef.current = snapped;
      soundEngine.playDetentTick(Math.max(0.5, Math.abs(velocity)));
      onActiveIndexChange(snapped);
    }
  });

  return (
    <>
      <color attach="background" args={['#0a0a0a']} />
      <fog attach="fog" args={['#0a0a0a', 7.2, 13.8]} />
      <group>
        {PROJECTS.map((project, index) => (
          <SpiralCard
            key={project.id}
            project={project}
            index={index}
            currentScrollRef={currentScrollRef}
            velocityRef={velocityRef}
            hoveredIndex={hoveredIndex}
            setHoveredIndex={setHoveredIndex}
            onCardClick={onCardClick}
          />
        ))}
      </group>
    </>
  );
}

export function SpiralGallery({ onSelectProject, isModalOpen }: SpiralGalleryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const targetScrollRef = useRef(0);
  const currentScrollRef = useRef(0);
  const velocityRef = useRef(0);

  const dragStateRef = useRef({
    isDragging: false,
    startY: 0,
    startX: 0,
    lastY: 0,
    lastX: 0,
    movedDistance: 0,
  });

  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [isDraggingUI, setIsDraggingUI] = useState(false);

  const clampTarget = (val: number) => Math.max(0, Math.min(PROJECTS.length - 1, val));

  // Mouse wheel + keyboard navigation
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (isModalOpen) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      targetScrollRef.current = clampTarget(targetScrollRef.current + delta * 0.0022);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isModalOpen) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        targetScrollRef.current = clampTarget(Math.round(targetScrollRef.current) + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        targetScrollRef.current = clampTarget(Math.round(targetScrollRef.current) - 1);
      } else if (e.key === 'Enter') {
        const active = PROJECTS[Math.round(currentScrollRef.current)];
        if (active) {
          onSelectProject(active);
        }
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      el.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen, onSelectProject]);

  // Pointer drag physics
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isModalOpen) return;
    dragStateRef.current = {
      isDragging: true,
      startY: e.clientY,
      startX: e.clientX,
      lastY: e.clientY,
      lastX: e.clientX,
      movedDistance: 0,
    };
    setIsDraggingUI(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.isDragging || isModalOpen) return;

    const dy = e.clientY - drag.lastY;
    const dx = e.clientX - drag.lastX;
    drag.lastY = e.clientY;
    drag.lastX = e.clientX;
    drag.movedDistance += Math.hypot(dx, dy);

    // Vertical or horizontal drag rotates the helix smoothly
    const dominantDelta = Math.abs(dy) >= Math.abs(dx) ? -dy : -dx;
    targetScrollRef.current = clampTarget(targetScrollRef.current + dominantDelta * 0.0045);
  };

  const handlePointerUp = () => {
    dragStateRef.current.isDragging = false;
    setIsDraggingUI(false);
  };

  const handleCardClick = (index: number) => {
    // Ignore click if user just finished a drag gesture
    if (dragStateRef.current.movedDistance > 10) return;

    const distanceFromFront = Math.abs(index - currentScrollRef.current);
    if (distanceFromFront < 0.35 || index === activeIndex) {
      onSelectProject(PROJECTS[index]);
    } else {
      targetScrollRef.current = index;
      soundEngine.playDetentTick(1.2);
    }
  };

  const displayProject = PROJECTS[hoveredIndex ?? activeIndex] ?? PROJECTS[0];

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      className={`relative h-screen w-screen overflow-hidden bg-[#0a0a0a] select-none touch-none ${
        hoveredIndex !== null ? 'cursor-pointer' : isDraggingUI ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Full-Viewport Interactive 3D Helix Canvas */}
      <Canvas
        camera={{ position: [0, 0, 7.5], fov: 45 }}
        dpr={[1, 2]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <SpiralScene
          targetScrollRef={targetScrollRef}
          currentScrollRef={currentScrollRef}
          velocityRef={velocityRef}
          hoveredIndex={hoveredIndex}
          setHoveredIndex={setHoveredIndex}
          onActiveIndexChange={setActiveIndex}
          onCardClick={handleCardClick}
        />
      </Canvas>

      {/* Fixed Bottom-Left Editorial HUD */}
      <div className="pointer-events-none fixed bottom-6 left-5 right-5 sm:bottom-8 sm:left-8 sm:right-8 z-20 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div className="pointer-events-auto max-w-xl">
          <div className="mb-2 flex items-center gap-3 text-[13px] font-mono tracking-wider text-[#fafafa]/60">
            <span className="text-[#21ffc0]">[{displayProject.index}]</span>
            <span className="h-[1px] w-6 bg-[rgba(250,250,250,0.2)]" />
            <span className="lowercase font-sans text-[#fafafa]/70">{displayProject.category}</span>
            <span className="text-[#fafafa]/30">•</span>
            <span>{displayProject.year}</span>
          </div>

          <button
            type="button"
            onClick={() => onSelectProject(displayProject)}
            onMouseEnter={() => soundEngine.playHoverBlip()}
            className="group text-left cursor-pointer"
          >
            <h1 className="display-heading font-semibold text-[#fafafa] transition-colors duration-200 group-hover:text-[#21ffc0]">
              {displayProject.title}
            </h1>
            <div className="mt-3 inline-flex items-center gap-2 text-[14px] text-[#fafafa]/70 group-hover:text-[#21ffc0] transition-colors lowercase">
              <span>open case study</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </button>
        </div>

        {/* Bottom-Right Helix Index Stepper */}
        <div className="pointer-events-auto flex flex-col items-start sm:items-end gap-3">
          <div className="flex items-center gap-1.5">
            {PROJECTS.map((item, i) => {
              const isCurrent = i === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Focus project ${item.index}: ${item.title}`}
                  onClick={() => {
                    targetScrollRef.current = i;
                    soundEngine.playDetentTick(1.0);
                  }}
                  onMouseEnter={() => soundEngine.playHoverBlip()}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    isCurrent
                      ? 'w-7 bg-[#21ffc0] shadow-[0_0_12px_rgba(33,255,192,0.5)]'
                      : 'w-2 bg-[rgba(250,250,250,0.25)] hover:bg-[#fafafa]/60'
                  }`}
                />
              );
            })}
          </div>
          <div className="flex items-center gap-3 text-[12px] font-mono text-[#fafafa]/55">
            <span>
              {PROJECTS[activeIndex]?.index ?? '01'} / 0{PROJECTS.length}
            </span>
            <span className="hidden sm:inline text-[#fafafa]/30">|</span>
            <span className="hidden sm:inline font-sans lowercase">
              scroll or drag • click front card
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
