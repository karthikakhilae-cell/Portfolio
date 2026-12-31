import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { XMLParser } from "fast-xml-parser";
import { actionsFor, buildPrompt, jobAnswer, looksLikeJob, workedOut } from "../lib/laura";

dotenv.config();

const MEDIUM_FEED_URL = "https://medium.com/feed/@karthikakhil.in";
const MEDIUM_PROXY_FEED_URL = `https://api.allorigins.win/raw?url=${encodeURIComponent(MEDIUM_FEED_URL)}`;
const MEDIUM_RSS_JSON_URL = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(MEDIUM_FEED_URL)}`;

const PERSONAL_FEED_URL = "https://medium.com/feed/@akhilkarthik";
const PERSONAL_PROXY_FEED_URL = `https://api.allorigins.win/raw?url=${encodeURIComponent(PERSONAL_FEED_URL)}`;
const PERSONAL_RSS_JSON_URL = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(PERSONAL_FEED_URL)}`;

const BLOG_CACHE_TTL_MS = 15 * 60 * 1000;

let blogCache: { posts: ReturnType<typeof normalizeMediumItem>[]; source: string; updatedAt: number } | null = null;
let personalBlogCache: { posts: ReturnType<typeof normalizeMediumItem>[]; source: string; updatedAt: number } | null = null;

// ── GitHub project auto-discovery ────────────────────────────────────
const GITHUB_USERNAME = "akhilkarthik";
const REPOS_CACHE_TTL_MS = 15 * 60 * 1000;

let reposCache: { repos: any[]; updatedAt: number } | null = null;

function githubHeaders(accept: string) {
  return {
    Accept: accept,
    ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
  };
}

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function titleCase(name: string) {
  return name
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

async function fetchGithubRepos() {
  if (reposCache && Date.now() - reposCache.updatedAt < REPOS_CACHE_TTL_MS) {
    return reposCache.repos;
  }

  const response = await fetch(
    `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100&sort=updated`,
    { headers: githubHeaders("application/vnd.github.v3+json") }
  );

  if (!response.ok) {
    throw new Error(`GitHub repos fetch failed: ${response.status}`);
  }

  const allRepos = await response.json();
  const repos = (Array.isArray(allRepos) ? allRepos : []).filter(
    (r: any) => !r.fork && !r.private && !r.archived && r.description && r.description.trim().length > 0
  );

  reposCache = { repos, updatedAt: Date.now() };
  return repos;
}

function repoToProject(repo: any) {
  return {
    id: slugify(repo.name),
    title: titleCase(repo.name),
    category: repo.language || "Project",
    description: repo.description || "No description provided yet.",
    image: `https://opengraph.githubassets.com/1/${repo.full_name}`,
    year: String(new Date(repo.created_at).getFullYear()),
    tags: repo.topics && repo.topics.length > 0 ? repo.topics : repo.language ? [repo.language] : [],
    link: repo.html_url,
  };
}

async function fetchRepoReadme(repoPath: string) {
  // The raw file has no hourly limit. The API's limit is shared with every other site on the same server.
  const raw = await fetch(`https://raw.githubusercontent.com/${repoPath}/HEAD/README.md`);
  if (raw.ok) return raw.text();

  const response = await fetch(`https://api.github.com/repos/${repoPath}/readme`, {
    headers: githubHeaders("application/vnd.github.v3.raw"),
  });

  if (!response.ok) return null;
  return response.text();
}

type MediumRssItem = {
  title?: string | { "#text"?: string; "__cdata"?: string };
  link?: string;
  guid?: string | { "#text"?: string };
  pubDate?: string;
  "dc:creator"?: string | { "#text"?: string; "__cdata"?: string };
  category?: string | { "#text"?: string; "__cdata"?: string } | Array<string | { "#text"?: string; "__cdata"?: string }>;
  description?: string | { "#text"?: string; "__cdata"?: string };
  "content:encoded"?: string | { "#text"?: string; "__cdata"?: string };
  "media:thumbnail"?: { "@_url"?: string };
};

type RssJsonItem = {
  title?: string;
  pubDate?: string;
  link?: string;
  guid?: string;
  author?: string;
  thumbnail?: string;
  description?: string;
  content?: string;
  categories?: string[];
};

function rssText(value?: string | { "#text"?: string; "__cdata"?: string }) {
  if (!value) return "";
  return typeof value === "string" ? value : value.__cdata || value["#text"] || "";
}

function decodeHtmlEntities(value = "") {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'");
}

function stripHtml(html = "") {
  return decodeHtmlEntities(html.replace(/<[^>]*>?/gm, "").replace(/\s+/g, " ").trim());
}

function getThumbnail(item: MediumRssItem) {
  if (item["media:thumbnail"]?.["@_url"]) {
    return item["media:thumbnail"]["@_url"];
  }

  const content = rssText(item["content:encoded"]) || rssText(item.description);
  const imageMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i);
  return imageMatch?.[1] || "";
}

function normalizeMediumItem(item: MediumRssItem) {
  const title = decodeHtmlEntities(rssText(item.title) || "Untitled");
  const content = rssText(item["content:encoded"]) || rssText(item.description);
  const description = rssText(item.description) || stripHtml(content).slice(0, 180);
  const categories = Array.isArray(item.category)
    ? item.category.map(rssText).filter(Boolean)
    : item.category
      ? [rssText(item.category)].filter(Boolean)
      : [];

  return {
    title,
    pubDate: item.pubDate || "",
    link: item.link || "",
    guid: typeof item.guid === "string" ? item.guid : item.guid?.["#text"] || item.link || title,
    author: rssText(item["dc:creator"]) || "Akhil Karthik",
    thumbnail: getThumbnail(item),
    description,
    content,
    categories,
  };
}

function normalizeRssJsonItem(item: RssJsonItem) {
  const content = item.content || item.description || "";

  return {
    title: decodeHtmlEntities(item.title || "Untitled"),
    pubDate: item.pubDate || "",
    link: item.link || "",
    guid: item.guid || item.link || item.title || "",
    author: item.author || "Akhil Karthik",
    thumbnail: item.thumbnail || "",
    description: item.description || stripHtml(content).slice(0, 180),
    content,
    categories: item.categories || [],
  };
}

async function fetchMediumPostsFromFeed() {
  return fetchMediumPostsFromXmlUrl(MEDIUM_FEED_URL, "Medium feed returned");
}

async function fetchMediumPostsFromProxiedFeed() {
  return fetchMediumPostsFromXmlUrl(MEDIUM_PROXY_FEED_URL, "Medium proxy feed returned");
}

async function fetchMediumPostsFromXmlUrl(url: string, errorPrefix: string) {
  const response = await fetch(url, {
    headers: {
      Accept: "application/rss+xml, application/xml, text/xml",
      "User-Agent": "Mozilla/5.0 Akhil-Karthik-Portfolio/1.0",
    },
  });

  if (!response.ok) {
    throw new Error(`${errorPrefix} ${response.status}`);
  }

  const xml = await response.text();
  const parser = new XMLParser({
    ignoreAttributes: false,
    cdataPropName: "__cdata",
  });
  const parsed = parser.parse(xml);
  const items = parsed?.rss?.channel?.item;
  return (Array.isArray(items) ? items : items ? [items] : []).map(normalizeMediumItem);
}

async function fetchMediumPostsFromRssJson() {
  const response = await fetch(MEDIUM_RSS_JSON_URL);

  if (!response.ok) {
    throw new Error(`RSS JSON fallback returned ${response.status}`);
  }

  const data = await response.json();
  if (data.status !== "ok" || !Array.isArray(data.items)) {
    throw new Error("RSS JSON fallback returned an invalid response");
  }

  return data.items.map(normalizeRssJsonItem);
}

// ── Laura ────────────────────────────────────────────────────────────
// Tried in order, so one retired model can't take her offline.
const LAURA_MODELS = [process.env.GROQ_MODEL, "openai/gpt-oss-120b", "openai/gpt-oss-20b"].filter((m): m is string => Boolean(m));
const LAURA_PER_MINUTE = 6;
const LAURA_PER_DAY = 40;
const lauraVisits = new Map<string, number[]>();

/** Best effort per server instance. Keeps one visitor from using up the Groq quota. */
function tooMany(visitor: string) {
  const now = Date.now();
  const recent = (lauraVisits.get(visitor) ?? []).filter((t) => now - t < 86_400_000);
  const blocked = recent.length >= LAURA_PER_DAY || recent.filter((t) => now - t < 60_000).length >= LAURA_PER_MINUTE;
  if (!blocked) recent.push(now);
  lauraVisits.set(visitor, recent);
  if (lauraVisits.size > 5000) lauraVisits.clear();
  return blocked;
}

/** Only this site's own pages may use the assistant. */
function fromThisSite(origin: string | undefined, host: string | undefined) {
  if (!origin) return true;
  try {
    const from = new URL(origin).host;
    return from === host || from === "akhilkarthik.live" || from === "www.akhilkarthik.live" || from.startsWith("localhost:");
  } catch {
    return false;
  }
}

export function createExpressApp() {
  const app = express();
  const router = express.Router();

  app.use(express.json());
  app.use(cors());

  // API Route for Inquiry Form (Proxy to Google Apps Script)
  router.post("/inquiry", async (req, res) => {
    const { name, email, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;

    if (!scriptUrl) {
      return res.status(500).json({ error: "Google Apps Script URL is not configured" });
    }

    try {
      const response = await fetch(scriptUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body),
      });

      // Apps Script answers 200 with a web page when the script fails or wants a sign-in
      const answer = await response.text();
      const refused = /<title>(Error|Page not found)|errorMessage|accounts\.google\.com|"(result|status)"\s*:\s*"error"/i.test(answer);

      if (response.ok && !refused) {
        res.status(200).json({ success: true, message: "Inquiry submitted successfully!" });
      } else {
        console.error("Apps Script Error:", response.status, answer.slice(0, 500));
        res.status(500).json({ error: "Failed to submit to Apps Script" });
      }
    } catch (error) {
      console.error("Error submitting to Google Apps Script:", error);
      res.status(500).json({ error: "Failed to submit inquiry. Please try again later." });
    }
  });

  // API Route to fetch data from Google Sheets (via Apps Script)
  router.get("/data", async (req, res) => {
    const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;

    if (!scriptUrl) {
      return res.status(500).json({ error: "Google Apps Script URL is not configured" });
    }

    try {
      const response = await fetch(`${scriptUrl}?action=getData`);

      if (response.ok) {
        const data = await response.json();
        res.status(200).json(data);
      } else {
        const errorText = await response.text();
        console.error("Apps Script Fetch Error:", errorText);
        res.status(500).json({ error: "Failed to fetch data from Apps Script" });
      }
    } catch (error) {
      console.error("Error fetching from Google Apps Script:", error);
      res.status(500).json({ error: "Failed to fetch data. Please try again later." });
    }
  });

  // API Route for Projects — auto-discovers all public GitHub repos
  router.get("/projects", async (req, res) => {
    try {
      const repos = await fetchGithubRepos();
      res.status(200).json(repos.map(repoToProject));
    } catch (error) {
      console.error("Error fetching GitHub repos:", error);
      res.status(200).json([]);
    }
  });

  // API Route for a single project (curated or auto-discovered) + its README
  router.get("/project/:id", async (req, res) => {
    const { id } = req.params;
    const { PROJECTS } = await import("../constants-data");
    let project: any = PROJECTS.find((p: any) => p.id === id);

    if (!project) {
      try {
        const repos = await fetchGithubRepos();
        const match = repos.find((r: any) => slugify(r.name) === id);
        if (match) project = repoToProject(match);
      } catch (error) {
        console.error("Error resolving project from GitHub:", error);
      }
    }

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    let readme: string | null = null;
    try {
      if (project.link.startsWith("https://github.com/")) readme = await fetchRepoReadme(new URL(project.link).pathname.slice(1));
    } catch (error) {
      console.error("Error fetching README:", error);
    }

    res.status(200).json({ project, readme });
  });

  // API Route for Blogs (fetched live from Medium RSS)
  router.get("/blogs", async (req, res) => {
    if (blogCache && Date.now() - blogCache.updatedAt < BLOG_CACHE_TTL_MS) {
      return res.status(200).json({
        posts: blogCache.posts,
        source: blogCache.source,
        cached: true,
      });
    }

    const providers = [
      { source: "medium-rss", fetchPosts: fetchMediumPostsFromFeed },
      { source: "proxied-medium-rss", fetchPosts: fetchMediumPostsFromProxiedFeed },
      { source: "rss2json", fetchPosts: fetchMediumPostsFromRssJson },
    ];

    const errors: string[] = [];

    for (const provider of providers) {
      try {
        const posts = await provider.fetchPosts();

        if (posts.length > 0) {
          blogCache = { posts, source: provider.source, updatedAt: Date.now() };
          return res.status(200).json({ posts, source: provider.source, cached: false });
        }

        errors.push(`${provider.source}: no posts returned`);
      } catch (error) {
        console.warn(`Medium blog provider failed (${provider.source}):`, error);
        errors.push(`${provider.source}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    if (blogCache) {
      return res.status(200).json({
        posts: blogCache.posts,
        source: blogCache.source,
        cached: true,
        stale: true,
      });
    }

    res.status(502).json({ error: "Unable to fetch Medium posts", details: errors });
  });

  // API Route for Personal Blogs (fetched from personal Medium RSS)
  router.get("/blogs/personal", async (req, res) => {
    if (personalBlogCache && Date.now() - personalBlogCache.updatedAt < BLOG_CACHE_TTL_MS) {
      return res.status(200).json({
        posts: personalBlogCache.posts,
        source: personalBlogCache.source,
        cached: true,
      });
    }

    const providers = [
      { source: "personal-medium-rss", fetchPosts: () => fetchMediumPostsFromXmlUrl(PERSONAL_FEED_URL, "Personal Medium feed returned") },
      { source: "personal-proxied-medium-rss", fetchPosts: () => fetchMediumPostsFromXmlUrl(PERSONAL_PROXY_FEED_URL, "Personal Medium proxy feed returned") },
      { source: "personal-rss2json", fetchPosts: async () => {
        const response = await fetch(PERSONAL_RSS_JSON_URL);
        if (!response.ok) throw new Error(`Personal RSS JSON fallback returned ${response.status}`);
        const data = await response.json();
        if (data.status !== "ok" || !Array.isArray(data.items)) throw new Error("Personal RSS JSON fallback returned an invalid response");
        return data.items.map(normalizeRssJsonItem);
      }},
    ];

    const errors: string[] = [];

    for (const provider of providers) {
      try {
        const posts = await provider.fetchPosts();
        if (posts.length > 0) {
          personalBlogCache = { posts, source: provider.source, updatedAt: Date.now() };
          return res.status(200).json({ posts, source: provider.source, cached: false });
        }
        errors.push(`${provider.source}: no posts returned`);
      } catch (error) {
        console.warn(`Personal blog provider failed (${provider.source}):`, error);
        errors.push(`${provider.source}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }

    if (personalBlogCache) {
      return res.status(200).json({
        posts: personalBlogCache.posts,
        source: personalBlogCache.source,
        cached: true,
        stale: true,
      });
    }

    res.status(502).json({ error: "Unable to fetch personal Medium posts", details: errors });
  });

  // Laura. The Groq key stays on the server. Any failure answers with a status
  // the browser understands, and it falls back to its own answers.
  router.post("/chat", async (req, res) => {
    if (!fromThisSite(req.headers.origin, req.headers.host)) return res.status(403).json({ error: "Not allowed" });

    const message = (req.body?.message ?? "").toString().trim().slice(0, 6000);
    if (!message) return res.status(400).json({ error: "Empty message" });

    // Delay questions are calculated, so the numbers are never a guess.
    const exact = workedOut(message);
    if (exact) return res.json({ ...exact, by: "calculation" });

    const key = process.env.GQ_API_KEY;
    if (!key) return res.status(503).json({ error: "Assistant not configured" });
    const visitor = (req.headers["x-nf-client-connection-ip"] ?? req.socket?.remoteAddress ?? "unknown").toString();
    if (tooMany(visitor)) return res.status(429).json({ error: "Too many questions" });

    const page = /^\/[\w/-]{0,80}$/.test(req.body?.page ?? "") ? req.body.page : "/";
    const history = (Array.isArray(req.body?.history) ? req.body.history : [])
      .filter((m: any) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string")
      .slice(-6)
      .map((m: any) => ({ role: m.role, content: m.content.slice(0, 600) }));
    const messages = [{ role: "system", content: buildPrompt(message, page) }, ...history, { role: "user", content: message }];

    for (const model of new Set(LAURA_MODELS)) {
      try {
        const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model, messages, temperature: 0.4, max_completion_tokens: 900,
            ...(model.includes("gpt-oss") ? { reasoning_effort: "low" } : {}),
          }),
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) {
          console.error(`Groq ${model} returned ${response.status}:`, (await response.text()).slice(0, 300));
          if (response.status === 401) break;
          continue;
        }
        const data = (await response.json()) as any;
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (reply) return res.json({ reply, actions: looksLikeJob(message) ? jobAnswer(message).actions : actionsFor(message), by: "model" });
      } catch (error) {
        console.error(`Groq ${model} failed:`, error);
        break; // a timeout: don't make the visitor wait for a second one
      }
    }
    return res.status(502).json({ error: "Assistant unavailable" });
  });

  // Mount the router at both paths to support local dev and Netlify functions
  app.use("/api", router);
  app.use("/.netlify/functions/api", router);

  return app;
}
