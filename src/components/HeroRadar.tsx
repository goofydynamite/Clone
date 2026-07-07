import Image from "next/image";

export function HeroRadar() {
  return (
    <div className="relative aspect-[1448/1086] w-full">
      <Image
        src="/images/hero-radar.png"
        alt="Radar illustration with Engage, Grow, and Impact callouts"
        fill
        priority
        className="object-contain mix-blend-screen"
        sizes="(min-width: 1024px) 640px, 90vw"
        style={{
          // `farthest-corner` (the default for an unsized "ellipse at
          // center") scales the gradient to reach every corner of the box
          // evenly, regardless of aspect ratio — a fixed percentage size
          // (e.g. "75% 75%") does NOT reach corners evenly on a non-square
          // box, which is why only one side ever faded correctly before.
          maskImage:
            "radial-gradient(ellipse farthest-corner at center, black 80%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse farthest-corner at center, black 80%, transparent 100%)",
        }}
      />
    </div>
  );
}
