import { Reveal } from "@/components/Reveal"
import GlobeUI from "@/components/GlobeUI"

export function GlobeSection() {
  return (
    <section
      id="global-reach"
      className="relative w-full overflow-x-hidden bg-background py-24 sm:py-28 lg:py-32"
    >
      <div className="relative mx-auto w-full max-w-[1440px] px-6 sm:px-10 lg:px-[72px]">
        <Reveal className="mx-auto mb-12 max-w-2xl text-center">
          <span className="mb-4 inline-block rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5 text-xs font-medium tracking-[0.2em] text-foreground/70">
            GLOBAL REACH
          </span>
          <h2 className="text-[clamp(28px,3.6vw,44px)] font-medium leading-[1.15] tracking-[-0.02em] text-white">
            Working with teams,{" "}
            <span className="font-cormorant italic text-[#7C3AED]">
              everywhere.
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-[520px] text-base leading-[1.75] text-[#B3B3B8]">
            Drag to rotate, or switch to the flat map view — our clients and
            collaborators span every continent.
          </p>
        </Reveal>

        <Reveal delayMs={150}>
          <div className="mx-auto h-[340px] w-full max-w-[1000px] overflow-hidden rounded-2xl border border-white/10 bg-black/20 sm:h-[420px] lg:h-[520px]">
            <GlobeUI />
          </div>
        </Reveal>
      </div>
    </section>
  )
}
