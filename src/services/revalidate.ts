import { env } from "../config/env.js";

/**
 * Tells the public site (frontend /api/revalidate) that a content collection changed, so its cached
 * pages refresh. Best effort: an unreachable site never fails the admin request.
 */
export async function revalidateSite(tag: string) {
  if (!env.revalidateSecret) return;
  await Promise.allSettled(
    env.siteUrls.map((base) =>
      fetch(`${base}/api/revalidate`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-revalidate-secret": env.revalidateSecret! },
        body: JSON.stringify({ tag }),
        signal: AbortSignal.timeout(5000),
      }),
    ),
  );
}
