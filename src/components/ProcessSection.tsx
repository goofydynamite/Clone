"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Code2, Lightbulb, Rocket, Wand2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Reveal } from "@/components/Reveal";
import { AnimatedGradient } from "@/components/ui/animated-gradient-utils/animated-gradient";
import { DetailModal } from "@/components/DetailModal";

interface ProcessStep {
  id: string;
  index: string;
  title: string;
  description: string;
  details: string;
  icon: LucideIcon;
}

const steps: ProcessStep[] = [
  {
    id: "discover",
    index: "/01",
    title: "Discover",
    description:
      "Create visual identities that align with your voice and make lasting impressions.",
    details:
      "We start by digging into your goals, audience, and competitive landscape — research, workshops, and stakeholder interviews that surface exactly what the product needs to do before a single pixel gets drawn.",
    icon: Lightbulb,
  },
  {
    id: "design",
    index: "/02",
    title: "Design",
    description:
      "Shape powerful experiences with purpose-driven creativity and thoughtful execution.",
    details:
      "Wireframes turn into polished, purposeful interfaces — every layout, interaction, and detail earns its place through iteration and real feedback, not guesswork.",
    icon: Wand2,
  },
  {
    id: "develop",
    index: "/03",
    title: "Develop",
    description:
      "Build scalable solutions that bring your vision to life with precision and performance.",
    details:
      "Design becomes working software on a stack built to scale — clean architecture, thorough testing, and performance budgets baked in from the first commit.",
    icon: Code2,
  },
  {
    id: "launch",
    index: "/04",
    title: "Launch & Grow",
    description:
      "Introduce your brand with impact through strategic rollouts that captivate and convert.",
    details:
      "Launch is the start, not the finish — we roll out deliberately, watch the metrics that matter, and keep iterating so the product keeps improving after day one.",
    icon: Rocket,
  },
];

// Same mechanism as ServicesSection's card grid: sits behind the steps
// (z-index below them, not the page) and cross-fades in the shared animated
// violet gradient on hover, rather than any per-card image.
function BackgroundLayer({ activeId }: { activeId: string | null }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <AnimatePresence>
        {activeId && (
          <motion.div
            key={activeId}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            <AnimatedGradient config={{ preset: "Violet" }} className="opacity-60" />
            <div className="absolute inset-0 bg-black/50" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ProcessCard({
  step,
  onHoverChange,
  onSelect,
}: {
  step: ProcessStep;
  onHoverChange: (id: string | null) => void;
  onSelect: (step: ProcessStep) => void;
}) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      onMouseEnter={() => {
        setIsHovered(true);
        onHoverChange(step.id);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
        onHoverChange(null);
      }}
      onClick={() => onSelect(step)}
      whileHover={{ scale: 1.05 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="relative z-10 flex h-full cursor-pointer flex-col gap-6 p-10 md:p-12"
    >
      <div className="flex size-16 items-center justify-center rounded-2xl bg-white/[0.07] p-4">
        <step.icon className="size-8 text-muted-foreground" aria-hidden="true" />
      </div>
      <span className="text-sm text-muted-foreground">{step.index}</span>
      <h3 className="text-2xl font-medium text-foreground transition-colors duration-300">
        {step.title}
      </h3>
      <span className="block h-[2px] w-8 rounded-full bg-brand" />
      <p className="text-base text-muted-foreground">{step.description}</p>

      <motion.span
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: isHovered ? 1 : 0, y: isHovered ? 0 : 4 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="mt-auto inline-flex w-fit items-center gap-2 text-sm font-medium text-brand"
      >
        Discover
        <ArrowRight className="size-4" aria-hidden="true" />
      </motion.span>
    </motion.div>
  );
}

export function ProcessSection() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ProcessStep | null>(null);

  return (
    <section
      id="process"
      className="bg-black px-6 py-16 md:px-12 md:py-24 lg:px-[72px] lg:py-[120px]"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10">
        <Reveal>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-4 py-2 text-sm text-white">
            <Lightbulb className="size-4 text-muted-foreground" aria-hidden="true" />
            Our Process
          </span>
        </Reveal>

        <Reveal delayMs={100} className="flex flex-col gap-6">
          <h2 className="text-4xl font-medium text-white md:text-5xl lg:text-[64px]">
            <span className="block">The Journey to a</span>
            <span className="block">Successful Product</span>
          </h2>
          <p className="max-w-2xl text-lg text-muted-foreground md:text-xl">
            We keep things lean and collaborative — so ideas go from concept
            to launch without the chaos.
          </p>
        </Reveal>

        <div className="relative overflow-hidden rounded-3xl border border-white/10">
          <BackgroundLayer activeId={activeId} />
          <div className="relative grid grid-cols-1 divide-y divide-white/10 md:grid-cols-2 md:divide-x md:divide-y-0 lg:grid-cols-4">
            {steps.map((step, i) => (
              <Reveal key={step.id} delayMs={150 + i * 100}>
                <ProcessCard step={step} onHoverChange={setActiveId} onSelect={setSelected} />
              </Reveal>
            ))}
          </div>
        </div>
      </div>

      <DetailModal
        open={!!selected}
        onClose={() => setSelected(null)}
        index={selected?.index ?? ""}
        title={selected?.title ?? ""}
        description={selected?.details ?? ""}
        icon={
          selected && (
            <selected.icon className="size-8 text-muted-foreground" aria-hidden="true" />
          )
        }
      />
    </section>
  );
}
