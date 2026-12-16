import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowRight, ArrowUpRight, Download, Github, X } from 'lucide-react';
import { PROJECTS, type ProjectItem } from '../data/projects';
import { soundEngine } from '../audio/spiralSoundEngine';

interface ProjectDetailDrawerProps {
  project: ProjectItem | null;
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
}

export function ProjectDetailDrawer({
  project,
  onClose,
  onSelectProject,
}: ProjectDetailDrawerProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!project) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, onClose]);

  useEffect(() => {
    if (!project || !panelRef.current || !overlayRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.3, ease: 'power2.out' }
      );
      gsap.fromTo(
        panelRef.current,
        { y: 36, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }
      );
    });

    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }

    return () => ctx.revert();
  }, [project]);

  if (!project) return null;

  const currentIdx = PROJECTS.findIndex((p) => p.id === project.id);
  const nextProject = PROJECTS[(currentIdx + 1) % PROJECTS.length];

  const handleClose = () => {
    soundEngine.playHoverBlip();
    onClose();
  };

  const handleNext = () => {
    onSelectProject(nextProject);
  };

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-40 flex flex-col bg-[#0a0a0a]/92 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-label={`Case study: ${project.title}`}
    >
      {/* Top Sticky Drawer Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[rgba(250,250,250,0.2)] px-5 sm:px-8 md:px-12 bg-[#0a0a0a]/80">
        <div className="flex items-center gap-3 text-[13px] font-mono">
          <span className="text-[#21ffc0]">[{project.index}]</span>
          <span className="text-[#fafafa]/40">/</span>
          <span className="font-sans lowercase text-[#fafafa]/80">{project.category}</span>
        </div>

        <button
          type="button"
          onClick={handleClose}
          onMouseEnter={() => soundEngine.playHoverBlip()}
          className="inline-flex items-center gap-2 rounded-full border border-[rgba(250,250,250,0.2)] bg-[#171717] px-4 py-1.5 text-[13px] lowercase text-[#fafafa] transition-colors hover:border-[#21ffc0] hover:text-[#21ffc0] cursor-pointer"
        >
          <span>close</span>
          <span className="hidden sm:inline font-mono text-[11px] text-[#fafafa]/45">[esc]</span>
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Scrollable Case Study Content */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto">
        <article
          ref={panelRef}
          className="mx-auto max-w-5xl px-5 sm:px-8 md:px-12 py-10 md:py-16"
        >
          {/* Title & Lead Summary */}
          <div className="mb-10">
            <h2 className="display-heading font-semibold text-[#fafafa] mb-5">{project.title}</h2>
            <p className="max-w-3xl text-[17px] sm:text-[19px] leading-relaxed text-[#fafafa]/75">
              {project.summary}
            </p>
          </div>

          {/* Hero Media Container */}
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noreferrer"
            onMouseEnter={() => soundEngine.playHoverBlip()}
            className="group relative mb-12 block overflow-hidden rounded-2xl border border-[rgba(250,250,250,0.2)] bg-[#171717] aspect-[16/9] transition-colors hover:border-[#21ffc0]"
          >
            {project.videoLoop ? (
              <video
                src={project.videoLoop}
                poster={project.coverImage}
                autoPlay
                loop
                muted
                playsInline
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src={project.coverImage}
                alt={project.title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.015]"
              />
            )}
          </a>

          {/* Year / Role / Client Metadata Grid */}
          <div className="mb-12 grid grid-cols-1 sm:grid-cols-3 border-y border-[rgba(250,250,250,0.2)] divide-y sm:divide-y-0 sm:divide-x divide-[rgba(250,250,250,0.2)]">
            <div className="py-5 sm:pr-6">
              <div className="mb-1.5 text-[12px] font-mono uppercase tracking-wider text-[#fafafa]/45">
                year
              </div>
              <div className="text-[16px] font-medium text-[#fafafa]">{project.year}</div>
            </div>
            <div className="py-5 sm:px-6">
              <div className="mb-1.5 text-[12px] font-mono uppercase tracking-wider text-[#fafafa]/45">
                role
              </div>
              <div className="text-[16px] font-medium lowercase text-[#fafafa]">{project.role}</div>
            </div>
            <div className="py-5 sm:pl-6">
              <div className="mb-1.5 text-[12px] font-mono uppercase tracking-wider text-[#fafafa]/45">
                client
              </div>
              <div className="text-[16px] font-medium lowercase text-[#fafafa]">
                {project.client}
              </div>
            </div>
          </div>

          {/* Tech Stack + Narrative */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-14">
            <div className="lg:col-span-4">
              <h3 className="mb-4 text-[12px] font-mono uppercase tracking-wider text-[#fafafa]/45">
                tech stack
              </h3>
              <div className="flex flex-wrap gap-2">
                {project.tech_stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full border border-[rgba(250,250,250,0.2)] bg-[#171717] px-3.5 py-1.5 text-[13px] text-[#fafafa]/85 transition-colors hover:border-[#21ffc0]/60 hover:text-[#21ffc0]"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              {/* Action Links */}
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noreferrer"
                  onMouseEnter={() => soundEngine.playHoverBlip()}
                  className="inline-flex items-center gap-2 rounded-full bg-[#21ffc0] px-5 py-2.5 text-[14px] font-semibold lowercase text-[#0a0a0a] transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>live demo</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  onMouseEnter={() => soundEngine.playHoverBlip()}
                  className="inline-flex items-center gap-2 rounded-full border border-[rgba(250,250,250,0.2)] bg-[#171717] px-5 py-2.5 text-[14px] font-medium lowercase text-[#fafafa] transition-colors hover:border-[#21ffc0] hover:text-[#21ffc0]"
                >
                  <Github className="h-4 w-4" />
                  <span>github</span>
                </a>
                {project.downloadUrl && (
                  <a
                    href={project.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    onMouseEnter={() => soundEngine.playHoverBlip()}
                    className="inline-flex items-center gap-2 rounded-full border border-[#21ffc0]/40 bg-[#21ffc0]/10 px-5 py-2.5 text-[14px] font-medium lowercase text-[#21ffc0] transition-colors hover:bg-[#21ffc0]/20"
                  >
                    <Download className="h-4 w-4" />
                    <span>{project.downloadLabel ?? 'download installer (.exe)'}</span>
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-5">
              <h3 className="text-[12px] font-mono uppercase tracking-wider text-[#fafafa]/45">
                overview &amp; architecture
              </h3>
              {project.description.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-[16px] leading-[1.75] text-[#fafafa]/80"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </div>

          {/* Bottom Next Project Trigger */}
          <div className="border-t border-[rgba(250,250,250,0.2)] pt-10">
            <button
              type="button"
              onClick={handleNext}
              onMouseEnter={() => soundEngine.playHoverBlip()}
              className="group flex w-full flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[rgba(250,250,250,0.2)] bg-[#171717]/60 px-6 py-7 text-left transition-all duration-200 hover:border-[#21ffc0] hover:bg-[#171717] cursor-pointer"
            >
              <div>
                <div className="mb-1.5 text-[12px] font-mono text-[#fafafa]/50">
                  up next • [{nextProject.index}]
                </div>
                <div className="text-[24px] sm:text-[32px] font-semibold tracking-[-0.03em] lowercase text-[#fafafa] transition-colors group-hover:text-[#21ffc0]">
                  {nextProject.title}
                </div>
              </div>

              <div className="inline-flex items-center gap-2 text-[15px] font-medium lowercase text-[#21ffc0]">
                <span>next project →</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </div>
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
