import "server-only";

// Brevo (https://www.brevo.com) for transactional email and the newsletter list.
// Settings (.env.local / Vercel):
//   BREVO_API_KEY            Brevo → SMTP & API → API keys
//   MAIL_FROM_EMAIL          a sender verified in Brevo → Senders, e.g. orders@yourdomain.com
//   MAIL_FROM_NAME           optional, defaults to "The Runway"
//   STORE_INBOX_EMAIL        where new orders and contact messages are sent
//   BREVO_NEWSLETTER_LIST_ID optional, the Brevo contact list for newsletter sign-ups
// Without BREVO_API_KEY and MAIL_FROM_EMAIL nothing is sent; the store keeps working and logs a warning.

const API = "https://api.brevo.com/v3";
const key = () => process.env.BREVO_API_KEY?.trim();
export const storeInbox = () => process.env.STORE_INBOX_EMAIL?.trim() || null;

async function brevo(path: string, body: unknown) {
  return fetch(API + path, {
    method: "POST",
    headers: { "api-key": key()!, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000), // never hold up a checkout for long
  });
}

export type Email = { to: string; toName?: string; subject: string; html: string; text: string; replyTo?: { email: string; name?: string } };

// Sends one email. Returns true when Brevo accepted it; never throws.
export async function sendEmail(email: Email) {
  const from = process.env.MAIL_FROM_EMAIL?.trim();
  if (!key() || !from) { console.warn("[email] Not sent (set BREVO_API_KEY and MAIL_FROM_EMAIL):", email.subject); return false; }
  try {
    const response = await brevo("/smtp/email", {
      sender: { email: from, name: process.env.MAIL_FROM_NAME?.trim() || "The Runway" },
      to: [{ email: email.to, ...(email.toName ? { name: email.toName } : {}) }],
      ...(email.replyTo ? { replyTo: email.replyTo } : {}),
      subject: email.subject, htmlContent: email.html, textContent: email.text,
    });
    if (!response.ok) console.error("[email] Brevo refused:", response.status, await response.text().catch(() => ""));
    return response.ok;
  } catch (error) {
    console.error("[email] Brevo request failed:", error);
    return false;
  }
}

// Adds an address to the Brevo newsletter list (or updates it if already there). Returns true on success; never throws.
export async function addToNewsletterList(email: string) {
  const listId = Number(process.env.BREVO_NEWSLETTER_LIST_ID);
  if (!key() || !Number.isInteger(listId) || listId <= 0) return false;
  try {
    const response = await brevo("/contacts", { email, listIds: [listId], updateEnabled: true });
    if (!response.ok) console.error("[newsletter] Brevo refused:", response.status, await response.text().catch(() => ""));
    return response.ok;
  } catch (error) {
    console.error("[newsletter] Brevo request failed:", error);
    return false;
  }
}

// For putting customer-typed text into email HTML.
export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
