"use server";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { contactMessages, newsletterSubscribers } from "@/db/schema";
import { addToNewsletterList, escapeHtml as h, sendEmail, storeInbox } from "@/lib/email";
import { allowed, clientIp, limits, tooMany } from "@/lib/rate-limit";

export type FormState = { error?: string; done?: string };

const text = (data: FormData, key: string, max: number) => String(data.get(key) ?? "").trim().slice(0, max);
const looksLikeEmail = (value: string) => value.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
// A hidden field people never see; bots fill it in. Their message is dropped but they're shown success.
const isBot = (data: FormData) => Boolean(String(data.get("website") ?? "").trim());

// Contact form: saved first, then a copy goes to the store inbox with Reply-To set to the customer.
export async function sendContactMessage(_: FormState, data: FormData): Promise<FormState> {
  const name = text(data, "name", 80), email = text(data, "email", 200).toLowerCase(), phone = text(data, "phone", 40), message = text(data, "comment", 5000);
  const firstName = name.split(" ")[0] || "friend";
  if (isBot(data)) return { done: firstName };
  if (!looksLikeEmail(email)) return { error: "Enter a valid email address so we can reply." };
  if (message.length < 2) return { error: "Write a message for us." };
  if (!(await allowed(["contact:ip:" + await clientIp(), limits.contactPerIp]))) return { error: tooMany };

  const [saved] = await db.insert(contactMessages).values({ name: name || "(no name)", email, phone: phone || null, message }).returning({ id: contactMessages.id });
  const inbox = storeInbox();
  if (inbox) {
    const sent = await sendEmail({
      to: inbox, subject: `Contact form: ${name || email}`, replyTo: { email, ...(name ? { name } : {}) },
      html: `<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55"><p><b>${h(name || "(no name)")}</b> &lt;${h(email)}&gt;${phone ? " · " + h(phone) : ""}</p><p style="white-space:pre-wrap">${h(message)}</p><p style="color:#888">Reply to this email to answer them.</p></div>`,
      text: `${name || "(no name)"} <${email}>${phone ? " · " + phone : ""}\n\n${message}\n\nReply to this email to answer them.`,
    });
    if (sent) await db.update(contactMessages).set({ emailedAt: new Date() }).where(eq(contactMessages.id, saved.id));
  } else console.warn("[contact] Saved message", saved.id, "but STORE_INBOX_EMAIL is not set, so no email was sent.");
  return { done: firstName };
}

// Newsletter: saved (signing up twice is fine), then added to the Brevo list when one is set.
export async function joinNewsletter(_: FormState, data: FormData): Promise<FormState> {
  const email = text(data, "email", 200).toLowerCase();
  if (isBot(data)) return { done: "ok" };
  if (!looksLikeEmail(email)) return { error: "Enter a valid email address." };
  if (!(await allowed(["newsletter:ip:" + await clientIp(), limits.newsletterPerIp]))) return { error: tooMany };
  await db.insert(newsletterSubscribers).values({ email }).onConflictDoNothing();
  if (await addToNewsletterList(email)) await db.update(newsletterSubscribers).set({ syncedAt: sql`now()` }).where(eq(newsletterSubscribers.email, email));
  return { done: "ok" };
}
