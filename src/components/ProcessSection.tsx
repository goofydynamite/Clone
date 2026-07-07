import { Code2, Lightbulb, Rocket, Wand2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { Reveal } from "@/components/Reveal";

interface ProcessStep {
  index: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

const steps: ProcessStep[] = [
  {
    index: "/01",
    title: "Discover",
    description:
      "Create visual identities that align with your voice and make lasting impressions.",
    icon: Lightbulb,
  },
  {
    index: "/02",
    title: "Design",
    description:
      "Shape powerful experiences with purpose-driven creativity and thoughtful execution.",
    icon: Wand2,
  },
  {
    index: "/03",
    title: "Develop",
    description:
      "Build scalable solutions that bring your vision to life with precision and performance.",
    icon: Code2,
  },
  {
    index: "/04",
    title: "Launch & Grow",
    description:
      "Introduce your brand with impact through strategic rollouts that captivate and convert.",
    icon: Rocket,
  },
];

export function ProcessSection() {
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

        <div className="grid grid-cols-1 divide-y divide-white/10 rounded-3xl border border-white/10 md:grid-cols-2 md:divide-x md:divide-y-0 lg:grid-cols-4">
          {steps.map((step, i) => (
            <Reveal key={step.index} delayMs={150 + i * 100}>
              <div className="group flex h-full flex-col gap-6 p-10 transition-colors duration-300 hover:bg-white/[0.03] md:p-12">
                <div className="flex size-16 items-center justify-center rounded-2xl bg-white/[0.07] p-4">
                  <step.icon className="size-8 text-muted-foreground" aria-hidden="true" />
                </div>
                <span className="text-sm text-muted-foreground">{step.index}</span>
                <h3 className="text-2xl font-medium text-foreground transition-colors duration-300 group-hover:text-white">
                  {step.title}
                </h3>
                <span className="block h-[2px] w-8 rounded-full bg-brand" />
                <p className="text-base text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
