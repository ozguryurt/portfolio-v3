import { localizedPath } from "./localeRouting";
import type { SiteRoute } from "./localeRouting";
import { SITE_URL } from "./profile";
import { translations } from "./translations";

export function pageMeta({ language, page }: SiteRoute) {
  const copy = translations[language];
  const archive = page === "projects";
  return {
    title: archive ? copy.archiveTitle : copy.metaTitle,
    description: archive ? copy.archiveDescription : copy.description,
    canonical: SITE_URL + localizedPath(language, page),
    alternates: {
      tr: SITE_URL + localizedPath("tr", page),
      en: SITE_URL + localizedPath("en", page),
      // Visitors without a matching language get English, as in resolveRoute.
      "x-default": SITE_URL + localizedPath("en", page),
    },
  };
}

// Prerendered pages already carry these tags; client-side navigation keeps
// them in step with the visible page.
export function applyPageMeta(route: SiteRoute) {
  const meta = pageMeta(route);
  document.documentElement.lang = route.language;
  document.title = meta.title;
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute("content", meta.description);
  document
    .querySelector('link[rel="canonical"]')
    ?.setAttribute("href", meta.canonical);
  Object.entries(meta.alternates).forEach(([language, href]) =>
    document
      .querySelector(`link[rel="alternate"][hreflang="${language}"]`)
      ?.setAttribute("href", href),
  );
}
