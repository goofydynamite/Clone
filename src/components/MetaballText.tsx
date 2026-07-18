"use client";

import { useEffect, useId, useRef } from "react";
import type { CSSProperties, HTMLAttributes } from "react";

import { cn } from "@/lib/utils";

interface MetaballTextProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children"> {
  text: string;
  initialColor?: string;
  hoverColor?: string;
  hoverScale?: number;
  metaballIntensity?: number;
  metaballThreshold?: number;
  mobileThreshold?: number;
}

/**
 * Letters scale up near the pointer and sit behind an SVG goo filter
 * (blur -> high-contrast alpha matrix -> composite), so overlapping
 * blurred letters visually fuse into liquid blobs, then snap back to
 * sharp edges as the pointer moves away.
 */
export function MetaballText({
  text,
  className,
  initialColor = "currentColor",
  hoverColor = "var(--color-brand)",
  hoverScale = 1.3,
  metaballIntensity = 6,
  metaballThreshold = 30,
  mobileThreshold = 0.45,
  ...rest
}: MetaballTextProps) {
  const filterId = useId().replace(/:/g, "");
  const containerRef = useRef<HTMLSpanElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const r = Math.max(10, Math.min(metaballThreshold, 100));
  const offset = -(r / 2 - 0.5);

  useEffect(() => {
    const container = containerRef.current;
    const inner = innerRef.current;
    if (!container || !inner) return;

    const isHoverCapable = matchMedia("(hover: hover)").matches;

    if (isHoverCapable) {
      let pointerX: number | null = null;
      let active = false;
      const scales = new Array(text.length).fill(1);
      let rafId: number;

      const tick = () => {
        const containerRect = inner.getBoundingClientRect();
        const fontSize = parseFloat(getComputedStyle(inner).fontSize) || 16;
        const radius = fontSize * 2.5;
        const extra = hoverScale - 1;

        letterRefs.current.forEach((el, idx) => {
          if (!el) return;
          let target = 1;
          if (active && pointerX !== null) {
            const rect = el.getBoundingClientRect();
            const centerX = rect.left - containerRect.left + rect.width / 2;
            const dist = Math.abs(pointerX - centerX);
            if (dist < radius) {
              const t = 1 - dist / radius;
              const eased = t * t * (3 - 2 * t); // smoothstep
              target = 1 + extra * eased;
            }
          }
          scales[idx] += (target - scales[idx]) * 0.12;
          if (Math.abs(scales[idx] - target) < 0.001) scales[idx] = target;
          el.style.transform = `scale(${scales[idx]})`;
          el.style.color = scales[idx] > 1.005 ? hoverColor : initialColor;
        });

        // The goo filter's blur + alpha-threshold matrix is tuned for
        // letters that are overlapping/magnified (hover state) -- applied
        // to plain, thin, non-overlapping body text at rest it thresholds
        // the alpha down to near-zero, rendering the text invisible until
        // hover pushes scales up enough to build alpha back past the cutoff.
        // Only engaging the filter while actively hovered keeps the text
        // fully legible at rest.
        inner.style.filter = active ? `url(#${filterId})` : "none";

        rafId = requestAnimationFrame(tick);
      };

      const handleMove = (e: PointerEvent) => {
        const rect = inner.getBoundingClientRect();
        pointerX = e.clientX - rect.left;
      };
      const handleEnter = (e: PointerEvent) => {
        active = true;
        handleMove(e);
      };
      const handleLeave = () => {
        active = false;
        pointerX = null;
      };

      container.addEventListener("pointermove", handleMove);
      container.addEventListener("pointerenter", handleEnter);
      container.addEventListener("pointerleave", handleLeave);
      rafId = requestAnimationFrame(tick);

      return () => {
        cancelAnimationFrame(rafId);
        container.removeEventListener("pointermove", handleMove);
        container.removeEventListener("pointerenter", handleEnter);
        container.removeEventListener("pointerleave", handleLeave);
      };
    }

    // Touch / no-hover devices: animate the whole word together on scroll-into-view.
    letterRefs.current.forEach((el) => el?.classList.add("metaball-text__letter--touch"));
    const io = new IntersectionObserver(
      ([entry]) => container.classList.toggle("is-visible", entry.isIntersecting),
      { threshold: Math.max(0.05, Math.min(mobileThreshold, 1)) }
    );
    io.observe(container);
    return () => io.disconnect();
  }, [text, hoverScale, hoverColor, initialColor, mobileThreshold]);

  return (
    <span
      ref={containerRef}
      className={cn("metaball-text", className)}
      style={
        {
          "--metaball-hover-scale": hoverScale,
          "--metaball-hover-color": hoverColor,
        } as CSSProperties
      }
      {...rest}
    >
      <svg aria-hidden className="metaball-text__filter">
        <defs>
          <filter id={filterId}>
            <feGaussianBlur in="SourceGraphic" stdDeviation={metaballIntensity} result="blur" />
            <feColorMatrix
              in="blur"
              type="matrix"
              result="goo"
              values={`1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${r} ${offset}`}
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>
      <span ref={innerRef} className="metaball-text__inner">
        {text.split("").map((ch, i) => (
          <span
            key={i}
            ref={(el) => {
              letterRefs.current[i] = el;
            }}
            className="metaball-text__letter"
            style={{ color: initialColor }}
          >
            {ch === " " ? " " : ch}
          </span>
        ))}
      </span>
    </span>
  );
}
