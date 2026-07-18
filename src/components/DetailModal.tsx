"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

import { AnimatedGradient } from "@/components/ui/animated-gradient-utils/animated-gradient";

interface DetailModalProps {
  open: boolean;
  onClose: () => void;
  index: string;
  title: string;
  description: string;
  icon: ReactNode;
}

const content: import("framer-motion").Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
};

const item: import("framer-motion").Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } },
};

/**
 * Click-triggered detail panel shared by ServicesSection and ProcessSection
 * cards. Beyond the open/close transition, the panel itself stays alive
 * while open -- a live animated gradient behind the content (instead of a
 * flat color), a pulsing glow ring around the icon, and each line of
 * content staggering in rather than the whole panel appearing as one flat
 * block.
 */
export function DetailModal({ open, onClose, index, title, description, icon }: DetailModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-center justify-center p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <motion.div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-[#0a0a0a] p-10 md:p-12"
          >
            <div className="pointer-events-none absolute inset-0 -z-10">
              <AnimatedGradient config={{ preset: "Violet" }} className="opacity-30" />
              <div className="absolute inset-0 bg-black/60" />
            </div>

            <motion.button
              type="button"
              onClick={onClose}
              aria-label="Close"
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="absolute right-6 top-6 flex size-9 items-center justify-center rounded-full border border-white/10 text-muted-foreground transition-colors hover:border-brand/50 hover:text-white"
            >
              <X className="size-4" aria-hidden="true" />
            </motion.button>

            <motion.div
              variants={content}
              initial="hidden"
              animate="show"
              className="flex flex-col gap-6"
            >
              <motion.div variants={item} className="relative flex size-16 items-center justify-center">
                <motion.span
                  aria-hidden
                  className="absolute inset-0 rounded-2xl bg-brand/30 blur-lg"
                  animate={{ opacity: [0.4, 0.8, 0.4], scale: [1, 1.08, 1] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                />
                <span className="relative flex size-16 items-center justify-center rounded-2xl border border-brand/30 bg-white/[0.07]">
                  {icon}
                </span>
              </motion.div>
              <motion.span variants={item} className="text-sm text-muted-foreground">
                {index}
              </motion.span>
              <motion.h3 variants={item} className="text-3xl font-medium text-white">
                {title}
              </motion.h3>
              <motion.span
                variants={item}
                className="block h-[2px] w-8 origin-left rounded-full bg-brand"
              />
              <motion.p variants={item} className="text-base text-muted-foreground">
                {description}
              </motion.p>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
