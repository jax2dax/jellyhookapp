// components/showcase/v2/WaveBackground.tsx
// The home page's background water (founder's choice, 2026-12-13): one fixed layer behind the whole page, three very
// pale green waves low on the screen. They drift slowly on their own and swell a little while the page is scrolled,
// then settle. GSAP drives one shared clock (gsap.ticker) and the swell (a tween toward the scroll speed).
//
// Kept quiet on purpose: fills are the page green (--spot, #0f7a3d) at 5 to 9.5% (raised from 3 to 5.5% on 2026-12-13: "it looks dead"), and the layer fades out toward the bottom of the
// screen (mask), so only the crests read and no solid band forms under the content. so text above stays as readable as on
// plain white. It sits under every section (app/page.tsx makes .v2 an isolated stack and this layer -z-10); sections
// with their own background (the dark "try it" block, the pale panel) simply cover it.
//
// Motion rules: prefers-reduced-motion draws the waves once and never moves them; the ticker stops while the tab is
// hidden (requestAnimationFrame does that by itself); the layer never takes clicks. The cover art's own waves
// (CoverArt.tsx) are left as they are.
"use client";

import * as React from "react";
import gsap from "gsap";

const W = 1440; // viewBox width; the SVG stretches to the screen
const H = 320; // viewBox height
const STEPS = 36;
// crests fully drawn, the water under them fading away toward the bottom edge
const FADE = "linear-gradient(to bottom, #000 0%, #000 45%, transparent 100%)"; // points per wave: smooth enough, cheap to rebuild every frame

// back to front: lighter and slower at the back, a touch stronger at the front
const WAVES = [
  { base: 120, amp: 26, len: 1.15, speed: 0.11, phase: 0.0, alpha: 0.05 },
  { base: 168, amp: 22, len: 0.85, speed: -0.15, phase: 1.7, alpha: 0.07 },
  { base: 214, amp: 18, len: 1.45, speed: 0.19, phase: 3.1, alpha: 0.095 },
];

/** The outline of one wave at time t (seconds), with the swell (0 calm .. 1 full) added to its height. */
function wavePath(w: (typeof WAVES)[number], t: number, swell: number): string {
  const amp = w.amp * (1 + swell * 0.9);
  let d = `M0 ${H}`;
  for (let i = 0; i <= STEPS; i++) {
    const x = (i / STEPS) * W;
    const k = (x / W) * Math.PI * 2 * w.len;
    // two sines at different lengths, so the crest shape changes instead of sliding as one fixed curve
    const y = w.base + Math.sin(k + t * w.speed * Math.PI * 2 + w.phase) * amp + Math.sin(k * 2.3 - t * w.speed * 3.1 + w.phase) * amp * 0.28;
    d += " L" + x.toFixed(1) + " " + y.toFixed(1);
  }
  return d + ` L${W} ${H} Z`;
}

const SPARKS = 16; // small green dots that rise out of the water and fade, each on its own loop

export function WaveBackground() {
  const paths = React.useRef<(SVGPathElement | null)[]>([]);
  const sparks = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const draw = (t: number, swell: number) => {
      WAVES.forEach((w, i) => paths.current[i]?.setAttribute("d", wavePath(w, t, swell)));
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(0, 0);
      return;
    }

    const state = { swell: 0 };
    // the swell eases toward how fast the page is being scrolled, then back to calm
    const toSwell = gsap.quickTo(state, "swell", { duration: 1.4, ease: "power2.out" });
    let lastY = window.scrollY;
    let lastT = performance.now();
    let calm: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      const now = performance.now();
      const v = Math.abs(window.scrollY - lastY) / Math.max(16, now - lastT); // px per ms
      lastY = window.scrollY;
      lastT = now;
      toSwell(Math.min(1, v / 2.5));
      clearTimeout(calm);
      calm = setTimeout(() => toSwell(0), 160);
    };

    // rising sparks: each starts low at a random spot, drifts up and sideways, glows, fades, and starts again
    const dots = Array.from(sparks.current?.children ?? []) as HTMLElement[];
    const rises = dots.map((dot) => {
      const d = gsap.utils.random(4, 8);
      const tl = gsap.timeline({ repeat: -1, repeatRefresh: true, delay: gsap.utils.random(0, 6) });
      tl.fromTo(
        dot,
        { x: () => gsap.utils.random(0, window.innerWidth), y: () => gsap.utils.random(140, 230), scale: () => gsap.utils.random(0.5, 1.2) },
        { x: () => "+=" + gsap.utils.random(-60, 60), y: () => gsap.utils.random(-120, -30), duration: d, ease: "sine.inOut" },
        0,
      )
        .fromTo(dot, { opacity: 0 }, { opacity: 0.9, duration: d * 0.25, ease: "sine.out" }, 0)
        .to(dot, { opacity: 0, duration: d * 0.35, ease: "sine.in" }, d * 0.65);
      return tl;
    });

    const tick = (time: number) => draw(time, state.swell);
    gsap.ticker.add(tick);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("scroll", onScroll);
      clearTimeout(calm);
      gsap.killTweensOf(state);
      rises.forEach((r) => r.kill());
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-[30vh] min-h-[180px] md:h-[36vh]"
      style={{ maskImage: FADE, WebkitMaskImage: FADE }}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full">
        {WAVES.map((w, i) => (
          <path
            key={i}
            ref={(el) => {
              paths.current[i] = el;
            }}
            d={wavePath(w, 0, 0)}
            // in style, not the fill attribute: a CSS variable in an SVG attribute is not read by every browser
            style={{ fill: "var(--spot)", fillOpacity: w.alpha }}
          />
        ))}
      </svg>
      <div ref={sparks} className="absolute inset-0">
        {Array.from({ length: SPARKS }, (_, i) => (
          <span key={i} className="absolute left-0 top-0 h-1.5 w-1.5 rounded-full opacity-0" style={{ background: i % 3 ? "#5fd38d" : "var(--spot)", boxShadow: "0 0 8px 2px rgba(95,211,141,0.55)" }} />
        ))}
      </div>
    </div>
  );
}
