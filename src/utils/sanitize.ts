/**
 * Returns a deep copy of user-supplied JSON that is safe to store in a Mixed field:
 * drops keys starting with "$" or containing "." and prototype keys, trims strings, caps depth.
 */
export function cleanJson(value: unknown, depth = 0): unknown {
  if (depth > 8) return null;
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "boolean" || value === null) return value;
  if (Array.isArray(value)) return value.slice(0, 200).map((v) => cleanJson(v, depth + 1));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k.startsWith("$") || k.includes(".") || k === "__proto__" || k === "constructor" || k === "prototype") continue;
      if (v === undefined) continue;
      out[k] = cleanJson(v, depth + 1);
    }
    return out;
  }
  return null;
}

export const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
