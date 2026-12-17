import "server-only";
import { sql } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { currentUser } from "./auth";

// Admins are Neon Auth users whose role is "admin" (neon_auth."user".role). The role is read from the
// database on every check, so it can't come from a stale session cookie or the browser. Make someone an admin with:
//   update neon_auth."user" set role = 'admin' where email = 'you@example.com';
export async function isAdmin(userId: string) {
  const rows = await db.execute<{ role: string | null }>(sql`select role from neon_auth."user" where id = ${userId}::uuid`);
  return rows.rows[0]?.role === "admin";
}

// For admin pages: signed-out visitors go to sign-in; signed-in non-admins get a 404, so the area isn't advertised.
export async function requireAdminPage(path = "/admin") {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?redirectTo=" + encodeURIComponent(path));
  if (!(await isAdmin(user.id))) notFound();
  return user;
}

// For admin server actions: every action checks again, because actions can be called directly.
export async function requireAdminAction() {
  const user = await currentUser();
  if (!user || !(await isAdmin(user.id))) throw new Error("Not allowed");
  return user;
}
