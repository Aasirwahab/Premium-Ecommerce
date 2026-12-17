import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

// Neon Auth (managed Better Auth). Users and sessions live in the neon_auth schema of the same database.
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
});

// The signed-in user, or null. Reads the request's cookies, so call it inside <Suspense> or an action.
export async function currentUser() {
  const { data } = await auth.getSession();
  return data?.user ?? null;
}

// Only same-site paths, so a crafted ?redirectTo= can't send someone to another site.
// Parsed the way a browser would (which drops tabs and newlines, so "/\t/evil.com" means "//evil.com").
export const safeRedirect = (value: unknown, fallback = "/account") => {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\u0000-\u001F\u007F\\]/.test(value)) return fallback;
  try {
    const base = "https://same-site.invalid";
    const url = new URL(value, base);
    return url.origin === base ? url.pathname + url.search + url.hash : fallback;
  } catch { return fallback; }
};
