"use client";

import { ArrowRight } from "lucide-react";

import { AnimatedGradient } from "@/components/ui/animated-gradient-utils/animated-gradient";

interface ShaderButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
}

/**
 * Pill button with a live animated-gradient "shader" background and an
 * inset glow border, adapted from the referenced Framer "Shader Button"
 * component into the site's own brand purple instead of its original
 * green. Reuses the same WebGL AnimatedGradient shader already powering
 * the Hero/FinalCta backgrounds rather than a bespoke shader, so it's the
 * same visual language, just contained to a button instead of a section.
 */
export function ShaderButton({ label, className = "", ...buttonProps }: ShaderButtonProps) {
  return (
    <button
      {...buttonProps}
      className={`group relative inline-flex items-center gap-3 overflow-hidden rounded-full border-2 border-white/20 px-10 py-4 text-sm font-light tracking-wide text-white transition-transform duration-300 hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-50 ${className}`}
    >
      <AnimatedGradient
        config={{
          preset: "custom",
          color1: "#0a0018",
          color2: "#2d0f5c",
          color3: "#7c4dff",
          rotation: -20,
          proportion: 55,
          scale: 0.5,
          speed: 18,
          distortion: 45,
          swirl: 85,
          swirlIterations: 10,
          softness: 90,
          offset: 200,
          shape: "Edge",
          shapeSize: 40,
        }}
        className="opacity-90"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_16px_0_rgba(180,140,255,0.7)]"
      />
      <span className="relative z-10">{label}</span>
      <ArrowRight className="relative z-10 size-5" aria-hidden />
    </button>
  );
}
