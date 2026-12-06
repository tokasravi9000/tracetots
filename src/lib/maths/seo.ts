/** JSON-LD for the maths pages: BreadcrumbList and LearningResource (matching what the page shows). */

const base = () => process.env.APP_URL ?? "http://localhost:3000";

export function breadcrumbJsonLd(crumbs: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${base()}${c.path}` })),
  };
}

export function learningResourceJsonLd(r: { name: string; description: string; path: string; levels: string[]; ages: [number, number]; teaches: string[] }) {
  return {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: r.name,
    description: r.description,
    url: `${base()}${r.path}`,
    inLanguage: "en",
    learningResourceType: "Worksheet",
    educationalLevel: r.levels,
    typicalAgeRange: `${r.ages[0]}-${r.ages[1]}`,
    teaches: r.teaches,
    isAccessibleForFree: true,
    provider: { "@type": "Organization", name: "TraceTots", url: base() },
  };
}

/** `<script type="application/ld+json">` body, safe inside HTML. */
export const jsonLdHtml = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });
