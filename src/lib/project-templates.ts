export type ProjectTemplate = {
  id: string;
  name: string;
  deliverables: string[];
};

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: "website-design",
    name: "Website Design",
    deliverables: [
      "Homepage",
      "Inner pages",
      "Responsive",
      "Animations",
      "SEO",
      "Contact form",
      "Blog",
      "Performance",
    ],
  },
  {
    id: "brand-identity",
    name: "Brand Identity",
    deliverables: [
      "Logo design",
      "Brand guidelines",
      "Color palette",
      "Typography",
    ],
  },
  {
    id: "seo-content",
    name: "SEO & Content",
    deliverables: [
      "SEO audit",
      "Keyword research",
      "Content strategy",
      "On-page optimization",
      "Analytics setup",
    ],
  },
];
