import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { metaFor, SITE } from "./seo";
import { trackPage } from "./analytics";

/** Keeps the title, description and canonical right as visitors move around without a reload. */
export function useSeo() {
  const { pathname } = useLocation();
  useEffect(() => {
    const m = metaFor(pathname);
    if (m) {
      document.title = m.title;
      document.querySelector('meta[name="description"]')?.setAttribute("content", m.description);
    }
    document.querySelector('link[rel="canonical"]')?.setAttribute("href", SITE + (pathname.replace(/\/+$/, "") || "/"));
    trackPage(pathname);
  }, [pathname]);
}
