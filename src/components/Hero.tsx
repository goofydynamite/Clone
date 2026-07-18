import { ArrowRight } from "lucide-react"

import { Reveal } from "@/components/Reveal"
import { AnimatedHeadline } from "@/components/AnimatedHeadline"
import { HeroScrollFX } from "@/components/HeroScrollFX"
import { AnimatedGradient } from "@/components/ui/animated-gradient-utils/animated-gradient"
import { Nav } from "@/components/Nav"

const TRACKING_LABEL = ["STRATEGY", "DESIGN", "TECHNOLOGY"]

const HEADLINE_BASE =
  "whitespace-nowrap text-[clamp(40px,5.4vw,68px)] font-medium leading-[1.1] tracking-[-0.02em] text-white"

export function Hero() {
  return (
    <section
      id="hero"
      className="relative isolate w-full overflow-x-hidden bg-background pb-16 sm:pb-20 lg:pb-[80px]"
    >
      {/* Background: animated violet gradient, with the dot grid layered on
          top of it for texture. A section-wide vignette used to live here
          instead of a dot grid alone, but it was centered on the whole
          section while the illustration sits off-center in the right
          column — that mismatch darkened the area around the image
          unevenly (worse on the side farther from the vignette's center)
          and was the real cause of the illustration's edge never blending
          evenly on both sides. */}
      <AnimatedGradient
        config={{ preset: "Violet" }}
        className="-z-30 opacity-75"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-20 bg-gradient-to-b from-background/10 via-transparent to-background"
      />
      <div
        aria-hidden
        data-hero-dotgrid
        className="pointer-events-none absolute inset-0 -z-20 opacity-30"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(124,77,255,0.35) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          backgroundPosition: "center",
        }}
      />

      <HeroScrollFX />

      <Nav />

      <div className="relative mx-auto flex w-full max-w-[1440px] items-center px-6 pt-24 sm:px-10 sm:pt-28 lg:min-h-[calc(100vh-100px)] lg:px-[72px] lg:pt-[100px]">
        <div data-hero-copy className="flex flex-col">
          <Reveal className="mb-6 flex items-center gap-3 text-xs font-medium tracking-[0.3em] text-foreground/70">
            {TRACKING_LABEL.map((word, i) => (
              <span key={word} className="flex items-center gap-3">
                {i > 0 && <span className="size-1 rounded-full bg-brand" />}
                {word}
              </span>
            ))}
          </Reveal>

          <div data-hero-headline>
            <AnimatedHeadline
              className="max-w-[700px]"
              lines={[
                { text: "We craft experiences", variant: "kinetic", className: HEADLINE_BASE },
                {
                  text: "that move the needle.",
                  variant: "stroke",
                  className:
                    "font-cormorant mt-2 whitespace-nowrap text-[clamp(42px,5.6vw,70px)] font-medium italic leading-[1.1] tracking-[-0.02em] text-white",
                },
              ]}
            />
          </div>

          <Reveal delayMs={200}>
            <span className="my-10 block h-[3px] w-16 rounded-full bg-brand" />
          </Reveal>

          <Reveal delayMs={250}>
            <p className="max-w-[520px] text-xl font-normal leading-[1.75] text-[#B3B3B8]">
              Strategy, design and technology — working together to create
              digital experiences that drive real impact.
            </p>
          </Reveal>

          <Reveal delayMs={350} className="mt-10 flex flex-wrap items-center gap-7">
            <a
              href="#service"
              data-hero-cta-1
              className="btn-shimmer flex h-14 items-center gap-2 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#9F6FFF] px-7 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Explore Our Work
              <ArrowRight className="size-4" />
            </a>
            <a
              href="#service"
              data-hero-cta-2
              className="flex items-center gap-2 text-sm font-medium text-white transition-colors hover:text-brand"
            >
              Learn More
              <span className="size-1 rounded-full bg-brand" />
            </a>
          </Reveal>
        </div>
      </div>

      <Reveal
        delayMs={400}
        data-hero-featured
        className="pointer-events-none absolute bottom-8 right-6 z-10 lg:right-16"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm text-white sm:text-base">Featured</span>
          <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-xs text-foreground/80">
            (02)
          </span>
        </div>
      </Reveal>
    </section>
  )
}
