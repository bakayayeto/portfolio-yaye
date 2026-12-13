import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/spiralSoundEngine';

interface EntryGateProps {
  onEntered: () => void;
}

export function EntryGate({ onEntered }: EntryGateProps) {
  const [progress, setProgress] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  const curtainRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const counter = { value: 0 };
    const ctx = gsap.context(() => {
      gsap.to(counter, {
        value: 100,
        duration: 1.15,
        ease: 'power2.inOut',
        onUpdate: () => {
          setProgress(Math.round(counter.value));
        },
        onComplete: () => {
          setProgress(100);
          setIsReady(true);
        },
      });
    }, curtainRef);

    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!isReady || !controlsRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        controlsRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' }
      );
    }, controlsRef);
    return () => ctx.revert();
  }, [isReady]);

  const handleEnter = (withSound: boolean) => {
    if (isExiting) return;
    setIsExiting(true);

    soundEngine.unlock(withSound);

    if (curtainRef.current) {
      gsap.to(curtainRef.current, {
        yPercent: -100,
        duration: 0.85,
        ease: 'power4.inOut',
        onComplete: () => {
          onEntered();
        },
      });
    } else {
      onEntered();
    }
  };

  const formattedProgress = progress < 10 ? `0${progress}` : `${progress}`;

  return (
    <div
      ref={curtainRef}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#fafafa] text-[#0a0a0a] px-6 py-6 md:px-10 md:py-8 select-none"
      aria-label="Portfolio entry gate"
    >
      {/* Top Hairline Bar */}
      <div className="flex items-center justify-between border-b border-[#0a0a0a]/15 pb-4 text-[14px] tracking-tight">
        <span className="font-semibold lowercase">cs portfolio • 2026</span>
        <span className="text-[#0a0a0a]/60 lowercase hidden sm:inline">
          computer science • systems &amp; software engineering
        </span>
        <span className="font-mono text-[13px] text-[#0a0a0a]/60">
          {isReady ? 'ready' : 'initializing'}
        </span>
      </div>

      {/* Center Stage: Counter & Action Buttons */}
      <div className="flex flex-col items-center justify-center text-center my-auto py-8">
        <div className="relative flex flex-col items-center">
          <span className="text-[13px] uppercase tracking-[0.18em] text-[#0a0a0a]/50 mb-4">
            spatial audio archive
          </span>
          <div
            className="font-semibold tabular-nums tracking-[-0.06em] leading-none"
            style={{ fontSize: 'clamp(4.5rem, 15vw, 11rem)' }}
          >
            {formattedProgress}
          </div>

          {/* Minimal Progress Hairline */}
          <div className="mt-6 h-[1px] w-48 sm:w-64 bg-[#0a0a0a]/15 overflow-hidden">
            <div
              className="h-full bg-[#0a0a0a] transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Entry Choices */}
        <div
          ref={controlsRef}
          className={`mt-12 flex flex-col sm:flex-row items-center gap-3.5 transition-opacity ${
            isReady ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={() => handleEnter(true)}
            disabled={isExiting}
            className="group relative inline-flex items-center gap-3 rounded-full bg-[#0a0a0a] px-7 py-3.5 text-[15px] font-medium lowercase text-[#fafafa] transition-all duration-200 hover:bg-[#171717] hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <span className="h-2 w-2 rounded-full bg-[#21ffc0] shadow-[0_0_10px_#21ffc0]" />
            <Volume2 className="h-4 w-4 text-[#21ffc0]" />
            <span>enter with sound</span>
          </button>

          <button
            type="button"
            onClick={() => handleEnter(false)}
            disabled={isExiting}
            className="inline-flex items-center gap-2.5 rounded-full border border-[#0a0a0a]/25 bg-transparent px-7 py-3.5 text-[15px] font-medium lowercase text-[#0a0a0a] transition-all duration-200 hover:border-[#0a0a0a] hover:bg-[#0a0a0a]/5 active:scale-[0.98] cursor-pointer"
          >
            <VolumeX className="h-4 w-4 text-[#0a0a0a]/60" />
            <span>enter without sound</span>
          </button>
        </div>
      </div>

      {/* Bottom Editorial Note */}
      <div className="flex items-center justify-between border-t border-[#0a0a0a]/15 pt-4 text-[13px] text-[#0a0a0a]/60 lowercase">
        <span>web audio api • procedural synthesis</span>
        <span>infinite 3d helix • scroll / drag</span>
      </div>
    </div>
  );
}
