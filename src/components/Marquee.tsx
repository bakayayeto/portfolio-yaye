import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const MARQUEE_PHRASE = 'computer science • software engineering • systems & creative dev • 2026 •';

export function Marquee() {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!trackRef.current) return;

    const ctx = gsap.context(() => {
      gsap.to(trackRef.current, {
        xPercent: -50,
        duration: 28,
        ease: 'none',
        repeat: -1,
      });
    }, containerRef);

    return () => ctx.revert();
  }, []);

  const repeatedItems = Array.from({ length: 6 }, (_, i) => i);

  return (
    <div
      ref={containerRef}
      className="fixed top-16 left-0 right-0 z-20 overflow-hidden border-b border-[rgba(250,250,250,0.2)] bg-[#0a0a0a]/80 backdrop-blur-sm select-none pointer-events-none"
      aria-hidden="true"
    >
      <div ref={trackRef} className="flex w-max items-center py-2 will-change-transform">
        {/* Track Half A */}
        <div className="flex shrink-0 items-center">
          {repeatedItems.map((idx) => (
            <span
              key={`a-${idx}`}
              className="mx-4 text-[13px] font-medium tracking-[0.04em] lowercase text-[#fafafa]/65 whitespace-nowrap"
            >
              {MARQUEE_PHRASE}
            </span>
          ))}
        </div>
        {/* Track Half B (Exact clone for seamless -50% GSAP loop) */}
        <div className="flex shrink-0 items-center">
          {repeatedItems.map((idx) => (
            <span
              key={`b-${idx}`}
              className="mx-4 text-[13px] font-medium tracking-[0.04em] lowercase text-[#fafafa]/65 whitespace-nowrap"
            >
              {MARQUEE_PHRASE}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
