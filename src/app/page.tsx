import { Hero } from "@/components/Hero";
import { ScatterIntro } from "@/components/ScatterIntro";
import { CollisionSection } from "@/components/CollisionSection";
import { ServicesSection } from "@/components/ServicesSection";
import { AboutStats } from "@/components/AboutStats";
import { ProjectsShowcase } from "@/components/ProjectsShowcase";
import { ProcessSection } from "@/components/ProcessSection";
import { FinalCtaSection } from "@/components/FinalCtaSection";
import { GlobeSection } from "@/components/GlobeSection";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <ScatterIntro />
      <Hero />
      <CollisionSection />
      <ServicesSection />
      <AboutStats />
      <ProjectsShowcase />
      <ProcessSection />
      <FinalCtaSection />
      <GlobeSection />
    </main>
  );
}
