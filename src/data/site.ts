export const SITE_URL = "https://www.garufidesigns.com";

export const site = {
  name: "Garufi Designs",
  legalName: "Garufi Designs",
  url: SITE_URL,
  locale: "en",
  email: "garufides@gmail.com",
  founder: "Gustavo Garufi",
  description:
    "Independent software development studio operated by Gustavo Garufi. Full-stack development, backend services and APIs, business automation and data engineering, architecture and modernization, with Unity and XR as additional capabilities.",
  availability:
    "Available for freelance projects, ongoing B2B contracts, technical consultancy and remote software engineering roles.",
  availabilityShort:
    "Freelance projects, B2B contracts and consultancy. Open to remote engineering roles.",
  geography:
    "Based in Malta and Italy, available for remote software development projects worldwide and on-site engagements across the European Union by arrangement.",
  geographyShort:
    "Based in Malta and Italy · Remote worldwide · EU on-site by arrangement",
  areaServed: ["Worldwide", "European Union", "Malta", "Italy"],
  sameAs: [
    "https://www.linkedin.com/in/gustavo-garufi/",
    "https://github.com/GustavoGarufi",
  ],
  profiles: {
    linkedin: "https://www.linkedin.com/in/gustavo-garufi/",
    github: "https://github.com/GustavoGarufi",
    telegram: "https://t.me/Garufi_Designs",
    whatsapp: "https://wa.me/35677598579",
    cv: "/cv/gustavo-garufi-cv.pdf",
  },
  ids: {
    website: `${SITE_URL}/#website`,
    organization: `${SITE_URL}/#organization`,
    person: `${SITE_URL}/#person`,
  },
} as const;

export const pages = [
  {
    path: "/",
    title: "Full-Stack Software Developer — Garufi Designs",
    description:
      "Independent studio operated by Gustavo Garufi. Full-stack development, backend services and APIs, business automation, architecture and modernization, with Unity and XR as additional capabilities.",
    ogImage: "/og/home.jpg",
  },
  {
    path: "/about/",
    title: "Gustavo Garufi — Full-Stack Software Developer",
    description:
      "Gustavo Garufi is the founder of Garufi Designs, an independent software development studio available for freelance projects, consultancy and remote software engineering roles.",
    ogImage: "/og/about.jpg",
  },
  {
    path: "/contact/",
    title: "Hire a Freelance Software Developer — Garufi Designs",
    description:
      "Contact Gustavo Garufi at Garufi Designs for freelance software development, ongoing contracts, technical consultancy or remote software engineering roles.",
    ogImage: "/og/contact.jpg",
  },
  {
    path: "/services/",
    title: "Freelance Software Development Services — Garufi Designs",
    description:
      "Freelance software development from Garufi Designs: full-stack Laravel and PHP, Python automation and APIs, custom WordPress, and Unity XR as an additional capability.",
    ogImage: "/og/services.jpg",
  },
  {
    path: "/services/vr-xr-development/",
    title: "Freelance VR & Unity Developer — Garufi Designs",
    description:
      "Hire a freelance VR developer for Unity XR and Meta Quest work, including hand tracking, multiplayer networking and physics-based gameplay.",
    ogImage: "/og/vr-xr.jpg",
  },
  {
    path: "/services/full-stack-development/",
    title: "Freelance Laravel & PHP Developer — Garufi Designs",
    description:
      "Freelance Laravel and full-stack software development with PHP, JavaScript, REST APIs and MariaDB. Custom web applications, modernization and ongoing engineering support.",
    ogImage: "/og/full-stack.jpg",
  },
  {
    path: "/services/business-automation/",
    title: "Python Automation & API Integration Developer — Garufi Designs",
    description:
      "Python automation developer for web scraping, data collection, scheduled processing and API integration, with Laravel, Docker and operational safeguards.",
    ogImage: "/og/automation.jpg",
  },
  {
    path: "/services/wordpress-development/",
    title: "Freelance WordPress & Plugin Developer — Garufi Designs",
    description:
      "Custom WordPress development, theme and plugin work, migrations and maintenance from an independent developer with commercial WordPress and PHP experience.",
    ogImage: "/og/wordpress.jpg",
  },
  {
    path: "/work/scratch/",
    title: "Scratch — VR Billiards for Meta Quest",
    description:
      "Scratch is an independent VR billiards game for Meta Quest, built by Gustavo Garufi in Unity and C# with hand tracking, multiplayer and physics-based gameplay.",
    ogImage: "/og/scratch.jpg",
  },
  {
    path: "/work/xr-radar/",
    title: "XR Radar — Catalog of Public XR Software",
    description:
      "XR Radar is a self-hosted software discovery and analytics platform built by Gustavo Garufi with Laravel, Python FastAPI, PostgreSQL and Docker Compose. The source is publicly available.",
    ogImage: "/og/xr-radar.jpg",
  },
] as const;

export function pageByPath(path: string) {
  const normalized = path.endsWith("/") || path === "/" ? path : `${path}/`;
  const page = pages.find((item) => item.path === normalized || item.path === path);
  if (!page) {
    throw new Error(`Unknown page path: ${path}`);
  }
  return page;
}

export function absoluteUrl(path: string) {
  if (path.startsWith("http")) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
