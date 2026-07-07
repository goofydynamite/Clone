import { Hero } from "@/components/Hero";
import { Nav } from "@/components/Nav";
import { ServicesSection } from "@/components/ServicesSection";
import { AboutStats } from "@/components/AboutStats";
import { ProjectsShowcase } from "@/components/ProjectsShowcase";
import { ProcessSection } from "@/components/ProcessSection";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-background">
      <Nav />
      <Hero />
      <ServicesSection />
      <AboutStats />
      <ProjectsShowcase />
      <ProcessSection />
    </main>
  );
}
