"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";

import { Reveal } from "@/components/Reveal";
import { CurtainReveal } from "@/components/CurtainReveal";
import { AnimatedGradient } from "@/components/ui/animated-gradient-utils/animated-gradient";
import { DetailModal } from "@/components/DetailModal";

interface Service {
  id: string;
  index: string;
  title: string;
  description: string;
  details: string;
  icon: string;
}

const services: Service[] = [
  {
    id: "brand",
    index: "/01",
    title: "Brand Identity",
    description:
      "Create visual identities that align with your voice and make lasting impressions.",
    details:
      "We shape the full identity system — logo, color, typography, and voice — so every touchpoint feels unmistakably yours. From first sketch to final guidelines, we build a brand that holds up across every surface it touches.",
    icon: "/images/kSNWwZnlXmObrxxkf8A0ATWAqUM-tinted.png",
  },
  {
    id: "uiux",
    index: "/02",
    title: "UI/UX Design",
    description:
      "Focus on user-first interfaces that are both beautiful, intiative, and purposes.",
    details:
      "We design interfaces around how people actually behave — mapping flows, testing interactions, and refining every screen until it feels effortless. Beautiful and usable are never traded off against each other.",
    icon: "/images/9I7Qx7g7CBfFZ73OXVEkVFSQ-tinted.png",
  },
  {
    id: "webdev",
    index: "/03",
    title: "Web Development",
    description:
      "Develop high-performance websites and apps built to grow with you.",
    details:
      "We build on modern, scalable stacks tuned for speed and reliability from day one. Every product ships with the headroom to grow — no rewrite required when your traffic or team does.",
    icon: "/images/8k6Berw12UVQksnDsQX0hgMEs-tinted.png",
  },
  {
    id: "marketing",
    index: "/04",
    title: "Digital Marketing",
    description:
      "Craft data-driven campaigns that attract, engage, and convert — across channels.",
    details:
      "We run campaigns backed by real performance data, not guesswork — testing, measuring, and iterating across every channel until spend turns reliably into growth.",
    icon: "/images/zPbOW46xOX0IqHUqx1WsHTkDEeo-tinted.png",
  },
  {
    id: "automation",
    index: "/05",
    title: "Automation",
    description: "We automate workflows and integrate smart systems.",
    details:
      "We connect your tools and automate the repetitive work in between — AI-assisted workflows, system integrations, and pipelines that keep running without anyone babysitting them.",
    icon: "/images/automation-icon.svg",
  },
];

// Sits behind the card grid (z-index below it, not the page) and cross-fades
// in on hover. Reusing raw project/icon photos here read as sloppy blurred
// mismatched content -- the same animated violet WebGL gradient used
// elsewhere on the page gives a clean, on-brand backdrop instead, with no
// image asset mismatch to worry about.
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

function ServiceCard({
  service,
  onHoverChange,
  onSelect,
}: {
  service: Service;
  onHoverChange: (id: string | null) => void;
  onSelect: (service: Service) => void;
}) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      onMouseEnter={() => {
        setIsHovered(true);
        onHoverChange(service.id);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
        onHoverChange(null);
      }}
      onClick={() => onSelect(service)}
      whileHover={{ scale: 1.05 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="relative z-10 flex h-full cursor-pointer flex-col gap-6 p-10 md:p-12"
    >
      {/* Icon: same glow-shape + centered-icon treatment for every card,
          including Automation, so it reads as one consistent set rather than
          one card using a different visual language than the rest. */}
      <div className="relative flex size-24 items-center justify-center">
        <Image
          src="/images/oPQWgRocD3jqCH2gmrM6yfyrg0.svg"
          alt=""
          aria-hidden
          fill
          className="object-contain opacity-70"
        />
        <Image
          src={service.icon}
          alt=""
          width={76}
          height={76}
          className="relative object-contain"
        />
      </div>
      <span className="text-sm text-muted-foreground">{service.index}</span>
      <h3 className="text-2xl font-medium text-foreground transition-colors duration-300">
        {service.title}
      </h3>
      <span className="block h-[2px] w-8 rounded-full bg-brand" />
      <p className="line-clamp-3 text-base text-muted-foreground">{service.description}</p>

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

export function ServicesSection() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Service | null>(null);

  return (
    <section
      id="service"
      className="bg-black px-6 py-16 md:px-12 md:py-24 lg:px-[72px] lg:py-[120px]"
    >
      <CurtainReveal>
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10">
          <Reveal>
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] px-4 py-2 text-sm text-white">
              <Sparkles className="size-4 text-muted-foreground" aria-hidden="true" />
              Our Services
            </span>
          </Reveal>

          <Reveal
            delayMs={100}
            className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between"
          >
            <h2 className="text-4xl font-medium text-white md:text-5xl lg:text-[64px]">
              <span className="font-serif italic tracking-[-0.03em] text-brand">What </span>
              <span className="font-medium">We Do</span>
            </h2>
            <p className="max-w-[450px] text-lg text-muted-foreground md:text-xl">
              We craft digital experiences from idea to launch — blending
              strategy, design, and engineering to build products that
              performs.
            </p>
          </Reveal>

          <div className="relative overflow-hidden rounded-3xl border border-white/10">
            <BackgroundLayer activeId={activeId} />
            <div className="relative grid grid-cols-1 divide-y divide-white/10 md:grid-cols-2 md:divide-x md:divide-y-0 lg:grid-cols-5">
              {services.map((service, i) => (
                <Reveal key={service.id} delayMs={150 + i * 100}>
                  <ServiceCard
                    service={service}
                    onHoverChange={setActiveId}
                    onSelect={setSelected}
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </CurtainReveal>

      <DetailModal
        open={!!selected}
        onClose={() => setSelected(null)}
        index={selected?.index ?? ""}
        title={selected?.title ?? ""}
        description={selected?.details ?? ""}
        icon={
          selected && (
            <Image src={selected.icon} alt="" width={32} height={32} className="object-contain" />
          )
        }
      />
    </section>
  );
}
