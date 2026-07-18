"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

const EYE_COUNT = 2;
const MAX_PUPIL_OFFSET = 6;

/**
 * A pair of eyes (à la the Framer "Eye Follow Button" component) whose
 * pupils track the cursor anywhere on the page, not just while hovering
 * the button itself. Uses gsap.quickTo instead of setState-per-mousemove
 * so tracking stays smooth without re-rendering React on every frame.
 */
function EyeFollowEyes() {
  const eyeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pupilRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const setters = pupilRefs.current.map((pupil) => ({
      x: gsap.quickTo(pupil, "x", { duration: 0.3, ease: "power3.out" }),
      y: gsap.quickTo(pupil, "y", { duration: 0.3, ease: "power3.out" }),
    }));

    const handleMove = (e: MouseEvent) => {
      eyeRefs.current.forEach((eye, i) => {
        if (!eye) return;
        const rect = eye.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        const angle = Math.atan2(dy, dx);
        const distance = Math.min(Math.hypot(dx, dy), MAX_PUPIL_OFFSET);
        setters[i]?.x(Math.cos(angle) * distance);
        setters[i]?.y(Math.sin(angle) * distance);
      });
    };

    window.addEventListener("mousemove", handleMove);
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  return (
    <div className="flex items-center gap-1" aria-hidden>
      {Array.from({ length: EYE_COUNT }).map((_, i) => (
        <div
          key={i}
          ref={(el) => {
            eyeRefs.current[i] = el;
          }}
          className="relative flex size-[26px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-white"
        >
          <div
            ref={(el) => {
              pupilRefs.current[i] = el;
            }}
            className="size-[8px] rounded-full bg-black"
          />
        </div>
      ))}
    </div>
  );
}

interface EyeFollowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
}

/**
 * Pill-shaped submit button with a pair of cursor-tracking eyes, adapted
 * from the referenced Framer "Eye Follow Button" component into the
 * site's own brand-purple styling instead of its original black.
 */
export function EyeFollowButton({ label, className = "", ...buttonProps }: EyeFollowButtonProps) {
  return (
    <button
      {...buttonProps}
      className={`group inline-flex items-center gap-4 rounded-full bg-brand py-1.5 pl-6 pr-1.5 text-sm font-semibold text-white shadow-[0_10px_30px_-8px_rgba(124,77,255,0.6)] transition-transform duration-300 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50 ${className}`}
    >
      <span>{label}</span>
      <EyeFollowEyes />
    </button>
  );
}
