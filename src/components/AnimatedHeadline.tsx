"use client";

import { Fragment, useEffect, useRef } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import gsap from "gsap";

interface HeadlineLine {
  text: string;
  className?: string;
  gradient?: boolean;
  /**
   * "blur" (default): per-word blur-to-focus + rise, snappy/mechanical --
   * suited to bold sans display text.
   * "stroke": the whole line reveals as one continuous left-to-right
   * clip-path wipe, like it's being written -- suited to script/italic
   * serif text, which reads oddly when chopped into per-word blur pieces.
   * "scramble": a decode/hacker-style reveal -- every character cycles
   * through random glyphs before landing on the real one, staggered
   * left-to-right.
   * "kinetic": every character flies in from its own random offset/
   * rotation and settles with an elastic bounce, staggered left-to-right --
   * a currently-trending kinetic-typography reveal.
   */
  variant?: "blur" | "stroke" | "scramble" | "kinetic";
}

interface AnimatedHeadlineProps {
  lines: HeadlineLine[];
  className?: string;
}

const container: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.05,
    },
  },
};

const word: Variants = {
  hidden: { opacity: 0, y: "0.4em", filter: "blur(10px)" },
  show: {
    opacity: 1,
    y: "0em",
    filter: "blur(0px)",
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
  },
};

// The stroke-reveal line animates as a single block (not split into words)
// -- a clip-path wipe from fully hidden on the right to fully visible reads
// as one continuous "written" stroke, which per-word blur pieces can't do.
const stroke: Variants = {
  hidden: { clipPath: "inset(0 100% 0 0)" },
  show: {
    clipPath: "inset(0 0% 0 0)",
    transition: { duration: 0.9, ease: [0.65, 0, 0.35, 1] },
  },
};

const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&*";

/**
 * Character-cycling decode effect: repeatedly swaps a character span's
 * content for a random glyph, slowing/settling into the real character,
 * staggered across the line left-to-right. Runs imperatively via GSAP
 * (rather than framer-motion variants) since it needs per-frame text
 * mutation, not just property tweening.
 */
function ScrambleLine({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const chars = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-final]"));
    let played = false;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || played) return;
        played = true;

        chars.forEach((charEl, i) => {
          const final = charEl.dataset.final ?? "";
          if (final === " ") return;

          const state = { progress: 0 };
          gsap.to(state, {
            progress: 1,
            duration: 0.5,
            delay: i * 0.025,
            ease: "power1.in",
            onUpdate: () => {
              if (state.progress < 0.75) {
                charEl.textContent =
                  SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
              } else {
                charEl.textContent = final;
              }
            },
            onComplete: () => {
              charEl.textContent = final;
            },
          });
        });

        io.disconnect();
      },
      { threshold: 0.4 }
    );

    io.observe(el);
    return () => io.disconnect();
  }, [text]);

  return (
    <span ref={ref} className={`block ${className ?? ""}`}>
      {text.split("").map((ch, i) =>
        // A space wrapped alone as the sole content of an inline-block
        // collapses to zero width (it counts as both leading and trailing
        // whitespace of that box at once) -- rendering it as a plain,
        // unwrapped text node instead keeps the gap.
        ch === " " ? (
          " "
        ) : (
          <span key={i} data-final={ch} className="inline-block">
            {ch}
          </span>
        )
      )}
    </span>
  );
}

/**
 * Kinetic-typography reveal: each character starts thrown out to its own
 * random offset/rotation/scale, then springs into its resting position
 * with an elastic overshoot, staggered left-to-right. Runs imperatively
 * via GSAP so every character can get an independently randomized start
 * state, which a single shared framer-motion variant can't express.
 */
function KineticLine({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const chars = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-char]"));
    let played = false;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || played) return;
        played = true;

        chars.forEach((charEl, i) => {
          const angle = Math.random() * Math.PI * 2;
          const distance = 40 + Math.random() * 50;
          gsap.fromTo(
            charEl,
            {
              opacity: 0,
              x: Math.cos(angle) * distance,
              y: Math.sin(angle) * distance,
              rotate: (Math.random() - 0.5) * 140,
              scale: 0.3,
            },
            {
              opacity: 1,
              x: 0,
              y: 0,
              rotate: 0,
              scale: 1,
              duration: 0.9,
              delay: i * 0.03,
              ease: "elastic.out(1, 0.6)",
            }
          );
        });

        io.disconnect();
      },
      { threshold: 0.4 }
    );

    io.observe(el);
    return () => io.disconnect();
  }, [text]);

  return (
    <span ref={ref} className={`block ${className ?? ""}`}>
      {text.split("").map((ch, i) =>
        ch === " " ? (
          " "
        ) : (
          <span key={i} data-char className="inline-block">
            {ch}
          </span>
        )
      )}
    </span>
  );
}

export function AnimatedHeadline({ lines, className }: AnimatedHeadlineProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <h1 className={className}>
        {lines.map((line, lineIndex) => (
          <span key={lineIndex} className={`block ${line.className ?? ""}`}>
            <span
              className={
                line.gradient
                  ? "bg-gradient-to-r from-brand via-fuchsia-300 to-brand bg-clip-text text-transparent"
                  : ""
              }
            >
              {line.text}
            </span>
          </span>
        ))}
      </h1>
    );
  }

  return (
    <motion.h1
      className={className}
      variants={container}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.4 }}
    >
      {lines.map((line, lineIndex) => {
        if (line.variant === "scramble") {
          return <ScrambleLine key={lineIndex} text={line.text} className={line.className} />;
        }

        if (line.variant === "kinetic") {
          return <KineticLine key={lineIndex} text={line.text} className={line.className} />;
        }

        if (line.variant === "stroke") {
          return (
            <motion.span
              key={lineIndex}
              variants={stroke}
              className={`block ${line.className ?? ""} ${
                line.gradient
                  ? "bg-gradient-to-r from-brand via-fuchsia-300 to-brand bg-clip-text text-transparent"
                  : ""
              }`}
            >
              {line.text}
            </motion.span>
          );
        }

        return (
          <span key={lineIndex} className={`block overflow-hidden ${line.className ?? ""}`}>
            {line.text.split(" ").map((w, i, words) => (
              <Fragment key={i}>
                <span className="inline-block overflow-hidden pb-[0.15em]">
                  <motion.span
                    variants={word}
                    className={
                      "inline-block " +
                      (line.gradient
                        ? "animate-gradient-shift bg-[length:200%_auto] bg-gradient-to-r from-brand via-fuchsia-300 to-brand bg-clip-text text-transparent"
                        : "")
                    }
                  >
                    {w}
                  </motion.span>
                </span>
                {/* A trailing space inside the word's overflow-hidden
                    inline-block box gets collapsed to zero width by the
                    browser (same rule as whitespace before a line break) --
                    rendering it here instead, outside any inline-block, as a
                    plain sibling text node keeps it from being swallowed. */}
                {i < words.length - 1 ? " " : ""}
              </Fragment>
            ))}
          </span>
        );
      })}
    </motion.h1>
  );
}
