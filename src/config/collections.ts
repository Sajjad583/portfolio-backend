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
  companies: { label: "Companies", page: "About", description: "Company websites and logos used in the experience timeline." },
  homeProjects: { label: "Home projects", page: "Home", description: "Featured projects in the home page gallery." },
  homeServices: { label: "Home services", page: "Home", description: "Service panels on the home page." },
  homeStats: { label: "Home stats", page: "Home", description: "Numbers in the home page band." },
  homeSkills: { label: "Skills marquee", page: "Home", description: "Logos in the scrolling skills strip (name + SVG path)." },
  homeAiTools: { label: "AI toolkit", page: "Home", description: "AI tools pinned on the hero clipboard." },
  homeRoles: { label: "Hero roles", page: "Home", description: "Rotating role words in the hero." },
  homeBullets: { label: "Hero bullets", page: "Home", description: "Numbered points in the hero band." },
  homeThoughts: { label: "Hero thoughts", page: "Home", description: "Thoughts typed out over the portrait." },
  socialLinks: { label: "Social links", page: "Menu / Footer", description: "Email, WhatsApp and LinkedIn links." },
  resumeStats: { label: "Résumé stats", page: "Résumé", description: "Numbers in the résumé header." },
  resumeSkills: { label: "Résumé skills", page: "Résumé", description: "Core skills rows." },
  resumeExperience: { label: "Résumé experience", page: "Résumé", description: "Roles with bullet points." },
  resumeAwards: { label: "Résumé awards", page: "Résumé", description: "Awards list." },
  resumeLanguages: { label: "Résumé languages", page: "Résumé", description: "Languages and levels." },
  resumeCerts: { label: "Résumé certificates", page: "Résumé", description: "Certificates list." },
  contactChannels: { label: "Contact channels", page: "Contact", description: "Email, WhatsApp, LinkedIn and phone cards." },
  meetingTypes: { label: "Meeting types", page: "Contact", description: "Meeting options in the booking form." },
  meetingFormats: { label: "Meeting formats", page: "Contact", description: "Call formats (Google Meet, Zoom…)." },
  projectTypes: { label: "Project types", page: "Contact", description: "Project choices in the booking form." },
  budgets: { label: "Budgets", page: "Contact", description: "Budget choices in the booking form." },
  settings: { label: "Settings & page text", page: "All pages", description: "Site details, page headers, home, résumé and booking text." },
} as const;

export type CollectionKey = keyof typeof COLLECTIONS;

export const isCollection = (v: string): v is CollectionKey => Object.hasOwn(COLLECTIONS, v);

export const tagFor = (key: CollectionKey) => `content:${key}`;
