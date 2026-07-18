"use client";

import { Fragment, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { ShareButtons } from "@/components/ShareButtons";
import { AnimatedGradient } from "@/components/ui/animated-gradient-utils/animated-gradient";

const tickerItems = [
  "Website Development",
  "Mobile Apps",
  "SEO",
  "Paid Ads",
  "Branding",
  "UI/UX Design",
  "Automation",
];

export function FinalCtaSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const eyebrowRef = useRef<HTMLSpanElement>(null);
  const paragraphRef = useRef<HTMLParagraphElement>(null);
  const ctaRowRef = useRef<HTMLDivElement>(null);
  const shareRowRef = useRef<HTMLDivElement>(null);
  const bookBtnRef = useRef<HTMLAnchorElement>(null);
  const bookArrowRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const words = headlineRef.current?.querySelectorAll(".cta-word");
      const ctaChildren = ctaRowRef.current ? Array.from(ctaRowRef.current.children) : [];
      const shareChildren = shareRowRef.current ? Array.from(shareRowRef.current.children) : [];

      // One timeline drives the whole block in sequence -- eyebrow, then
      // the headline's word-by-word reveal, then paragraph, CTAs, and the
      // share row -- instead of each piece animating independently on its
      // own trigger.
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 75%",
          once: true,
        },
      });

      tl.fromTo(
        eyebrowRef.current,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }
      );

      if (words?.length) {
        tl.fromTo(
          words,
          { opacity: 0, y: "0.6em", rotate: 2, filter: "blur(6px)" },
          {
            opacity: 1,
            y: "0em",
            rotate: 0,
            filter: "blur(0px)",
            duration: 0.7,
            stagger: 0.04,
            ease: "power3.out",
          },
          "-=0.2"
        );
      }

      tl.fromTo(
        paragraphRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" },
        "-=0.35"
      );

      if (ctaChildren.length) {
        tl.fromTo(
          ctaChildren,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: "power2.out" },
          "-=0.3"
        );
      }

      if (shareChildren.length) {
        tl.fromTo(
          shareChildren,
          { opacity: 0, y: 12, scale: 0.9 },
          { opacity: 1, y: 0, scale: 1, duration: 0.4, stagger: 0.05, ease: "back.out(2)" },
          "-=0.2"
        );
      }

      // Idle glow pulse on the primary button -- draws the eye back to it
      // even once the entrance animation is long done, rather than the
      // button just sitting static forever.
      if (bookBtnRef.current) {
        gsap.fromTo(
          bookBtnRef.current,
          { boxShadow: "0 0 0 0px rgba(124,77,255,0.45)" },
          {
            boxShadow: "0 0 0 12px rgba(124,77,255,0)",
            duration: 1.6,
            repeat: -1,
            ease: "sine.out",
            delay: 1,
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  function handleBookEnter() {
    gsap.to(bookArrowRef.current, { x: 4, duration: 0.3, ease: "power2.out" });
  }
  function handleBookLeave() {
    gsap.to(bookArrowRef.current, { x: 0, duration: 0.3, ease: "power2.out" });
  }

  const headline = "Let’s build your digital future.";

  return (
    <section
      ref={sectionRef}
      id="final-cta"
      className="relative overflow-hidden bg-[#1a0b3d]"
    >
      {/* Same animated gradient shader as Hero, but with distortion/swirl
          pushed further -- turns the usual slow drifting violet clouds into
          something closer to licking flame turbulence while staying on the
          same purple palette as the rest of the page. */}
      <AnimatedGradient
        config={{
          preset: "custom",
          color1: "#0a0018",
          color2: "#2d0f5c",
          color3: "#7c4dff",
          rotation: -30,
          proportion: 55,
          scale: 0.5,
          speed: 22,
          distortion: 55,
          swirl: 95,
          swirlIterations: 12,
          softness: 90,
          offset: 200,
          shape: "Edge",
          shapeSize: 40,
        }}
        className="opacity-90"
      />
      <div className="pointer-events-none absolute inset-0 bg-black/25" />

      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-6 py-24 md:px-12 md:py-32 lg:px-[72px] lg:py-[140px]">
        <span
          ref={eyebrowRef}
          className="w-fit font-mono text-xs uppercase tracking-[0.2em] text-white/60"
        >
          Start the conversation
        </span>

        <div className="flex flex-col gap-6">
          <h2
            ref={headlineRef}
            className="max-w-4xl overflow-hidden text-4xl font-black leading-[1.05] text-white md:text-6xl lg:text-[80px]"
          >
            {headline.split(" ").map((word, i, words) => (
              <Fragment key={i}>
                <span className="inline-block overflow-hidden pb-[0.1em]">
                  <span className="cta-word inline-block">{word}</span>
                </span>
                {/* A trailing space inside the word's overflow-hidden
                    inline-block box gets collapsed to zero width by the
                    browser -- rendering it here instead, as a plain sibling
                    text node, keeps it from being swallowed. */}
                {i < words.length - 1 ? " " : ""}
              </Fragment>
            ))}
          </h2>
          <p ref={paragraphRef} className="max-w-xl text-lg text-white/60 md:text-xl">
            Book a free, no-pressure consultation. We&rsquo;ll show you
            exactly where the biggest growth opportunities are.
          </p>
        </div>

        <div ref={ctaRowRef} className="flex flex-wrap items-center gap-6">
          <Link
            ref={bookBtnRef}
            href="/contact"
            onMouseEnter={handleBookEnter}
            onMouseLeave={handleBookLeave}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-7 py-4 text-sm font-medium text-white transition-transform duration-300 hover:-translate-y-0.5"
          >
            Book consultation
            <span ref={bookArrowRef} className="inline-flex">
              <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </Link>
          <a
            href="#services"
            className="inline-flex items-center gap-2 text-sm font-medium text-white/80 underline-offset-4 hover:text-white hover:underline"
          >
            View services
          </a>
        </div>

        <div className="flex flex-col gap-3">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-white/40">
            Share this
          </span>
          <div ref={shareRowRef}>
            <ShareButtons title="Let’s build your digital future — Elif Studio" />
          </div>
        </div>
      </div>

      <div className="relative border-t border-white/10 bg-black py-5">
        <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap">
          {[...Array(2)].map((_, loopIndex) => (
            <div key={loopIndex} className="flex items-center gap-8">
              {tickerItems.map((item) => (
                <span key={item} className="flex items-center gap-8">
                  <span className="text-2xl font-bold uppercase tracking-tight text-white/80 md:text-3xl">
                    {item}
                  </span>
                  <Sparkles
                    className="size-5 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
