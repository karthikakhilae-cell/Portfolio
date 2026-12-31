// Writes one HTML file per page with its own title, description and structured data, plus the sitemap.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const { PAGES, SITE, SITE_SCHEMA } = await import("../dist-ssr/seo.js");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const today = new Date().toISOString().slice(0, 10);

const shell = await readFile("dist/index.html", "utf8");
const verify = [
  ["google-site-verification", process.env.GOOGLE_SITE_VERIFICATION],
  ["msvalidate.01", process.env.BING_SITE_VERIFICATION],
].filter(([, v]) => v).map(([n, v]) => `<meta name="${n}" content="${esc(v)}" />`);

function page(meta, { noindex = false } = {}) {
  const url = SITE + meta.path;
  const graph = { "@context": "https://schema.org", "@graph": [...SITE_SCHEMA, ...(meta.schema ?? [])] };
  const head = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<meta name="robots" content="${noindex ? "noindex" : "index, follow, max-image-preview:large, max-snippet:-1"}" />`,
    ...(noindex ? [] : [`<link rel="canonical" href="${url}" />`]),
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    ...verify,
    ...(noindex ? [] : [`<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, "\\u003c")}</script>`]),
  ].join("\n    ");
  // replacer functions, so "$" in the content is never treated as a pattern
  return shell.replace(/<!--seo-->[\s\S]*<!--\/seo-->/, () => head);
}

const save = async (file, html) => {
  await mkdir(dirname(join("dist", file)), { recursive: true });
  await writeFile(join("dist", file), html);
};

for (const meta of PAGES) {
  await save(meta.path === "/" ? "index.html" : `${meta.path.slice(1)}.html`, page(meta));
}

const missing = { path: "/404", title: "Page not found | Akhil Karthik", description: "This page doesn't exist." };
await save("404.html", page(missing, { noindex: true }));
// Empty shell for the few routes that only exist in the browser.
await save("spa.html", page({ ...missing, title: "Akhil Karthik", description: "Planning engineer and data scientist in Abu Dhabi." }, { noindex: true }));

await save("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map((p) => `<url><loc>${SITE}${p.path}</loc><lastmod>${today}</lastmod></url>`).join("\n")}\n</urlset>\n`);
await save("llms.txt", `# Akhil Karthik\n\n> Planning engineer and data scientist in Abu Dhabi. Primavera P6, Python, Power BI and AI on data centre and petrochemical projects.\n\n## Pages\n\n${PAGES.map((p) => `- [${p.title}](${SITE}${p.path}): ${p.description}`).join("\n")}\n`);
await rm("dist-ssr", { recursive: true });
console.log(`Wrote heads for ${PAGES.length} pages`);
