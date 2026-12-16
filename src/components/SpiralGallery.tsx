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
const HELIX_RADIUS = 3.2;
const ANGLE_STEP = (Math.PI * 2) / 5.5;
const VERTICAL_STEP = 1.25;
const WIDTH_SEGMENTS = 32;
const HEIGHT_SEGMENTS = 8;

/**
 * Computes the shortest signed modular offset in [-N/2, +N/2) so
 * indices wrap seamlessly 01 -> 02 -> ... -> 08 -> 01 in both directions.
 */
function getWrappedOffset(index: number, currentScroll: number, count: number): number {
  const rawOffset = (((index - currentScroll) % count) + count) % count;
  return rawOffset > count / 2 ? rawOffset - count : rawOffset;
}

/**
 * Computes positive modular index in [0, N - 1] for any positive or negative scroll value.
 */
function getWrappedIndex(scrollValue: number, count: number): number {
  return ((Math.round(scrollValue) % count) + count) % count;
}

/**
 * Creates a subdivided plane whose vertices are bent backward around a cylinder
 * of radius `HELIX_RADIUS` so each card hugs the spiral helix wall cleanly.
 */
function createCurvedCardGeometry(
  width: number,
  height: number,
  radius: number,
  zBias = 0
): THREE.PlaneGeometry {
  const geometry = new THREE.PlaneGeometry(width, height, WIDTH_SEGMENTS, HEIGHT_SEGMENTS);
  const pos = geometry.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const arcAngle = vx / radius;
    const r = radius + zBias;
    const bentX = Math.sin(arcAngle) * r;
    const bentZ = Math.cos(arcAngle) * r - radius;
    pos.setXYZ(i, bentX, vy, bentZ);
  }

  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a single continuous curved perimeter loop matching the exact arcAngle
 * curvature of the card, offset slightly outward along the radial normal to avoid z-fighting.
 */
function createCurvedBorderGeometry(
  width: number,
  height: number,
  radius: number,
  zBias = 0.015
): THREE.BufferGeometry {
  const halfW = width / 2;
  const halfH = height / 2;
  const r = radius + zBias;
  const points: THREE.Vector3[] = [];

  // Top curved arc (left -> right)
  for (let s = 0; s <= WIDTH_SEGMENTS; s++) {
    const vx = -halfW + (width * s) / WIDTH_SEGMENTS;
    const arcAngle = vx / radius;
    points.push(
      new THREE.Vector3(Math.sin(arcAngle) * r, halfH, Math.cos(arcAngle) * r - radius)
    );
  }

  // Right vertical edge (top -> bottom)
  {
    const arcAngle = halfW / radius;
    points.push(
      new THREE.Vector3(Math.sin(arcAngle) * r, -halfH, Math.cos(arcAngle) * r - radius)
    );
  }

  // Bottom curved arc (right -> left)
  for (let s = WIDTH_SEGMENTS - 1; s >= 0; s--) {
    const vx = -halfW + (width * s) / WIDTH_SEGMENTS;
    const arcAngle = vx / radius;
    points.push(
      new THREE.Vector3(Math.sin(arcAngle) * r, -halfH, Math.cos(arcAngle) * r - radius)
    );
  }

  // Close back to top-left corner
  {
    const arcAngle = -halfW / radius;
    points.push(
      new THREE.Vector3(Math.sin(arcAngle) * r, halfH, Math.cos(arcAngle) * r - radius)
    );
  }

  // Convert polyline loop into explicit line segment pairs for <lineSegments>
  const segmentPositions: number[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    segmentPositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(segmentPositions, 3));
  return geometry;
}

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

    ctx.fillStyle = 'rgba(33,255,192,0.85)';
    ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`[${project.index}]`, 48, 72);

    ctx.fillStyle = 'rgba(250,250,250,0.92)';
    ctx.font = '600 48px "Plus Jakarta Sans", sans-serif';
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
  count: number;
  cardGeometry: THREE.PlaneGeometry;
  backingGeometry: THREE.PlaneGeometry;
  borderGeometry: THREE.BufferGeometry;
  currentScrollRef: React.MutableRefObject<number>;
  velocityRef: React.MutableRefObject<number>;
  hoveredIndex: number | null;
  setHoveredIndex: (index: number | null) => void;
  onCardClick: (index: number) => void;
}

function SpiralCard({
  project,
  index,
  count,
  cardGeometry,
  backingGeometry,
  borderGeometry,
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

  const mintColor = useMemo(() => new THREE.Color('#21ffc0'), []);
  const hairlineColor = useMemo(() => new THREE.Color('#fafafa'), []);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const currentScroll = currentScrollRef.current;
    const velocity = velocityRef.current;

    // Infinite modular wrapping offset in [-N/2, +N/2)
    const offset = getWrappedOffset(index, currentScroll, count);
    const theta = offset * ANGLE_STEP;
    const x = Math.sin(theta) * HELIX_RADIUS;
    const z = Math.cos(theta) * HELIX_RADIUS - HELIX_RADIUS;
    const y = -offset * VERTICAL_STEP;

    group.position.set(x, y, z);
    // Exact cylindrical tangent alignment + subtle scroll-velocity tilt
    group.rotation.set(0, theta, -velocity * 0.035);

    // Depth-based brightness & scale attenuation + smooth wrap-seam fade near +/- N/2
    const absOffset = Math.abs(offset);
    const depthFade =
      z >= -2.2
        ? THREE.MathUtils.clamp(1 - Math.abs(z) * 0.11, 0.72, 1.0)
        : THREE.MathUtils.clamp(
            THREE.MathUtils.mapLinear(z, -2.2, -6.2, 0.72, 0.06),
            0.04,
            0.72
          );

    // Smoothly fade to 0 as a card approaches the modular wrap seam (|offset| -> N/2)
    const seamFade = THREE.MathUtils.clamp(
      THREE.MathUtils.mapLinear(absOffset, count * 0.36, count * 0.49, 1.0, 0.0),
      0.0,
      1.0
    );

    const finalVisibility = depthFade * seamFade;
    const isFrontActive = absOffset < 0.32;

    const baseScale = THREE.MathUtils.lerp(
      0.92,
      1.0,
      THREE.MathUtils.clamp(1 - absOffset * 0.35, 0, 1)
    );
    const hoverBoost = isHovered && z > -2.6 ? 1.035 : 1.0;
    const targetScale = baseScale * hoverBoost;

    const lerpRate = 1 - Math.exp(-10 * delta);
    group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x, targetScale, lerpRate));
    group.visible = finalVisibility > 0.01;

    if (imageMatRef.current) {
      const shade = isHovered && z > -2.6 ? Math.min(1, finalVisibility * 1.12) : finalVisibility;
      imageMatRef.current.color.setRGB(shade, shade, shade);
      imageMatRef.current.opacity = THREE.MathUtils.clamp(finalVisibility * 1.15, 0.0, 1.0);
    }

    if (backingMatRef.current) {
      backingMatRef.current.opacity = THREE.MathUtils.clamp(finalVisibility, 0.0, 0.96);
    }

    if (borderMatRef.current) {
      const highlightMint = (isHovered && z > -2.8) || isFrontActive;
      borderMatRef.current.color.copy(highlightMint ? mintColor : hairlineColor);
      borderMatRef.current.opacity =
        isHovered && z > -2.8
          ? 0.98 * seamFade
          : isFrontActive
            ? 0.55 * seamFade
            : THREE.MathUtils.clamp(finalVisibility * 0.24, 0.0, 0.24);
    }
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    void soundEngine.resume();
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
    void soundEngine.resume();
    onCardClick(index);
  };

  return (
    <group ref={groupRef}>
      {/* Curved obsidian card backing */}
      <mesh geometry={backingGeometry}>
        <meshBasicMaterial
          ref={backingMatRef}
          color="#171717"
          transparent
          opacity={0.95}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Main curved project artwork surface */}
      <mesh
        geometry={cardGeometry}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        <meshBasicMaterial
          ref={imageMatRef}
          map={texture}
          transparent
          opacity={1}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Curved perimeter border hugging the exact cylindrical arc */}
      <lineSegments geometry={borderGeometry}>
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
  const lastSnappedScrollRef = useRef<number>(0);
  const count = PROJECTS.length;

  // Shared curved cylindrical geometries created once and disposed cleanly on unmount
  const { cardGeometry, backingGeometry, borderGeometry } = useMemo(() => {
    return {
      cardGeometry: createCurvedCardGeometry(CARD_WIDTH, CARD_HEIGHT, HELIX_RADIUS, 0),
      backingGeometry: createCurvedCardGeometry(
        CARD_WIDTH + 0.02,
        CARD_HEIGHT + 0.02,
        HELIX_RADIUS,
        -0.016
      ),
      borderGeometry: createCurvedBorderGeometry(
        CARD_WIDTH + 0.026,
        CARD_HEIGHT + 0.026,
        HELIX_RADIUS,
        0.016
      ),
    };
  }, []);

  useEffect(() => {
    return () => {
      cardGeometry.dispose();
      backingGeometry.dispose();
      borderGeometry.dispose();
    };
  }, [cardGeometry, backingGeometry, borderGeometry]);

  useFrame(() => {
    const prev = currentScrollRef.current;
    const next = THREE.MathUtils.lerp(prev, targetScrollRef.current, 0.08);
    const velocity = (next - prev) * 18;

    currentScrollRef.current = next;
    velocityRef.current = THREE.MathUtils.clamp(velocity, -3.5, 3.5);

    const roundedScroll = Math.round(next);
    if (roundedScroll !== lastSnappedScrollRef.current) {
      lastSnappedScrollRef.current = roundedScroll;
      soundEngine.playDetentTick(Math.max(0.6, Math.abs(velocity)));
      onActiveIndexChange(getWrappedIndex(roundedScroll, count));
    }
  });

  return (
    <>
      <fog attach="fog" args={['#0a0a0a', 7.2, 14.0]} />
      <group>
        {PROJECTS.map((project, index) => (
          <SpiralCard
            key={project.id}
            project={project}
            index={index}
            count={count}
            cardGeometry={cardGeometry}
            backingGeometry={backingGeometry}
            borderGeometry={borderGeometry}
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

  const count = PROJECTS.length;

  // Unclamped infinite mouse wheel + keyboard navigation
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (isModalOpen) return;
      e.preventDefault();
      void soundEngine.resume();
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      targetScrollRef.current += delta * 0.0022;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isModalOpen) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        void soundEngine.resume();
        targetScrollRef.current = Math.round(targetScrollRef.current) + 1;
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        void soundEngine.resume();
        targetScrollRef.current = Math.round(targetScrollRef.current) - 1;
      } else if (e.key === 'Enter') {
        void soundEngine.resume();
        const active = PROJECTS[getWrappedIndex(currentScrollRef.current, count)];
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
  }, [isModalOpen, onSelectProject, count]);

  // Unclamped infinite pointer drag physics
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isModalOpen) return;
    void soundEngine.resume();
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

    const dominantDelta = Math.abs(dy) >= Math.abs(dx) ? -dy : -dx;
    targetScrollRef.current += dominantDelta * 0.0045;
  };

  const handlePointerUp = () => {
    dragStateRef.current.isDragging = false;
    setIsDraggingUI(false);
  };

  const rotateShortestToIndex = (index: number) => {
    const shortestDelta = getWrappedOffset(index, currentScrollRef.current, count);
    targetScrollRef.current = currentScrollRef.current + shortestDelta;
  };

  const handleCardClick = (index: number) => {
    if (dragStateRef.current.movedDistance > 10) return;

    const distanceFromFront = Math.abs(getWrappedOffset(index, currentScrollRef.current, count));
    if (distanceFromFront < 0.35 || index === activeIndex) {
      const project = PROJECTS[index];
      if (project.openLiveOnCardClick && project.liveUrl) {
        void soundEngine.resume();
        soundEngine.playSelectSwell();
        window.open(project.liveUrl, '_blank', 'noopener,noreferrer');
      } else {
        onSelectProject(project);
      }
    } else {
      rotateShortestToIndex(index);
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
      className={`relative h-screen w-screen overflow-hidden bg-transparent select-none touch-none ${
        hoveredIndex !== null ? 'cursor-pointer' : isDraggingUI ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Full-Viewport Interactive 3D Curved Cylindrical Helix */}
      <Canvas
        camera={{ position: [0, 0, 7.5], fov: 45 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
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
          </button>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            {displayProject.openLiveOnCardClick && displayProject.liveUrl && (
              <a
                href={displayProject.liveUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  void soundEngine.resume();
                  soundEngine.playSelectSwell();
                }}
                onMouseEnter={() => soundEngine.playHoverBlip()}
                className="group inline-flex items-center gap-1.5 rounded-full border border-[#21ffc0]/60 bg-[#21ffc0]/10 px-3.5 py-1 text-[13px] font-medium lowercase text-[#21ffc0] transition-all hover:bg-[#21ffc0] hover:text-[#0a0a0a]"
              >
                <span>
                  {displayProject.liveUrl.startsWith('/')
                    ? 'launch live sandbox'
                    : `visit ${displayProject.liveUrl.replace(/^https?:\/\//, '')}`}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            )}

            <button
              type="button"
              onClick={() => onSelectProject(displayProject)}
              onMouseEnter={() => soundEngine.playHoverBlip()}
              className="group inline-flex items-center gap-2 text-[14px] text-[#fafafa]/70 hover:text-[#21ffc0] transition-colors lowercase cursor-pointer"
            >
              <span>open case study</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>

        {/* Bottom-Right Infinite Helix Stepper */}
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
                    void soundEngine.resume();
                    rotateShortestToIndex(i);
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
              {PROJECTS[activeIndex]?.index ?? '01'} / 0{count}
            </span>
            <span className="hidden sm:inline text-[#fafafa]/30">|</span>
            <span className="hidden sm:inline font-sans lowercase">
              infinite loop • scroll or drag
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
