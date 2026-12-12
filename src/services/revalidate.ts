import { env } from "../config/env.js";

/* Public site pages, loaded once after a refresh so the next visitor gets the new content immediately. */
const PAGES = ["/", "/work", "/services", "/about", "/certifications", "/resume", "/contact"];

/**
 * Tells the public site (frontend /api/revalidate) that a content collection changed, then loads each page
 * so the fresh content is rendered right away. Best effort: an unreachable site never fails the admin request.
 */
export async function revalidateSite(tag: string) {
  if (!env.revalidateSecret) return;
  await Promise.allSettled(
    env.siteUrls.map(async (base) => {
      const r = await fetch(`${base}/api/revalidate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-revalidate-secret": env.revalidateSecret! },
        body: JSON.stringify({ tag }),
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) return;
      await Promise.allSettled(PAGES.map((p) => fetch(base + p, { signal: AbortSignal.timeout(20000) }).then((res) => res.arrayBuffer())));
    }),
  );
}
