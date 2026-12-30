import { absoluteUrl, site } from "./site";

type JsonLd = Record<string, unknown>;

export function organizationNode(): JsonLd {
  return {
    "@type": "Organization",
    "@id": site.ids.organization,
    name: site.name,
    url: site.url,
    email: site.email,
    description: site.description,
    founder: { "@id": site.ids.person },
    areaServed: [...site.areaServed],
    sameAs: [...site.sameAs],
    logo: absoluteUrl("/apple-touch-icon.png"),
    image: absoluteUrl("/og/home.jpg"),
  };
}

export function personNode(): JsonLd {
  return {
    "@type": "Person",
    "@id": site.ids.person,
    name: site.founder,
    url: absoluteUrl("/about/"),
    email: site.email,
    jobTitle: "Founder and Software Developer",
    worksFor: { "@id": site.ids.organization },
    image: absoluteUrl("/portrait/gustavo.jpg"),
    sameAs: [...site.sameAs],
    knowsAbout: [
      "PHP",
      "Laravel",
      "JavaScript",
      "Python",
      "WordPress",
      "REST APIs",
      "Business automation",
      "Docker",
      "Unity",
      "C#",
      "XR development",
      "Software architecture",
      "Legacy modernization",
    ],
  };
}

export function websiteNode(): JsonLd {
  return {
    "@type": "WebSite",
    "@id": site.ids.website,
    name: site.name,
    url: site.url,
    description: site.description,
    inLanguage: "en",
    publisher: { "@id": site.ids.organization },
    about: { "@id": site.ids.person },
  };
}

export function breadcrumbNode(
  items: { name: string; path: string }[],
): JsonLd {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function graph(nodes: JsonLd[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [websiteNode(), organizationNode(), personNode(), ...nodes],
  };
}
