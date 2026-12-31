import { PROJECTS } from "../constants-data";
import { SYSTEMS } from "./systems";

export const SITE = "https://akhilkarthik.live";

export interface PageMeta {
  path: string;
  title: string;
  description: string;
  /** Page-specific structured data, added next to the Person record. */
  schema?: Record<string, unknown>[];
}

const NAME = "Akhil Karthik";
const PERSON = { "@id": `${SITE}/#person` };

const crumbs = (...items: [string, string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + path })),
});

const clip = (s: string) => (s.length <= 158 ? s : `${s.slice(0, s.lastIndexOf(" ", 155)).replace(/[,.;:]$/, "")}...`);

export const PAGES: PageMeta[] = [
  {
    path: "/",
    title: `${NAME} | Planning Engineer and Data Scientist, Abu Dhabi`,
    description: "Planning engineer in Abu Dhabi with a data science toolkit: Primavera P6, Python, Power BI and AI on data centre and petrochemical projects.",
    schema: [{ "@type": "ProfilePage", url: `${SITE}/`, mainEntity: PERSON }],
  },
  {
    path: "/home",
    title: `Planning, Power BI, Python and AI Portfolio | ${NAME}`,
    description: "Portfolio of Akhil Karthik in Abu Dhabi: Primavera P6 planning, Power BI dashboards, Python, machine learning and AI automation.",
  },
  {
    path: "/planning",
    title: `Planning Engineer, Data Centres and P6 | ${NAME}`,
    description: "Planning engineer at ALEC, Abu Dhabi. Career schedule, results, a delay risk simulator and a 3D data centre that builds from the programme.",
    schema: [crumbs(["Home", "/home"], ["Planning", "/planning"])],
  },
  ...([
    ["/dashboard", "Power BI and Analytics Dashboard", "Interactive dashboard page with a live Power BI cost and cash flow report by Akhil Karthik."],
    ["/hire-me", "Hire Me", "Work with Akhil Karthik on planning, Power BI, data analytics and AI projects."],
    ["/blogs/professional", "Professional Blog", "Articles on Primavera P6, Power BI, data science and AI by Akhil Karthik."],
    ["/blogs/personal", "Personal Blog", "Personal essays and stories by Akhil Karthik."],
    ["/lab", "Lab", "Experiments and prototypes by Akhil Karthik."],
    ["/thinking", "Thinking", "Notes on analytics, project management and digital systems by Akhil Karthik."],
    ["/journal", "Journal", "Personal reflections and learnings by Akhil Karthik."],
    ["/life", "Life", "Travel, photography and music: Akhil Karthik outside work."],
    ["/arts", "Arts and Writing", "Writing, digital art and creative coding by Akhil Karthik."],
    ["/store", "Store", "Templates and tools by Akhil Karthik."],
  ] as const).map(([path, title, description]): PageMeta => ({ path, title: `${title} | ${NAME}`, description })),
  {
    path: "/work",
    title: `Primavera P6, Power BI and Python Projects | ${NAME}`,
    description: "Open-source planning tools, Power BI dashboards, machine learning and AI projects by Akhil Karthik, planning engineer and data scientist in Abu Dhabi.",
    schema: [
      crumbs(["Home", "/home"], ["Work", "/work"]),
      { "@type": "ItemList", itemListElement: PROJECTS.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.title, url: `${SITE}/work/${p.id}` })) },
    ],
  },
  {
    path: "/data-3d",
    title: `Data Science in 3D: ML, Telemetry and a Live GPT | ${NAME}`,
    description: "Clustering, F1 telemetry, a small GPT, a rocket landing model and schedule risk, drawn in 3D from Akhil Karthik's own projects.",
    schema: [crumbs(["Home", "/home"], ["Data in 3D", "/data-3d"])],
  },
  {
    path: "/schedule-check",
    title: `Free Primavera P6 Schedule Checker (DCMA, XER) | ${NAME}`,
    description: "Check a Primavera P6 XER file online for free. Ten checks from the DCMA 14-point method, scored out of 100. Runs in your browser, nothing is uploaded.",
    schema: [
      crumbs(["Home", "/home"], ["Schedule checker", "/schedule-check"]),
      {
        "@type": "WebApplication", name: "P6 Schedule Checker", url: `${SITE}/schedule-check`, applicationCategory: "BusinessApplication",
        operatingSystem: "Any", browserRequirements: "Requires JavaScript", author: PERSON, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
    ],
  },
  {
    path: "/blogs",
    title: `Articles on Primavera P6, Power BI and AI in Construction | ${NAME}`,
    description: "Practical articles on Primavera P6, schedule health, earned value in Power BI, and using AI and Python in construction planning.",
    schema: [crumbs(["Home", "/home"], ["Writing", "/blogs"])],
  },
  {
    path: "/about",
    title: `About ${NAME}, Planning Engineer in Abu Dhabi`,
    description: "Mechanical engineer turned data analyst turned planning engineer. Career, skills and IBM data science credentials of Akhil Karthik, Abu Dhabi.",
    schema: [crumbs(["Home", "/home"], ["About", "/about"])],
  },
  {
    path: "/contact",
    title: `Contact ${NAME} | Planning Engineer, Abu Dhabi`,
    description: "Get in touch with Akhil Karthik about planning engineering, project controls, Power BI and data science roles or projects in the UAE.",
    schema: [crumbs(["Home", "/home"], ["Contact", "/contact"])],
  },
  {
    path: "/data-centre",
    title: `How a Data Centre Works, in 3D | ${NAME}`,
    description: "An interactive 3D data centre: cooling, power, network, controls and fire protection explained simply, with what a planning engineer has to watch.",
    schema: [crumbs(["Home", "/home"], ["Data centres", "/data-centre"])],
  },
  ...SYSTEMS.map((s): PageMeta => ({
    path: `/data-centre/${s.id}`,
    title: `Data centre ${s.name.toLowerCase()} explained in 3D | ${NAME}`,
    description: s.description,
    schema: [
      crumbs(["Home", "/home"], ["Data centres", "/data-centre"], [s.name, `/data-centre/${s.id}`]),
      { "@type": "TechArticle", headline: s.title, description: s.description, url: `${SITE}/data-centre/${s.id}`, author: PERSON, inLanguage: "en" },
    ],
  })),
  ...PROJECTS.map((p): PageMeta => ({
    path: `/work/${p.id}`,
    title: `${p.title} | ${NAME}`,
    description: clip(p.summary),
    schema: [
      crumbs(["Home", "/home"], ["Work", "/work"], [p.title, `/work/${p.id}`]),
      {
        "@type": p.link.includes("github.com") ? "SoftwareSourceCode" : "CreativeWork", name: p.title, description: p.description,
        url: `${SITE}/work/${p.id}`, author: PERSON, keywords: p.tags.join(", "),
        ...(p.link.includes("github.com") ? { codeRepository: p.link } : p.link ? { sameAs: p.link } : {}),
        ...(p.released ? { datePublished: p.released } : {}),
      },
    ],
  })),
];

export const metaFor = (path: string) => PAGES.find((p) => p.path === (path.replace(/\/+$/, "") || "/"));

export const SITE_SCHEMA = [
  {
    "@type": "Person", ...PERSON, name: NAME, alternateName: "Akhil Karthik Karthikeyan", url: `${SITE}/`, image: `${SITE}/akhil-karthik.jpg`,
    jobTitle: "Planning Engineer", description: "Planning engineer and data scientist in Abu Dhabi",
    worksFor: { "@type": "Organization", name: "ALEC" },
    alumniOf: { "@type": "CollegeOrUniversity", name: "APJ Abdul Kalam Technological University" },
    address: { "@type": "PostalAddress", addressLocality: "Abu Dhabi", addressCountry: "AE" },
    knowsAbout: ["Primavera P6", "Project controls", "Construction planning", "Critical path method", "Earned value management", "Delay analysis", "Data centre construction", "Power BI", "Python", "SQL", "Machine learning", "Microsoft Fabric"],
    knowsLanguage: ["en", "hi", "ta", "ml"],
    hasCredential: ["IBM Data Science Certification", "Databases and SQL for Data Science with Honors", "Machine Learning with Python"].map((name) => ({
      "@type": "EducationalOccupationalCredential", name, recognizedBy: { "@type": "Organization", name: "IBM" },
    })),
    sameAs: ["https://www.linkedin.com/in/akhilkarthikk/", "https://github.com/akhilkarthik", "https://medium.com/@karthikakhil.in"],
  },
  { "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: NAME, publisher: PERSON, inLanguage: "en" },
];
