"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const STRIP_COUNT = 5;

interface CurtainRevealProps {
  children: ReactNode;
}

/**
 * Reproduces the Framer "curtain reveal" preloader mechanism: N full-height
 * vertical strips sit over the content, each anchored at its top edge, then
 * collapse away (scaleY 1 -> 0 from the top) in a staggered wave -- like a
 * guillotine blind lifting -- revealing whatever content sits underneath.
 * No text of its own; it wraps arbitrary section content, and the strips
 * cover the whole children block rather than just a title.
 */
export function CurtainReveal({ children }: CurtainRevealProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const stripsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.to(".curtain-strip", {
        scaleY: 0,
        transformOrigin: "top",
        duration: 0.9,
        stagger: 0.08,
        ease: "power3.inOut",
        scrollTrigger: {
          trigger: wrapRef.current,
          // Later than "top 70%" -- waits until the section is mostly
          // scrolled into view (top has passed 25% down the viewport)
          // before the strips wipe away, instead of firing while the
          // section has barely entered the screen.
          start: "top 25%",
          once: true,
        },
        onComplete: () => {
          if (stripsRef.current) stripsRef.current.style.pointerEvents = "none";
        },
      });
    }, wrapRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={wrapRef} className="relative">
      {children}

      <div ref={stripsRef} className="absolute inset-0 z-20 flex">
        {Array.from({ length: STRIP_COUNT }, (_, i) => (
          <div key={i} className="curtain-strip h-full flex-1 bg-brand" />
        ))}
      </div>
    </div>
  );
}
