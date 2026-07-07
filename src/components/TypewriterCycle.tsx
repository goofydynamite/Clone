"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

interface TypewriterCycleProps {
  phrases: string[];
  className?: string;
  typingSpeedMs?: number;
  deletingSpeedMs?: number;
  holdMs?: number;
}

export function TypewriterCycle({
  phrases,
  className,
  typingSpeedMs = 45,
  deletingSpeedMs = 25,
  holdMs = 1100,
}: TypewriterCycleProps) {
  const prefersReducedMotion = useReducedMotion();
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<"typing" | "holding" | "deleting">("typing");

  useEffect(() => {
    if (prefersReducedMotion) return;

    const current = phrases[phraseIndex];

    if (phase === "typing") {
      if (text.length < current.length) {
        const t = setTimeout(
          () => setText(current.slice(0, text.length + 1)),
          typingSpeedMs
        );
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => setPhase("holding"), holdMs);
      return () => clearTimeout(t);
    }

    if (phase === "holding") {
      const t = setTimeout(() => setPhase("deleting"), holdMs);
      return () => clearTimeout(t);
    }

    // deleting
    if (text.length > 0) {
      const t = setTimeout(
        () => setText(current.slice(0, text.length - 1)),
        deletingSpeedMs
      );
      return () => clearTimeout(t);
    }
    setPhraseIndex((phraseIndex + 1) % phrases.length);
    setPhase("typing");
  }, [text, phase, phraseIndex, phrases, typingSpeedMs, deletingSpeedMs, holdMs, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return (
      <p className={className}>
        <span>{phrases[0]}</span>
      </p>
    );
  }

  return (
    <p className={className} aria-live="polite">
      <span>{text}</span>
      <span className="ml-0.5 inline-block w-[1px] animate-caret-blink bg-current align-middle">
        &nbsp;
      </span>
    </p>
  );
}
