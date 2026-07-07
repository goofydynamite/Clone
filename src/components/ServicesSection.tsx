import Image from "next/image";
import { Sparkles } from "lucide-react";

import { Reveal } from "@/components/Reveal";

interface Service {
  index: string;
  title: string;
  description: string;
  icon: string;
}

const services: Service[] = [
  {
    index: "/01",
    title: "Brand Identity",
    description:
      "Create visual identities that align with your voice and make lasting impressions.",
    icon: "/images/kSNWwZnlXmObrxxkf8A0ATWAqUM-tinted.png",
  },
  {
    index: "/02",
    title: "UI/UX Design",
    description:
      "Focus on user-first interfaces that are both beautiful, intiative, and purposes.",
    icon: "/images/9I7Qx7g7CBfFZ73OXVEkVFSQ-tinted.png",
  },
  {
    index: "/03",
    title: "Web Development",
    description:
      "Develop high-performance websites and apps built to grow with you.",
    icon: "/images/8k6Berw12UVQksnDsQX0hgMEs-tinted.png",
  },
  {
    index: "/04",
    title: "Digital Marketing",
    description:
      "Craft data-driven campaigns that attract, engage, and convert — across channels.",
    icon: "/images/zPbOW46xOX0IqHUqx1WsHTkDEeo-tinted.png",
  },
];

export function ServicesSection() {
  return (
    <section
      id="service"
      className="bg-black px-6 py-16 md:px-12 md:py-24 lg:px-[72px] lg:py-[120px]"
    >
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

        <div className="grid grid-cols-1 divide-y divide-white/10 rounded-3xl border border-white/10 md:grid-cols-2 md:divide-x md:divide-y-0 lg:grid-cols-4">
          {services.map((service, i) => (
            <Reveal key={service.index} delayMs={150 + i * 100}>
              <div className="group flex h-full flex-col gap-6 p-10 transition-colors duration-300 hover:bg-white/[0.03] md:p-12">
                <div className="relative flex size-24 items-center justify-center transition-transform duration-300 group-hover:scale-105">
                  {/* decorative glow shape behind the icon, shared across all 4 cards */}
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
                <h3 className="text-2xl font-medium text-foreground transition-colors duration-300 group-hover:text-white">
                  {service.title}
                </h3>
                <span className="block h-[2px] w-8 rounded-full bg-brand" />
                <p className="line-clamp-3 text-base text-muted-foreground">
                  {service.description}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
