import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowUpRight, Check, Copy, X } from 'lucide-react';
import { soundEngine } from '../audio/spiralSoundEngine';
import type { InfoModalTab } from './Header';

interface AboutContactModalProps {
  activeTab: InfoModalTab;
  onChangeTab: (tab: InfoModalTab) => void;
  onClose: () => void;
}

const CONTACT_EMAIL = 'torcelinoariel0412@gmail.com';

const SKILL_CATEGORIES: Array<{ label: string; items: string[] }> = [
  {
    label: 'Languages',
    items: ['Rust', 'TypeScript', 'C / C++20', 'Go', 'Python', 'SQL', 'GLSL'],
  },
  {
    label: 'Systems & Backend',
    items: ['Tauri v2', 'Linux eBPF / XDP', 'gRPC & Raft', 'LLVM IR', 'WebAssembly', 'Node.js'],
  },
  {
    label: 'Frontend & Graphics',
    items: ['React 19', 'Three.js / R3F', 'WebGL', 'Web Audio API', 'GSAP', 'Tailwind CSS'],
  },
  {
    label: 'Tools',
    items: ['Git', 'Docker', 'CMake', 'PyTorch / ONNX', 'Vite', 'Linux'],
  },
];

const SOCIAL_LINKS = [
  { label: 'github', handle: '@bakayayeto', href: 'https://github.com/bakayayeto' },
  {
    label: 'facebook',
    handle: 'ariel.torcelino.69',
    href: 'https://www.facebook.com/ariel.torcelino.69',
  },
  {
    label: 'instagram',
    handle: '@yayayayieee_t',
    href: 'https://www.instagram.com/yayayayieee_t/',
  },
  {
    label: 'gmail',
    handle: 'torcelinoariel0412@gmail.com',
    href: 'mailto:torcelinoariel0412@gmail.com',
  },
];

export function AboutContactModal({
  activeTab,
  onChangeTab,
  onClose,
}: AboutContactModalProps) {
  const [copied, setCopied] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!activeTab) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeTab, onClose]);

  useEffect(() => {
    if (!activeTab || !overlayRef.current || !cardRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.25, ease: 'power2.out' }
      );
      gsap.fromTo(
        cardRef.current,
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, ease: 'power3.out' }
      );
    });

    return () => ctx.revert();
  }, [activeTab]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!activeTab) return null;

  const handleCopyEmail = async () => {
    void soundEngine.resume();
    soundEngine.playSelectSwell();
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = CONTACT_EMAIL;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
    }, 2200);
  };

  return (
    <div
      ref={overlayRef}
      onClick={onClose}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0a0a0a]/85 backdrop-blur-xl p-4 sm:p-6 md:p-10"
      role="dialog"
      aria-modal="true"
      aria-label={activeTab === 'about' ? 'About' : 'Contact'}
    >
      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[rgba(250,250,250,0.2)] bg-[#0a0a0a] shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-[rgba(250,250,250,0.2)] px-6 py-4 bg-[#171717]/60">
          <div className="flex items-center gap-2 rounded-full border border-[rgba(250,250,250,0.2)] bg-[#0a0a0a] p-1">
            <button
              type="button"
              onClick={() => {
                void soundEngine.resume();
                soundEngine.playHoverBlip();
                onChangeTab('about');
              }}
              className={`rounded-full px-4 py-1 text-[13px] font-medium lowercase transition-colors cursor-pointer ${
                activeTab === 'about'
                  ? 'bg-[#21ffc0] text-[#0a0a0a]'
                  : 'text-[#fafafa]/70 hover:text-[#fafafa]'
              }`}
            >
              about
            </button>
            <button
              type="button"
              onClick={() => {
                void soundEngine.resume();
                soundEngine.playHoverBlip();
                onChangeTab('contact');
              }}
              className={`rounded-full px-4 py-1 text-[13px] font-medium lowercase transition-colors cursor-pointer ${
                activeTab === 'contact'
                  ? 'bg-[#21ffc0] text-[#0a0a0a]'
                  : 'text-[#fafafa]/70 hover:text-[#fafafa]'
              }`}
            >
              contact
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              void soundEngine.resume();
              soundEngine.playHoverBlip();
              onClose();
            }}
            aria-label="Close overlay"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(250,250,250,0.2)] bg-[#171717] text-[#fafafa] transition-colors hover:border-[#21ffc0] hover:text-[#21ffc0] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 sm:p-8 md:p-10">
          {activeTab === 'about' ? (
            <div className="space-y-8">
              <div>
                <p className="mb-2 text-[12px] font-mono uppercase tracking-wider text-[#21ffc0]">
                  computer science student &amp; software engineer
                </p>
                <h2 className="display-heading font-semibold text-[#fafafa] mb-5">
                  from kernel hooks to 3d interfaces
                </h2>
                <p className="text-[16px] leading-[1.75] text-[#fafafa]/80">
                  Computer Science student focused on systems programming, full-stack software
                  engineering, algorithms, and high-craft interactive interfaces. I enjoy building
                  close to the metal—writing Rust desktop utilities, compilers, distributed
                  consensus engines, and eBPF packet filters—and pairing them with fluid WebGL and
                  audio-reactive web experiences.
                </p>
              </div>

              {/* Categorized Technical Skills */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-[rgba(250,250,250,0.2)] pt-8">
                {SKILL_CATEGORIES.map((group) => (
                  <div
                    key={group.label}
                    className="rounded-xl border border-[rgba(250,250,250,0.16)] bg-[#171717]/45 p-4"
                  >
                    <h3 className="mb-3 text-[12px] font-mono uppercase tracking-wider text-[#21ffc0]">
                      {group.label}
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {group.items.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-[rgba(250,250,250,0.2)] bg-[#0a0a0a] px-3 py-1 text-[12.5px] text-[#fafafa]/85"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#21ffc0]/40 bg-[#21ffc0]/10 px-3 py-1 text-[12px] font-mono text-[#21ffc0]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#21ffc0]" />
                  <span>open to swe internships &amp; 2026 engineering roles</span>
                </div>
                <h2 className="display-heading font-semibold text-[#fafafa] mb-4">
                  let&apos;s build something fast &amp; resilient
                </h2>
                <p className="text-[16px] leading-relaxed text-[#fafafa]/75">
                  Reach out for software engineering internships, systems or full-stack
                  collaborations, or open-source tooling projects.
                </p>
              </div>

              {/* One-Click Copy Email Box */}
              <div className="relative rounded-2xl border border-[rgba(250,250,250,0.2)] bg-[#171717] p-5 sm:p-6">
                <div className="mb-2 text-[12px] font-mono uppercase tracking-wider text-[#fafafa]/45">
                  direct email
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="text-[16px] sm:text-[20px] font-semibold tracking-[-0.02em] text-[#fafafa] hover:text-[#21ffc0] transition-colors break-words"
                  >
                    {CONTACT_EMAIL}
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    onMouseEnter={() => soundEngine.playHoverBlip()}
                    className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-semibold lowercase transition-all duration-200 cursor-pointer ${
                      copied
                        ? 'bg-[#21ffc0] text-[#0a0a0a] shadow-[0_0_20px_rgba(33,255,192,0.35)]'
                        : 'border border-[rgba(250,250,250,0.25)] bg-[#0a0a0a] text-[#fafafa] hover:border-[#21ffc0] hover:text-[#21ffc0]'
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>copy email</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Social Links */}
              <div className="border-t border-[rgba(250,250,250,0.2)] pt-6">
                <h3 className="mb-4 text-[12px] font-mono uppercase tracking-wider text-[#fafafa]/45">
                  channels
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SOCIAL_LINKS.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target={social.href.startsWith('mailto:') ? undefined : '_blank'}
                      rel={social.href.startsWith('mailto:') ? undefined : 'noreferrer'}
                      onMouseEnter={() => soundEngine.playHoverBlip()}
                      className="group flex items-center justify-between rounded-xl border border-[rgba(250,250,250,0.2)] bg-[#171717]/50 px-4 py-3.5 transition-colors hover:border-[#21ffc0] hover:bg-[#171717]"
                    >
                      <div>
                        <div className="text-[14px] font-medium lowercase text-[#fafafa] group-hover:text-[#21ffc0] transition-colors">
                          {social.label}
                        </div>
                        <div className="text-[12px] font-mono text-[#fafafa]/50">
                          {social.handle}
                        </div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-[#fafafa]/45 group-hover:text-[#21ffc0] transition-colors" />
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Floating #21ffc0 "copied" Toast */}
        <div
          aria-live="polite"
          className={`pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#21ffc0] px-5 py-2 text-[14px] font-semibold lowercase text-[#0a0a0a] shadow-[0_12px_32px_rgba(33,255,192,0.35)] transition-all duration-200 ${
            copied ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
          }`}
        >
          <Check className="h-4 w-4" />
          <span>copied</span>
        </div>
      </div>
    </div>
  );
}
