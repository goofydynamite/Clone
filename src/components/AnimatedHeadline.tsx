"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";

interface HeadlineLine {
  text: string;
  className?: string;
  gradient?: boolean;
}

interface AnimatedHeadlineProps {
  lines: HeadlineLine[];
  className?: string;
}

const container: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const word: Variants = {
  hidden: { opacity: 0, y: "0.6em", rotate: 2, filter: "blur(6px)" },
  show: {
    opacity: 1,
    y: "0em",
    rotate: 0,
    filter: "blur(0px)",
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  },
};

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
      {lines.map((line, lineIndex) => (
        <span
          key={lineIndex}
          className={`block overflow-hidden ${line.className ?? ""}`}
        >
          {line.text.split(" ").map((w, i) => (
            <span key={i} className="inline-block overflow-hidden pb-[0.15em]">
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
                {i < line.text.split(" ").length - 1 ? " " : ""}
              </motion.span>
            </span>
          ))}
        </span>
      ))}
    </motion.h1>
  );
}
