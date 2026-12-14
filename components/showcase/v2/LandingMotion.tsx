// components/showcase/v2/LandingMotion.tsx
// Small GSAP touches for the home page (2026-12-13), wired by data attributes so the page itself stays server-rendered:
//   [data-spark]  a button that throws a burst of green sparks from the pointer on hover (once per entry) and on click
//   [data-sweep]  a phrase in a headline that gets a green marker stroke swept under it when it scrolls into view
// Sparks are absolutely positioned dots in one fixed layer, removed when their tween ends. Nothing runs under
// prefers-reduced-motion: sweeps are shown already drawn, sparks never appear.
"use client";

import * as React from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const COLORS = ["#0f7a3d", "#1fa35a", "#5fd38d", "#b7f5c9"];

export function LandingMotion() {
  const layer = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const sweeps = Array.from(document.querySelectorAll<HTMLElement>("[data-sweep]"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sweeps.forEach((s) => (s.style.backgroundSize = "100% 0.32em"));
      return;
    }
    gsap.registerPlugin(ScrollTrigger);

    // marker sweep: a background stripe that grows from the left once the phrase is well on screen
    const triggers = sweeps.map((s) =>
      gsap.fromTo(s, { backgroundSize: "0% 0.32em" }, { backgroundSize: "100% 0.32em", duration: 1.1, ease: "power3.inOut", scrollTrigger: { trigger: s, start: "top 78%", once: true } }),
    );

    const burst = (x: number, y: number, n: number) => {
      const host = layer.current;
      if (!host) return;
      for (let i = 0; i < n; i++) {
        const dot = document.createElement("span");
        const size = gsap.utils.random(4, 9);
        dot.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${size}px;height:${size}px;border-radius:9999px;background:${gsap.utils.random(COLORS)};pointer-events:none;`;
        host.appendChild(dot);
        const angle = gsap.utils.random(0, Math.PI * 2);
        const dist = gsap.utils.random(28, 80);
        gsap
          .timeline({ onComplete: () => dot.remove() })
          .to(dot, { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist - 12, duration: gsap.utils.random(0.45, 0.8), ease: "power3.out" })
          .to(dot, { y: "+=26", opacity: 0, scale: 0.3, duration: 0.45, ease: "power1.in" }, "-=0.2");
      }
    };

    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-spark]"));
    const onEnter = (e: PointerEvent) => e.pointerType === "mouse" && burst(e.clientX, e.clientY, 10);
    const onClick = (e: MouseEvent) => burst(e.clientX, e.clientY, 18);
    targets.forEach((t) => {
      t.addEventListener("pointerenter", onEnter);
      t.addEventListener("click", onClick);
    });

    return () => {
      triggers.forEach((t) => {
        t.scrollTrigger?.kill();
        t.kill();
      });
      targets.forEach((t) => {
        t.removeEventListener("pointerenter", onEnter);
        t.removeEventListener("click", onClick);
      });
    };
  }, []);

  return <div ref={layer} aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden" />;
}
