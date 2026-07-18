"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Scroll-linked parallax/exit for the Hero section. Rendered as a sibling
 * inside Hero.tsx so Hero itself can stay a server component -- this piece
 * only queries the DOM by data-attributes once mounted and drives GSAP off
 * real page scroll (ScrollTrigger), separate from ScatterIntro's own
 * hand-scrubbed intro timeline above it.
 */
export function HeroScrollFX() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const exitTrigger = {
        trigger: "#hero",
        start: "top top",
        end: "bottom top",
        scrub: 1,
      };

      // Dot-grid background drifts the slowest -- establishes the back
      // layer of a 3-layer parallax depth stack (background / copy+radar /
      // foreground badge), each moving at a different rate.
      gsap.to("[data-hero-dotgrid]", {
        yPercent: 6,
        ease: "none",
        scrollTrigger: exitTrigger,
      });

      // Headline: scales down and softens (blur) as it exits, on top of
      // its own framer-motion entrance -- the two don't conflict since
      // framer-motion only ever touches the inner word spans, this targets
      // the wrapper div.
      gsap.to("[data-hero-headline]", {
        scale: 0.92,
        opacity: 0.35,
        filter: "blur(6px)",
        transformOrigin: "left center",
        ease: "none",
        scrollTrigger: exitTrigger,
      });

      // Supporting copy (divider + paragraph) lags slightly behind the
      // headline for a staggered-depth exit rather than everything moving
      // in lockstep.
      gsap.to("[data-hero-copy]", {
        yPercent: -18,
        opacity: 0.25,
        ease: "none",
        scrollTrigger: exitTrigger,
      });

      // CTAs peel off at different rates/directions -- primary button
      // drops slightly, secondary link drifts sideways, so the exit reads
      // as a real dispersal instead of a single flat fade.
      gsap.to("[data-hero-cta-1]", {
        y: 40,
        opacity: 0,
        ease: "none",
        scrollTrigger: exitTrigger,
      });
      gsap.to("[data-hero-cta-2]", {
        x: -30,
        opacity: 0,
        ease: "none",
        scrollTrigger: exitTrigger,
      });

      // Foreground "Featured (02)" badge sits closest to the viewer, so it
      // fades fastest and completes well before the rest of the section
      // has scrolled out (60% mark instead of 100%).
      gsap.to("[data-hero-featured]", {
        opacity: 0,
        yPercent: -10,
        ease: "none",
        scrollTrigger: {
          trigger: "#hero",
          start: "top top",
          end: "60% top",
          scrub: 1,
        },
      });
    });

    return () => ctx.revert();
  }, []);

  return null;
}
