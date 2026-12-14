// components/showcase/v2/SignalBanner.tsx
// A full-width green band with a moving line of what Jellyhook reads from a visit (2026-12-13). Every item is already
// said elsewhere on the home page (pages, headings, time, scroll, form fields, previous visits, intent markers, Slack).
// GSAP: an endless horizontal loop (the row is drawn twice, so it wraps without a seam) that speeds up with scrolling and
// turns around when the reader scrolls back up, then eases back to its calm speed.
// prefers-reduced-motion: the band stands still.
"use client";

import * as React from "react";
import gsap from "gsap";

const ITEMS = ["Pages visited", "Headings reached", "Time on each page", "Scroll depth", "Time per form field", "Forms started, never sent", "Previous visits", "Intent markers", "Slack alerts"];

function Spark() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[#b7f5c9]">
      <path d="M12 0 L14.2 9.8 L24 12 L14.2 14.2 L12 24 L9.8 14.2 L0 12 L9.8 9.8 Z" fill="currentColor" />
    </svg>
  );
}

export function SignalBanner() {
  const track = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = track.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // one loop = one copy of the row; xPercent -50 of a track holding two copies
    const loop = gsap.to(el, { xPercent: -50, duration: 38, ease: "none", repeat: -1 });
    let lastY = window.scrollY;
    const onScroll = () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      if (dy === 0) return;
      const push = Math.min(6, 1 + Math.abs(dy) / 18) * (dy > 0 ? 1 : -1);
      gsap.to(loop, { timeScale: push, duration: 0.25, overwrite: true });
      gsap.to(loop, { timeScale: dy > 0 ? 1 : -1, duration: 1.2, delay: 0.25, ease: "power2.out" });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      loop.kill();
    };
  }, []);

  const row = (copy: number) =>
    ITEMS.map((t) => (
      <span key={`${copy}-${t}`} className="flex shrink-0 items-center gap-6 pr-6">
        <span className="v2-serif whitespace-nowrap text-[clamp(1.5rem,2.6vw,2.4rem)] leading-none">{t}</span>
        <Spark />
      </span>
    ));

  return (
    <section aria-label="What Jellyhook reads from a visit" className="relative overflow-hidden border-y-[6px] border-[var(--ink)] bg-[var(--spot)] py-6 text-white">
      <div ref={track} className="flex w-max will-change-transform">
        <div className="flex">{row(0)}</div>
        <div aria-hidden className="flex">
          {row(1)}
        </div>
      </div>
    </section>
  );
}
