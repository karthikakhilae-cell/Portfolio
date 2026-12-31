/**
 * Google Analytics 4, only when VITE_GA_ID is set in Netlify.
 * Consent stays denied, so it runs without cookies.
 */
const GA_ID: string | undefined = import.meta.env.VITE_GA_ID;

type Gtag = (...args: unknown[]) => void;
let gtag: Gtag | null = null;

function start() {
  if (!GA_ID || gtag) return;
  const w = window as unknown as { dataLayer: unknown[] };
  w.dataLayer = w.dataLayer || [];
  // gtag.js only accepts the arguments object itself
  gtag = function () { w.dataLayer.push(arguments); } as Gtag;
  gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
  gtag("js", new Date());
  gtag("config", GA_ID, { send_page_view: false });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.append(s);

  // The clicks that matter here: CV, LinkedIn, GitHub, email.
  document.addEventListener("click", (e) => {
    const a = (e.target as Element).closest?.("a");
    if (!a) return;
    if (a.href.startsWith("mailto:")) track("email_click");
    else if (a.href.includes("drive.google.com")) track("cv_open");
    else if (a.host && a.host !== location.host) track("outbound_click", { link_domain: a.host });
  });
}

export function track(event: string, params: Record<string, unknown> = {}) {
  start();
  gtag?.("event", event, params);
}

export const trackPage = (path: string) => track("page_view", { page_path: path, page_title: document.title });
