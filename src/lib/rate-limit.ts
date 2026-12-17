import "server-only";
import { createHash } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

// Fixed-window counters in Postgres. Each call counts one attempt for `key` in the current window and
// says whether it is still within `limit`. Kept in the database so every server instance shares them.
// Emails and IPs are stored only as a hash; the action name before the first ":" stays readable.
const storedKey = (key: string) => key.split(":")[0] + ":" + createHash("sha256").update(key).digest("base64url").slice(0, 32);

export async function withinLimit(key: string, limit: number, windowSeconds: number) {
  const [row] = await db.insert(rateLimits)
    .values({ key: storedKey(key), windowStart: sql`to_timestamp(floor(extract(epoch from now()) / ${windowSeconds}) * ${windowSeconds})`, count: 1 })
    .onConflictDoUpdate({ target: [rateLimits.key, rateLimits.windowStart], set: { count: sql`${rateLimits.count} + 1` } })
    .returning({ count: rateLimits.count });
  // Now and then, clear windows older than a day so the table stays small.
  if (Math.random() < 0.02) await db.delete(rateLimits).where(lt(rateLimits.windowStart, sql`now() - interval '1 day'`)).catch(() => {});
  return row.count <= limit;
}

// The visitor's IP address as the hosting platform reports it (Vercel and most proxies set x-forwarded-for).
export async function clientIp() {
  const list = await headers();
  return list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip")?.trim() || "unknown";
}

// The limits used by the site's forms: [attempts, per this many seconds].
export const limits = {
  signInPerIp: [20, 600], signInPerEmail: [8, 600],
  signUpPerIp: [5, 3600],
  resetPerIp: [10, 3600], resetPerEmail: [3, 3600], resetTryPerEmail: [10, 3600],
  contactPerIp: [5, 3600],
  newsletterPerIp: [10, 3600],
  orderPerIp: [10, 3600],
} as const satisfies Record<string, readonly [number, number]>;

// True when every listed check is within its limit. All checks are counted, so one can't be used to skip another.
export async function allowed(...checks: [key: string, limit: readonly [number, number]][]) {
  const results = await Promise.all(checks.map(([key, [count, seconds]]) => withinLimit(key, count, seconds)));
  return results.every(Boolean);
}

export const tooMany = "Too many attempts. Please wait a few minutes and try again.";
