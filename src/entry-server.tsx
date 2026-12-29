// Build-time only: turns each route into complete HTML for scripts/prerender.mjs.
import { StrictMode } from "react";
import { prerender } from "react-dom/static";
import { SiteProvider } from "./SiteContext";
import Site from "./SiteView";
import { LANGUAGE_KEY, localizedPath } from "./localeRouting";
import type { Language, Page, SiteRoute } from "./localeRouting";
import { profile, SITE_URL } from "./profile";
import { seedProjects } from "./projects";
import type { Project } from "./projects";
import { pageMeta } from "./seo";
import { translations } from "./translations";

export type PageAssets = { styles: string[]; scripts: string[] };
type Output = { file: string; content: string };

const languages: Language[] = ["tr", "en"];
const pages: Page[] = ["home", "projects"];
const locales = { tr: "tr_TR", en: "en_US" };
const fullName = `${profile.name} ${profile.surname}`;
const jobTitle = { tr: "Yazılım Geliştirici", en: "Software Developer" };

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const json = (value: unknown) =>
  JSON.stringify(value).replaceAll("<", "\\u003c");
const absolute = (path: string) => new URL(path, SITE_URL).href;

function structuredData(route: SiteRoute, projects: Project[]) {
  const { language, page } = route;
  const copy = translations[language];
  const meta = pageMeta(route);
  const homeUrl = absolute(localizedPath(language, "home"));
  const personId = `${SITE_URL}/#person`;
  const websiteId = `${SITE_URL}/#website`;
  const person = {
    "@type": "Person",
    "@id": personId,
    name: fullName,
    givenName: profile.name,
    familyName: profile.surname,
    url: `${SITE_URL}/`,
    image: absolute("/avatar.webp"),
    jobTitle: jobTitle[language],
    description: copy.description,
    email: `mailto:${profile.email}`,
    address: { "@type": "PostalAddress", addressCountry: "TR" },
    knowsAbout: [
      ...new Set(copy.services.flatMap(({ title, tags }) => [title, ...tags])),
    ],
    sameAs: [profile.github, profile.linkedin],
    makesOffer: copy.services.map(({ title, text }) => ({
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: title,
        description: text,
        provider: { "@id": personId },
      },
    })),
  };
  const website = {
    "@type": "WebSite",
    "@id": websiteId,
    url: `${SITE_URL}/`,
    name: fullName,
    inLanguage: languages,
    publisher: { "@id": personId },
  };
  const shared = {
    "@id": `${meta.canonical}#webpage`,
    url: meta.canonical,
    name: meta.title,
    description: meta.description,
    inLanguage: language,
    isPartOf: { "@id": websiteId },
  };
  const pageNodes =
    page === "home"
      ? [{ "@type": "ProfilePage", ...shared, mainEntity: { "@id": personId } }]
      : [
          {
            "@type": "CollectionPage",
            ...shared,
            about: { "@id": personId },
            breadcrumb: { "@id": `${meta.canonical}#breadcrumb` },
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: projects.length,
              itemListElement: projects.map((project, index) => ({
                "@type": "ListItem",
                position: index + 1,
                item: {
                  "@type": "CreativeWork",
                  name: project.name,
                  image: absolute(project.images[0]),
                  creator: { "@id": personId },
                  ...(project.url && { url: project.url }),
                },
              })),
            },
          },
          {
            "@type": "BreadcrumbList",
            "@id": `${meta.canonical}#breadcrumb`,
            itemListElement: [
              { "@type": "ListItem", position: 1, name: copy.home, item: homeUrl },
              {
                "@type": "ListItem",
                position: 2,
                name: copy.allProjectsTitle,
                item: meta.canonical,
              },
            ],
          },
        ];
  return {
    "@context": "https://schema.org",
    "@graph": [website, person, ...pageNodes],
  };
}

function headTags(route: SiteRoute, projects: Project[]) {
  const { language, page } = route;
  const meta = pageMeta(route);
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  const image = `${SITE_URL}/og-${language}.jpg`;
  const other = language === "tr" ? "en" : "tr";
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta name="author" content="${fullName}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />`,
    `<link rel="canonical" href="${meta.canonical}" />`,
    ...Object.entries(meta.alternates).map(
      ([code, href]) =>
        `<link rel="alternate" hreflang="${code}" href="${href}" />`,
    ),
    `<meta property="og:type" content="${page === "home" ? "profile" : "website"}" />`,
    `<meta property="og:site_name" content="${fullName}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${meta.canonical}" />`,
    `<meta property="og:locale" content="${locales[language]}" />`,
    `<meta property="og:locale:alternate" content="${locales[other]}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${title}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">${json(structuredData(route, projects))}</script>`,
  ];
}

async function renderPage(
  template: string,
  route: SiteRoute,
  projects: Project[],
  rawProjects: unknown,
  assets: PageAssets,
  extraHead = "",
) {
  const { prelude } = await prerender(
    <StrictMode>
      <SiteProvider initialRoute={route}>
        <Site />
      </SiteProvider>
    </StrictMode>,
    // Keep the whole page inline; outlined parts would need JavaScript to show.
    {
      progressiveChunkSize: Number.POSITIVE_INFINITY,
      onError: (error) => {
        throw error;
      },
    },
  );
  let markup = await new Response(prelude).text();
  // React emits image preloads before the markup. They belong in <head>.
  const preloads = markup.match(/^(?:<link [^>]*>)+/)?.[0] ?? "";
  markup = markup.slice(preloads.length);
  if (!markup.includes("<main") || /<template|\$RC\(/.test(markup))
    throw new Error(`Incomplete markup: ${route.language}/${route.page}`);

  const replacements: [RegExp | string, string][] = [
    [/<html lang="[^"]*">/, `<html lang="${route.language}">`],
    [
      /<!--page-meta-->[\s\S]*<!--\/page-meta-->/,
      [extraHead, preloads, ...headTags(route, projects)]
        .filter(Boolean)
        .join("\n    "),
    ],
    // Page styles must follow the shared stylesheet that Vite adds to <head>.
    [
      "</head>",
      [
        ...assets.scripts.map(
          (href) => `  <link rel="modulepreload" crossorigin href="${href}">`,
        ),
        ...assets.styles.map(
          (href) => `    <link rel="stylesheet" crossorigin href="${href}">`,
        ),
        "  </head>",
      ].join("\n"),
    ],
    [
      '<div id="root"></div>',
      `<div id="root" data-route="${route.language}:${route.page}">${markup}</div>\n    <script type="application/json" id="projects-data">${json(rawProjects)}</script>`,
    ],
  ];
  return replacements.reduce((html, [target, value]) => {
    if (typeof target === "string" ? !html.includes(target) : !target.test(html))
      throw new Error(`index.html is missing ${target}`);
    return html.replace(target, () => value);
  }, template);
}

// "/" holds the Turkish home page. English visitors move to /en/ before paint.
const rootRedirect = `<script>(function(){var l;try{l=localStorage.getItem("${LANGUAGE_KEY}")}catch(e){}if(l!=="tr"&&l!=="en")l=(navigator.languages||[navigator.language]).map(function(t){return t.toLowerCase().split("-")[0]}).find(function(t){return t==="tr"||t==="en"})||"en";if(l==="en"&&location.pathname==="/"){document.documentElement.style.visibility="hidden";location.replace("/en/"+location.search+location.hash)}})()</script>`;

function sitemap(date: string) {
  const urls = pages.flatMap((page) =>
    languages.map((language) => {
      const { canonical, alternates } = pageMeta({ language, page });
      const links = Object.entries(alternates).map(
        ([code, href]) =>
          `    <xhtml:link rel="alternate" hreflang="${code}" href="${href}"/>`,
      );
      return `  <url>\n    <loc>${canonical}</loc>\n    <lastmod>${date}</lastmod>\n${links.join("\n")}\n  </url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
}

// Plain-text summary for language models: https://llmstxt.org
function llmsText(projects: Project[]) {
  const { tr, en } = translations;
  const link = (language: Language, page: Page) =>
    pageMeta({ language, page }).canonical;
  return `# ${fullName}

> ${en.description}

${en.aboutText}

## Services

${en.services.map(({ title, text }) => `- **${title}**: ${text}`).join("\n")}

## How projects run

${en.steps.map(([title, text], index) => `${index + 1}. **${title}**: ${text}`).join("\n")}

## Live projects

${projects
  .filter(({ url }) => url)
  .map(({ name, url }) => `- [${name}](${url})`)
  .join("\n")}

The full archive lists ${projects.length} projects: [${en.allProjectsTitle}](${link("en", "projects")})

## Pages

- [Home (English)](${link("en", "home")}): ${en.description}
- [Projects (English)](${link("en", "projects")}): ${en.archiveDescription}
- [Ana sayfa (Türkçe)](${link("tr", "home")}): ${tr.description}
- [Projeler (Türkçe)](${link("tr", "projects")}): ${tr.archiveDescription}

## Contact

- Email: ${profile.email}
- GitHub: ${profile.github}
- LinkedIn: ${profile.linkedin}
- Location: Türkiye, working remotely worldwide

## Türkçe özet

${tr.aboutText}

${tr.services.map(({ title, text }) => `- **${title}**: ${text}`).join("\n")}
`;
}

function notFoundPage() {
  return `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex" />
    <meta name="theme-color" content="#181815" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <title>404 — ${fullName}</title>
    <style>
      body{margin:0;min-height:100svh;display:grid;place-content:center;gap:28px;padding:24px;text-align:center;background:#181815;color:#eeeae2;font:16px/1.7 system-ui,sans-serif}
      h1{margin:0;font:400 clamp(90px,20vw,180px)/1 Georgia,serif;color:#c4a47c}
      p{margin:0}
      nav{display:flex;flex-wrap:wrap;justify-content:center;gap:16px}
      a{padding:14px 26px;border:1px solid #a98e6d;border-radius:100px;color:inherit;text-decoration:none}
      a:hover,a:focus-visible{background:#c4a47c;color:#181815}
    </style>
  </head>
  <body>
    <h1>404</h1>
    <p>Aradığın sayfa bulunamadı.<br /><span lang="en">The page you are looking for could not be found.</span></p>
    <nav>
      <a href="${localizedPath("tr", "home")}">${translations.tr.backHome}</a>
      <a href="${localizedPath("en", "home")}" lang="en">${translations.en.backHome}</a>
    </nav>
  </body>
</html>
`;
}

export async function renderSite(
  template: string,
  rawProjects: unknown,
  assets: Record<Page, PageAssets>,
): Promise<Output[]> {
  const projects = seedProjects(rawProjects);
  const render = (route: SiteRoute, extraHead?: string) =>
    renderPage(
      template,
      route,
      projects,
      rawProjects,
      assets[route.page],
      extraHead,
    );
  const output: Output[] = [
    {
      file: "index.html",
      content: await render({ language: "tr", page: "home" }, rootRedirect),
    },
    { file: "404.html", content: notFoundPage() },
    {
      file: "sitemap.xml",
      content: sitemap(new Date().toISOString().slice(0, 10)),
    },
    { file: "llms.txt", content: llmsText(projects) },
  ];
  for (const page of pages)
    for (const language of languages)
      output.push({
        file: `${localizedPath(language, page).slice(1)}index.html`,
        content: await render({ language, page }),
      });
  return output;
}
