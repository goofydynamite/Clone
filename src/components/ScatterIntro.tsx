"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { AnimatedGradient } from "@/components/ui/animated-gradient-utils/animated-gradient";

/**
 * Fullscreen intro loader: plays once on mount, driven by wheel/touch input
 * rather than real page scroll (the overlay is position: fixed and covers
 * the whole viewport, so there's no page scroll happening yet -- body
 * scroll is locked while it plays). A small centered video box expands to
 * fill the screen as the user scrolls, then the whole overlay dismisses so
 * the real Hero underneath is revealed. Shares the same animated violet
 * WebGL gradient used behind Hero, so the intro visually flows straight
 * into the page it hands off to instead of cutting from one background
 * style to another.
 */
export function ScatterIntro() {
  const overlayRef = useRef<HTMLDivElement>(null);
  const mediaBoxRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    document.body.style.overflow = "hidden";

    let target = 0; // 0..1, raw accumulator from wheel/touch input
    let current = 0; // 0..1, eased position actually applied to the timeline
    let finished = false;
    let rafId: number;
    let tl: gsap.core.Timeline;

    // The real Hero section lives outside this component's fixed overlay,
    // so it's not covered by gsap.context's automatic scoping below --
    // query it directly and animate the actual DOM node.
    const heroEl = document.querySelector<HTMLElement>("#hero");

    const ctx = gsap.context(() => {
      if (heroEl) {
        gsap.set(heroEl, { opacity: 0, y: 60 });
      }

      // paused: true -- this timeline is scrubbed by hand (with easing, via
      // the rAF loop below) from wheel/touch input, not autoplayed and not
      // tied to normal page scroll.
      tl = gsap.timeline({ paused: true });

      // Phase 1 (0 -> 0.7): the media box grows from a small centered card
      // to fill the entire viewport, title shrinks and rises out of the way.
      tl.to(
        mediaBoxRef.current,
        { width: "100%", height: "100%", borderRadius: 0, duration: 0.7, ease: "none" },
        0
      )
        .to(hintRef.current, { opacity: 0, duration: 0.15, ease: "none" }, 0)
        .to(titleRef.current, { scale: 0.55, top: "8%", duration: 0.7, ease: "none" }, 0);

      // Phase 2 (0.55 -> 1): once the box is nearly fullscreen, cross-dissolve
      // the whole overlay into Hero underneath, same hand-off as before.
      tl.to(overlayRef.current, { opacity: 0, duration: 0.35, ease: "sine.inOut" }, 0.65);
      if (heroEl) {
        tl.to(heroEl, { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }, 0.7);
      }
    });

    function dismiss() {
      if (finished) return;
      finished = true;
      document.body.style.overflow = "";
      cancelAnimationFrame(rafId);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      setDismissed(true);
      // Every other ScrollTrigger on the page (CollisionSection,
      // HeroScrollFX, etc.) mounts and measures its trigger start/end
      // positions while this overlay still has body scroll locked -- that
      // can bake in wrong trigger offsets against a temporarily frozen
      // layout. Force a re-measure now that real scrolling is possible
      // again, so those sections start from their correct, un-scrolled
      // state instead of already partway through their animation.
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }

    // Eases the actual scrub position toward the raw input target every
    // frame (lerp), instead of snapping the timeline directly on each wheel
    // tick -- this is what gives the scrub itself a smooth, inertial feel
    // rather than a jumpy one-tick-one-jump response.
    function tick() {
      if (finished) return;
      current += (target - current) * 0.09;
      if (Math.abs(target - current) < 0.0005) current = target;
      tl.progress(current);
      if (target >= 1 && current >= 0.999) {
        dismiss();
        return;
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    function advance(delta: number) {
      if (finished) return;
      target = Math.min(1, Math.max(0, target + delta));
    }

    function onWheel(e: WheelEvent) {
      e.preventDefault();
      advance(e.deltaY / 2400);
    }

    let touchStartY = 0;
    function onTouchStart(e: TouchEvent) {
      touchStartY = e.touches[0].clientY;
    }
    function onTouchMove(e: TouchEvent) {
      e.preventDefault();
      const y = e.touches[0].clientY;
      advance((touchStartY - y) / 650);
      touchStartY = y;
    }

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });

    return () => {
      document.body.style.overflow = "";
      cancelAnimationFrame(rafId);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      ctx.revert();
      // Safety net: if this unmounts before the intro ever finished (e.g.
      // hot-reload during dev), make sure Hero isn't left stuck invisible.
      if (heroEl && !finished) {
        gsap.set(heroEl, { opacity: 1, y: 0 });
      }
    };
  }, []);

  if (dismissed) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] flex h-screen w-full items-center justify-center overflow-hidden bg-black"
      style={{ overflowX: "clip" }}
    >
      <AnimatedGradient config={{ preset: "Violet" }} className="opacity-90" />

      <div
        ref={mediaBoxRef}
        className="relative h-[42vh] w-[62vw] max-w-[720px] overflow-hidden rounded-[32px] shadow-2xl sm:w-[46vw]"
      >
        <AnimatedGradient config={{ preset: "Violet" }} className="opacity-100" />
      </div>

      <div
        ref={titleRef}
        className="pointer-events-none absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3 text-center mix-blend-difference"
      >
        <span className="font-mono text-xs uppercase tracking-[0.3em] text-white/70">
          Strategy · Design · Technology
        </span>
        <h1 className="text-[clamp(32px,6vw,72px)] font-bold uppercase tracking-tight text-white">
          Elif Studio
        </h1>
      </div>

      <div
        ref={hintRef}
        className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 font-mono text-xs uppercase tracking-widest text-white/50"
      >
        ( Scroll to enter )
      </div>
    </div>
  );
}
