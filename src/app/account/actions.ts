"use server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { addresses } from "@/db/schema";
import { auth, currentUser, safeRedirect } from "@/lib/auth";
import { adoptBag, forgetBag } from "@/lib/bag";
import { allowed, clientIp, limits, tooMany } from "@/lib/rate-limit";

export type FormResult = { error?: string; done?: boolean; redirectTo?: string };

const text = (data: FormData, key: string, max = 120) => String(data.get(key) ?? "").trim().slice(0, max);
const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const reason = (error: { message?: string } | null | undefined, fallback: string) => error?.message || fallback;

// @neon/auth 0.9 mounts email-otp on the server but types it as unknown; these are the two calls used here.
type Result = Promise<{ error?: { message?: string } | null }>;
const emailOtp = auth.emailOtp as {
  sendVerificationOtp(body: { email: string; type: "forget-password" }): Result;
  resetPassword(body: { email: string; otp: string; password: string }): Result;
};

export async function signIn(_: FormResult, data: FormData): Promise<FormResult> {
  const email = text(data, "email").toLowerCase(), password = String(data.get("password") ?? "");
  if (!looksLikeEmail(email) || !password) return { error: "Enter your email and password." };
  if (!(await allowed(["sign-in:ip:" + await clientIp(), limits.signInPerIp], ["sign-in:email:" + email, limits.signInPerEmail]))) return { error: tooMany };
  const { data: result, error } = await auth.signIn.email({ email, password });
  if (error || !result?.user) return { error: reason(error, "Wrong email or password.") };
  await adoptBag(result.user.id);
  return { done: true, redirectTo: safeRedirect(data.get("redirectTo")) };
}

export async function signUp(_: FormResult, data: FormData): Promise<FormResult> {
  const name = text(data, "name", 80), email = text(data, "email").toLowerCase(), password = String(data.get("password") ?? "");
  if (!name) return { error: "Enter your name." };
  if (!looksLikeEmail(email)) return { error: "Enter a valid email address." };
  if (password.length < 8) return { error: "Use at least 8 characters for your password." };
  if (!(await allowed(["sign-up:ip:" + await clientIp(), limits.signUpPerIp]))) return { error: tooMany };
  const { data: result, error } = await auth.signUp.email({ name, email, password });
  if (error || !result?.user) return { error: reason(error, "We couldn't create your account. Please try again.") };
  await adoptBag(result.user.id);
  return { done: true, redirectTo: safeRedirect(data.get("redirectTo")) };
}

export async function signOut(): Promise<void> {
  await auth.signOut();
  await forgetBag();
}

// Step 1 of a reset: email a code. The reply is the same whether or not the account exists.
export async function sendResetCode(_: FormResult, data: FormData): Promise<FormResult> {
  const email = text(data, "email").toLowerCase();
  if (!looksLikeEmail(email)) return { error: "Enter a valid email address." };
  if (!(await allowed(["reset:ip:" + await clientIp(), limits.resetPerIp], ["reset:email:" + email, limits.resetPerEmail]))) return { error: tooMany };
  await emailOtp.sendVerificationOtp({ email, type: "forget-password" });
  return { done: true };
}

// Step 2: the code and a new password.
export async function resetPassword(_: FormResult, data: FormData): Promise<FormResult> {
  const email = text(data, "email").toLowerCase(), otp = text(data, "code", 12), password = String(data.get("password") ?? "");
  if (!looksLikeEmail(email) || !otp) return { error: "Enter the code we emailed you." };
  if (password.length < 8) return { error: "Use at least 8 characters for your password." };
  if (!(await allowed(["reset-try:email:" + email, limits.resetTryPerEmail]))) return { error: tooMany };
  const { error } = await emailOtp.resetPassword({ email, otp, password });
  if (error) return { error: reason(error, "That code didn't work. Check it, or ask for a new one.") };
  return { done: true };
}

// Who is signed in, for the header's account panel.
export async function whoAmI() {
  const user = await currentUser();
  return user ? { name: user.name, email: user.email } : null;
}

export async function addAddress(_: FormResult, data: FormData): Promise<FormResult> {
  const user = await currentUser();
  if (!user) return { error: "Please sign in again." };
  const row = { name: text(data, "name", 80), line1: text(data, "line1"), city: text(data, "city", 80), postcode: text(data, "postcode", 20), country: text(data, "country", 60) };
  if (Object.values(row).some(value => !value)) return { error: "Fill in every field." };
  const count = await db.$count(addresses, eq(addresses.userId, user.id));
  if (count >= 10) return { error: "You can save up to 10 addresses." };
  await db.insert(addresses).values({ ...row, userId: user.id });
  return { done: true };
}

export async function removeAddress(id: number): Promise<void> {
  const user = await currentUser();
  if (!user || !Number.isInteger(id)) return;
  await db.delete(addresses).where(and(eq(addresses.id, id), eq(addresses.userId, user.id))); // only the customer's own
}
