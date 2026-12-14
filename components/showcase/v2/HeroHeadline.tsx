// components/showcase/v2/HeroHeadline.tsx
// The home page's h1 with its entrance (2026-12-13, founder: "more engaging, more animations"). GSAP: the words rise in
// one after another, the green word lands last, then a hand-drawn green stroke draws itself under it and keeps a slow
// shimmer. The text is in the server HTML as plain words (search engines and screen readers read one sentence).
// prefers-reduced-motion: everything is shown at once, the stroke already drawn.
"use client";

import * as React from "react";
import gsap from "gsap";

const LEAD = ["Stop", "treating", "every", "lead", "like", "a"];

export function HeroHeadline({ className }: { className?: string }) {
  const root = React.useRef<HTMLHeadingElement>(null);

  React.useLayoutEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
      tl.from("[data-w]", { yPercent: 110, opacity: 0, rotate: 4, duration: 0.9, stagger: 0.07 })
        .from("[data-hot] [data-c]", { yPercent: 120, opacity: 0, duration: 0.7, stagger: 0.035, ease: "back.out(2.2)" }, "-=0.45")
        .from("[data-stroke]", { strokeDashoffset: 420, duration: 1.1, ease: "power2.inOut" }, "-=0.2")
        .to("[data-stroke]", { opacity: 0.55, duration: 1.6, yoyo: true, repeat: -1, ease: "sine.inOut" });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <h1 ref={root} className={className} aria-label="Stop treating every lead like a stranger.">
      {LEAD.map((w) => (
        <React.Fragment key={w}>
          {/* each word clips its own rise, so it comes up from a baseline instead of floating in */}
          <span aria-hidden className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <span data-w className="inline-block">
              {w}
            </span>
          </span>{" "}
        </React.Fragment>
      ))}
      <span aria-hidden data-hot className="relative inline-block whitespace-nowrap text-[var(--spot)]">
        {"stranger".split("").map((c, i) => (
          <span key={i} data-c className="inline-block">
            {c}
          </span>
        ))}
        <svg viewBox="0 0 400 24" preserveAspectRatio="none" className="pointer-events-none absolute -bottom-[0.24em] left-0 h-[0.2em] w-full overflow-visible">
          <path
            data-stroke
            d="M4 16 C 70 6, 140 22, 210 12 S 330 4, 396 14"
            fill="none"
            stroke="var(--spot)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray="420"
            strokeDashoffset="0"
          />
        </svg>
      </span>
      <span aria-hidden>.</span>
    </h1>
  );
}
