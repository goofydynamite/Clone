"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

interface Project {
  image: string;
  eyebrow: string;
  title: string;
  tags: [string, string];
  credentials: [string, string];
}

const projects: Project[] = [
  {
    image: "/images/2atPLR2IqGGvLEIP5GYe8EnOOeo.png",
    eyebrow: "Landing page design for news platform",
    title: "The News",
    tags: ["Brand Identity", "Web Development"],
    credentials: ["Honor Mentions — May 2024", "UI/UX Featured — July 2024"],
  },
  {
    image: "/images/NH3j2ImSbnpK9zkiaepQLR9qlY.png",
    eyebrow: "Futuristic scene with a sleek VR headset",
    title: "Virtual Reality Encounter",
    tags: ["Brand Identity", "SEO"],
    credentials: ["Honor Mentions — March 2024", "UI/UX Featured — August 2024"],
  },
  {
    image: "/images/i1M8Jv2eLyenDXYjYmMXoV0by4.png",
    eyebrow: "New brand identity theo UK Theo Agency",
    title: "Theo Agency Re-branding",
    tags: ["Web & App Design", "Responsive Frontends"],
    credentials: ["Honor Mentions — June 2024", "UI/UX Featured — August 2024"],
  },
];

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function ProjectCard({ project }: { project: Project }) {
  return (
    <div className="relative aspect-[16/10] w-[75vw] max-w-[900px] shrink-0 overflow-hidden rounded-3xl lg:w-[75vw]">
      <Image
        src={project.image}
        alt={project.title}
        fill
        className="object-cover"
        sizes="75vw"
      />

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/70 via-black/20 to-transparent"
      />

      <div className="glass3d absolute right-4 top-4 flex flex-col gap-1 rounded-xl p-3">
        {project.credentials.map((line) => (
          <span key={line} className="text-xs text-muted-foreground">
            {line}
          </span>
        ))}
      </div>

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-6 md:p-8">
        <div className="flex flex-col gap-2">
          <span className="text-sm text-muted-foreground">{project.eyebrow}</span>
          <h3 className="text-3xl font-medium text-foreground md:text-4xl">
            {project.title}
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {project.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/10 bg-white/[0.07] px-3 py-1 text-xs text-white"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProjectsShowcase() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [x, setX] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let rafId: number | null = null;

    const update = () => {
      rafId = null;

      const wrapper = wrapperRef.current;
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!wrapper || !viewport || !track) return;

      if (window.innerWidth < 1024) {
        setX(0);
        return;
      }

      const rect = wrapper.getBoundingClientRect();
      const scrollableHeight = rect.height - window.innerHeight;
      const progress =
        scrollableHeight > 0
          ? clamp(-rect.top / scrollableHeight, 0, 1)
          : 0;

      const viewportWidth = viewport.clientWidth;
      const trackWidth = track.scrollWidth;
      const maxOffset = Math.max(trackWidth - viewportWidth, 0);

      setX(-progress * maxOffset);
    };

    const onScrollOrResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize);

    return () => {
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section id="projects" className="bg-background">
      <div ref={wrapperRef} className="relative hidden h-[300vh] lg:block">
        <div
          ref={viewportRef}
          className="sticky top-0 flex h-screen items-center overflow-hidden"
        >
          <div
            ref={trackRef}
            className="flex gap-8 px-6 md:px-12 lg:px-[72px]"
            style={{ transform: `translateX(${x}px)` }}
          >
            {projects.map((project) => (
              <ProjectCard key={project.title} project={project} />
            ))}
          </div>
        </div>
      </div>

      <div className="flex gap-6 overflow-x-auto px-6 py-16 snap-x snap-mandatory lg:hidden">
        {projects.map((project) => (
          <div key={project.title} className="w-[85vw] shrink-0 snap-center">
            <ProjectCard project={project} />
          </div>
        ))}
      </div>

      <div className="flex justify-center pb-16 pt-8 lg:pb-24 lg:pt-0">
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-black transition-transform duration-300 hover:scale-105"
        >
          View All Projects
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
