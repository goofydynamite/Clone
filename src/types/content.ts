export interface NavLink {
  label: string;
  href: string;
}

export interface ServiceCard {
  index: string; // "/01"
  title: string;
  description: string;
  icon: "brand-identity" | "ui-ux" | "web-development" | "digital-marketing";
}

export interface StatItem {
  label: string;
  value: string;
}

export interface ProjectCard {
  slug: string;
  eyebrow: string; // e.g. "Landing page design for news platform"
  title: string; // e.g. "The News"
  tags: string[]; // e.g. ["Brand Identity", "Web Development"]
  badgeLabel: string; // e.g. "Honor Mentions"
  badgeDate: string; // e.g. "May 2024"
  image: string;
}

export interface ProcessStep {
  index: number;
  title: string;
  description: string;
  icon: "idea" | "design" | "code" | "launch";
}

export interface TeamMember {
  name: string;
  role: string;
  team: "Leadership" | "Marketing Team" | "Development Team" | string;
  photo: string;
}

export interface PricingTier {
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  ctaLabel: string;
  highlighted?: boolean;
}

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
  avatar: string;
}

export interface FAQItem {
  question: string;
  answer: string;
  defaultOpen?: boolean;
}

export interface FooterLinkGroup {
  heading: string;
  links: { label: string; href: string }[];
}
