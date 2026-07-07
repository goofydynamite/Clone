import { Reveal } from "@/components/Reveal";

interface Stat {
  label: string;
  value: string;
}

const stats: Stat[] = [
  { label: "Projects Launched", value: "140+" },
  { label: "Years Of Experience", value: "10+" },
  { label: "Happy Clients", value: "50+" },
];

export function AboutStats() {
  return (
    <section
      id="about"
      className="bg-black px-6 py-16 md:px-12 md:py-24 lg:px-[72px] lg:py-[120px]"
    >
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-16">
        <Reveal>
          <p className="max-w-3xl text-xl text-foreground/90 md:text-2xl">
            We help ambitious brands and startups build digital products that
            stand out and scale. We believe in working smart, building fast,
            and designing with purpose.
          </p>
        </Reveal>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-12">
          {stats.map((stat, i) => (
            <Reveal key={stat.label} delayMs={100 + i * 100}>
              <div className="flex flex-col gap-4">
                <span className="text-sm text-muted-foreground md:text-base">
                  {stat.label}
                </span>
                <span className="block border-t border-white/10" />
                <span className="text-6xl font-medium text-foreground md:text-7xl lg:text-8xl">
                  {stat.value}
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
