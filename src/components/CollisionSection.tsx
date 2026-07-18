"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Number of radial "shards" the text shatters into on collision. Each shard
// is a full duplicate of the text clipped to a pizza-slice wedge from the
// collision point, so together they tile the original glyph shapes exactly.
const SHARD_COUNT = 8;
const CENTER = { x: 50, y: 50 }; // collision point, in % of the text block

function wedgePoints(index: number, count: number, radius: number) {
  const step = (Math.PI * 2) / count;
  const a1 = index * step - Math.PI / 2;
  const a2 = (index + 1) * step - Math.PI / 2;
  const p1 = {
    x: CENTER.x + Math.cos(a1) * radius,
    y: CENTER.y + Math.sin(a1) * radius,
  };
  const p2 = {
    x: CENTER.x + Math.cos(a2) * radius,
    y: CENTER.y + Math.sin(a2) * radius,
  };
  return { p1, p2, mid: { x: (p1.x + p2.x) / 2 + CENTER.x, y: (p1.y + p2.y) / 2 } };
}

export function CollisionSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const shardsWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          // For a PINNED trigger, "end" must be a scroll *distance* from
          // start ("+=..."), not a document-relative anchor like
          // "bottom bottom" -- while pinned, GSAP is itself changing the
          // document's height, so measuring "bottom bottom" against a
          // height it's actively altering is circular and resolves wrong,
          // which is what made the timeline evaluate as already-collided
          // on a fresh load. The section is 340vh tall and the pin holds
          // 100vh of viewport, so the real scroll distance is 240vh.
          end: "+=240%",
          scrub: 1,
          // A ref, not a ".collision-pin" class selector -- a selector
          // string is looked up fresh via document.querySelector every
          // time, and in a long dev session with repeated Fast Refresh
          // cycles that can resolve to a stale, previously-mounted DOM
          // node instead of this instance's actual element, breaking the
          // scroll measurement (the symptom: the pinned/animated content
          // appears already mid-animation on a fresh load). A ref always
          // points at exactly this component's own node.
          pin: pinRef.current,
          invalidateOnRefresh: true,
        },
      });

      // Phase 1: the two words fly in from opposite edges and collide.
      tl.fromTo(
        ".collision-word-left",
        { xPercent: 0, x: "-58vw", skewX: -12 },
        { xPercent: 0, x: 0, skewX: 0, duration: 1, ease: "power2.in" }
      ).fromTo(
        ".collision-word-right",
        { xPercent: 0, x: "58vw", skewX: 12 },
        { xPercent: 0, x: 0, skewX: 0, duration: 1, ease: "power2.in" },
        "<"
      );

      // Phase 2: collision burst -- ring expands, flash, main text hides,
      // shards + particles fly outward from the collision point and fade.
      tl.to(".collision-flash", { opacity: 0.5, duration: 0.15 })
        .to(".collision-flash", { opacity: 0, duration: 0.35 })
        .to(
          ".collision-ring",
          { opacity: 1, scale: 1, duration: 0.2, ease: "power1.out" },
          "<"
        )
        .to(".collision-ring", { opacity: 0, scale: 3, duration: 0.5 }, "<0.05")
        .to(".collision-words", { opacity: 0, duration: 0.15 }, "<")
        .fromTo(
          ".collision-shard",
          { opacity: 1, scale: 1, x: 0, y: 0 },
          {
            opacity: 0,
            scale: 1.4,
            // GSAP owns the whole transform matrix once it animates any
            // transform property on an element -- a static inline
            // `transform: translate()` set via React gets silently
            // overwritten the moment GSAP touches `scale` here. Reading the
            // outward offset back off each shard's own dataset instead of a
            // shared end value keeps every shard flying toward its own wedge
            // direction rather than all snapping to the same displacement.
            x: (i, target) => Number((target as HTMLElement).dataset.tx),
            y: (i, target) => Number((target as HTMLElement).dataset.ty),
            duration: 0.6,
            stagger: 0.02,
            ease: "power2.out",
            // fromTo() applies its "from" values to the target the instant
            // the tween is created, not when the scrub reaches it -- since
            // the "from" here is opacity:1 (overriding the shards' default
            // opacity-0 class), every shard's full duplicate text rendered
            // on top of the main words from the very first frame, which is
            // what made the text look already-collided/doubled on load.
            immediateRender: false,
          },
          "<"
        )
        .fromTo(
          ".collision-particle",
          { opacity: 0, scale: 0 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.15,
            stagger: 0.01,
          },
          "<"
        )
        .to(
          ".collision-particle",
          {
            opacity: 0,
            duration: 0.4,
            stagger: 0.01,
          },
          "<0.15"
        );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const shards = Array.from({ length: SHARD_COUNT }, (_, i) => {
    const { p1, p2 } = wedgePoints(i, SHARD_COUNT, 140);
    const angle = ((i + 0.5) / SHARD_COUNT) * 360;
    const dist = 60 + (i % 3) * 20;
    const tx = Math.cos((angle * Math.PI) / 180) * dist;
    const ty = Math.sin((angle * Math.PI) / 180) * dist;
    return {
      clipPath: `polygon(${CENTER.x}% ${CENTER.y}%, ${p1.x}% ${p1.y}%, ${p2.x}% ${p2.y}%)`,
      tx,
      ty,
    };
  });

  const particles = Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * 360;
    const dist = 120 + (i % 4) * 30;
    return {
      tx: Math.cos((angle * Math.PI) / 180) * dist,
      ty: Math.sin((angle * Math.PI) / 180) * dist,
      rotate: angle,
    };
  });

  return (
    <section ref={sectionRef} className="relative h-[340vh] bg-black">
      <div ref={pinRef} className="sticky top-0 flex h-screen items-center justify-center overflow-hidden">
        {/* Flash */}
        <div className="collision-flash pointer-events-none absolute inset-0 bg-brand opacity-0" />

        {/* Expanding ring */}
        <div className="collision-ring pointer-events-none absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 scale-[0.2] rounded-full border-2 border-brand opacity-0" />

        {/* Radial particles */}
        <div className="pointer-events-none absolute left-1/2 top-1/2">
          {particles.map((p, i) => (
            <span
              key={i}
              className="collision-particle absolute block h-2 w-5 rounded-[1px] bg-brand opacity-0"
              style={{
                transform: `translate(${p.tx}px, ${p.ty}px) rotate(${p.rotate}deg) scale(0)`,
              }}
            />
          ))}
        </div>

        {/* Main collapsing text */}
        <div className="collision-words relative px-6 text-center">
          <h2 className="flex items-baseline justify-center gap-[0.25em] text-[clamp(48px,10vw,140px)] font-black text-white">
            <span className="collision-word-left inline-block will-change-transform">
              Let&rsquo;s
            </span>
            <span className="collision-word-right inline-block text-brand will-change-transform">
              build
            </span>
          </h2>
        </div>

        {/* Shatter shards -- duplicate text, each clipped to a wedge from
            the collision point, flying outward on impact. */}
        <div ref={shardsWrapRef} className="pointer-events-none absolute inset-0">
          {shards.map((s, i) => (
            <div
              key={i}
              className="collision-shard absolute inset-0 flex items-center justify-center opacity-0 will-change-transform"
              data-tx={s.tx}
              data-ty={s.ty}
              style={{ clipPath: s.clipPath }}
            >
              <h2 className="flex items-baseline justify-center gap-[0.25em] text-[clamp(48px,10vw,140px)] font-black text-white">
                Let&rsquo;s <span className="text-brand">build</span>
              </h2>
            </div>
          ))}
        </div>

        <p className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 font-mono text-xs uppercase tracking-widest text-white/40">
          ( Keep scrolling )
        </p>
      </div>
    </section>
  );
}
