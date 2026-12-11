/*
 * Content collections the admin can edit. Each item is stored in the exact shape the frontend data
 * file uses (frontend/src/data/*), so the site renders it with no UI changes.
 * `tag` is the frontend cache tag refreshed after an edit.
 */
export const COLLECTIONS = {
  projects: { label: "Projects", page: "Work", description: "Case studies on the Work page and in the menu." },
  services: { label: "Services", page: "Services", description: "Service panels on the Services page." },
  processSteps: { label: "Process steps", page: "Services", description: "How a project runs, step by step." },
  engagements: { label: "Engagements", page: "Services", description: "Ways to work together." },
  serviceFaqs: { label: "FAQs", page: "Services", description: "Questions and answers on the Services page." },
  experience: { label: "Experience", page: "About", description: "Timeline of roles on the About page." },
  skills: { label: "Skills", page: "About", description: "Skill groups on the About page." },
  certifications: { label: "Certifications", page: "About / Certifications", description: "Certificates with IDs and PDFs." },
  awards: { label: "Awards", page: "About", description: "Awards and recognition." },
  principles: { label: "Principles", page: "About", description: "How I work panels." },
  aboutStats: { label: "About stats", page: "About", description: "Numbers in the About intro." },
} as const;

export type CollectionKey = keyof typeof COLLECTIONS;

export const isCollection = (v: string): v is CollectionKey => Object.hasOwn(COLLECTIONS, v);

export const tagFor = (key: CollectionKey) => `content:${key}`;
