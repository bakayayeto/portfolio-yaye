import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowUpRight } from 'lucide-react';
import { PROJECTS, type ProjectItem } from '../data/projects';
import { soundEngine } from '../audio/spiralSoundEngine';

interface ListViewProps {
  onSelectProject: (project: ProjectItem) => void;
}

const PREVIEW_W = 320;
const PREVIEW_H = 200;

export function ListView({ onSelectProject }: ListViewProps) {
  const [hoveredProject, setHoveredProject] = useState<ProjectItem | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const xToRef = useRef<gsap.QuickToFunc | null>(null);
  const yToRef = useRef<gsap.QuickToFunc | null>(null);

  useEffect(() => {
    if (!previewRef.current) return;

    xToRef.current = gsap.quickTo(previewRef.current, 'x', {
      duration: 0.35,
      ease: 'power3.out',
    });
    yToRef.current = gsap.quickTo(previewRef.current, 'y', {
      duration: 0.35,
      ease: 'power3.out',
    });

    const handleMouseMove = (e: MouseEvent) => {
      if (!xToRef.current || !yToRef.current) return;

      const offsetX = 28;
      const offsetY = -PREVIEW_H * 0.5;
      const maxX = window.innerWidth - PREVIEW_W - 24;
      const maxY = window.innerHeight - PREVIEW_H - 24;

      const clampedX = Math.max(24, Math.min(e.clientX + offsetX, maxX));
      const clampedY = Math.max(108, Math.min(e.clientY + offsetY, maxY));

      xToRef.current(clampedX);
      yToRef.current(clampedY);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  const handleRowEnter = (project: ProjectItem, e: React.MouseEvent) => {
    void soundEngine.resume();
    soundEngine.playHoverBlip();
    setHoveredProject(project);

    if (previewRef.current) {
      const offsetX = 28;
      const offsetY = -PREVIEW_H * 0.5;
      const maxX = window.innerWidth - PREVIEW_W - 24;
      const maxY = window.innerHeight - PREVIEW_H - 24;
      const clampedX = Math.max(24, Math.min(e.clientX + offsetX, maxX));
      const clampedY = Math.max(108, Math.min(e.clientY + offsetY, maxY));

      if (!hoveredProject) {
        gsap.set(previewRef.current, { x: clampedX, y: clampedY });
      } else {
        xToRef.current?.(clampedX);
        yToRef.current?.(clampedY);
      }
    }
  };

  return (
    <section
      className="relative min-h-screen w-full bg-transparent pt-32 pb-24 px-5 sm:px-8 md:px-12"
      aria-label="Editorial project list"
    >
      {/* Floating Cursor-Following Media Preview (Desktop) */}
      <div
        ref={previewRef}
        className={`pointer-events-none fixed top-0 left-0 z-30 hidden md:block h-[200px] w-[320px] overflow-hidden rounded-xl border border-[#21ffc0]/50 bg-[#171717] shadow-[0_24px_60px_rgba(0,0,0,0.75)] transition-opacity duration-200 ${
          hoveredProject ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
        style={{ willChange: 'transform, opacity' }}
        aria-hidden="true"
      >
        {hoveredProject && (
          <div className="relative h-full w-full">
            <img
              src={hoveredProject.coverImage}
              alt={hoveredProject.title}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a]/80 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-[12px] font-mono text-[#fafafa]">
              <span className="text-[#21ffc0]">[{hoveredProject.index}]</span>
              <span className="lowercase font-sans text-[#fafafa]/85">
                {hoveredProject.category}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Editorial Index Header */}
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[rgba(250,250,250,0.2)]">
          <div>
            <p className="text-[13px] font-mono text-[#21ffc0] mb-2">index / 01 — 0{PROJECTS.length}</p>
            <h1 className="display-heading font-semibold text-[#fafafa]">selected works</h1>
          </div>
          <p className="max-w-sm text-[15px] leading-relaxed text-[#fafafa]/65 lowercase">
            systems programming, compilers, distributed infrastructure, computer vision, and
            interactive webgl engineering.
          </p>
        </div>

        {/* Column Legend */}
        <div className="hidden md:grid grid-cols-12 items-center pb-3 text-[12px] font-mono uppercase tracking-wider text-[#fafafa]/45 border-b border-[rgba(250,250,250,0.2)]">
          <div className="col-span-1">no.</div>
          <div className="col-span-6">project</div>
          <div className="col-span-4">category / role</div>
          <div className="col-span-1 text-right">year</div>
        </div>

        {/* Project Rows */}
        <ul
          className="divide-y divide-[rgba(250,250,250,0.2)] border-b border-[rgba(250,250,250,0.2)]"
          onMouseLeave={() => setHoveredProject(null)}
        >
          {PROJECTS.map((project) => {
            const isHovered = hoveredProject?.id === project.id;
            return (
              <li key={project.id}>
                <button
                  type="button"
                  onMouseEnter={(e) => handleRowEnter(project, e)}
                  onClick={() => onSelectProject(project)}
                  className="group w-full py-6 md:py-7 text-left transition-colors duration-200 hover:bg-[#171717]/40 cursor-pointer"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 items-baseline gap-2 md:gap-4 px-1 md:px-2">
                    {/* Index */}
                    <div className="md:col-span-1 font-mono text-[14px] text-[#fafafa]/55 transition-colors group-hover:text-[#21ffc0]">
                      [{project.index}]
                    </div>

                    {/* Large Lowercase Title */}
                    <div className="md:col-span-6 flex items-center gap-3">
                      <span
                        className={`font-semibold tracking-[-0.04em] lowercase leading-[1.02] transition-all duration-200 ${
                          isHovered ? 'text-[#21ffc0] translate-x-1.5' : 'text-[#fafafa]'
                        }`}
                        style={{ fontSize: 'clamp(1.75rem, 3.6vw, 3.35rem)' }}
                      >
                        {project.title}
                      </span>
                      <ArrowUpRight
                        className={`h-5 w-5 shrink-0 transition-all duration-200 ${
                          isHovered
                            ? 'text-[#21ffc0] opacity-100 translate-x-1 -translate-y-0.5'
                            : 'text-[#fafafa]/30 opacity-0 group-hover:opacity-100'
                        }`}
                      />
                    </div>

                    {/* Category / Role */}
                    <div className="md:col-span-4 text-[14px] sm:text-[15px] text-[#fafafa]/65 lowercase">
                      <span className="text-[#fafafa]/85">{project.category}</span>
                      <span className="mx-2 text-[#fafafa]/30">/</span>
                      <span>{project.role}</span>
                    </div>

                    {/* Year */}
                    <div className="md:col-span-1 md:text-right font-mono text-[14px] text-[#fafafa]/55 group-hover:text-[#fafafa]">
                      {project.year}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
