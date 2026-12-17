"use server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { discountCodes, variants } from "@/db/schema";
import { requireAdminAction } from "@/lib/admin";
import { changeOrderStatus, orderEmailFor } from "@/lib/order-admin";
import { statusLabels, type OrderStatus } from "@/lib/store-settings";
import { sendOrderEmails, sendStatusEmail } from "@/lib/order-emails";
import { OrderProblem } from "@/lib/orders";

export type AdminResult = { error?: string; done?: string };

// Every admin action checks the role again: server actions can be called directly, not only from the page.
async function guarded(work: () => Promise<AdminResult>): Promise<AdminResult> {
  try { await requireAdminAction(); } catch { return { error: "You need to be signed in as an admin." }; }
  try { return await work(); } catch (error) {
    if (error instanceof OrderProblem) return { error: error.message };
    console.error("[admin]", error);
    return { error: "That didn't work. Please try again." };
  }
}

export async function setOrderStatus(number: string, to: OrderStatus): Promise<AdminResult> {
  return guarded(async () => {
    if (typeof number !== "string" || !(to in statusLabels) || to === "awaiting_payment") return { error: "Unknown change." };
    const order = await changeOrderStatus(number, to);
    const emailed = await sendStatusEmail(order, to);
    return { done: `${number} marked ${statusLabels[to].toLowerCase()}${emailed ? " and the customer was emailed" : " (no email sent: Brevo isn't set up)"}.` };
  });
}

export async function resendConfirmation(number: string): Promise<AdminResult> {
  return guarded(async () => {
    const email = typeof number === "string" ? await orderEmailFor(number) : null;
    if (!email) return { error: "Order not found." };
    const sent = await sendOrderEmails(email);
    return sent ? { done: `Confirmation sent to ${email.customer.email}.` } : { error: "Couldn't send it. Check the Brevo settings and the server log." };
  });
}

export async function setStock(variantId: number, stock: number): Promise<AdminResult> {
  return guarded(async () => {
    if (!Number.isInteger(variantId) || !Number.isInteger(stock) || stock < 0 || stock > 100000) return { error: "Stock must be a whole number, 0 or more." };
    const [row] = await db.update(variants).set({ stock }).where(eq(variants.id, variantId)).returning({ sku: variants.sku });
    if (!row) return { error: "Size not found." };
    return { done: `${row.sku} stock set to ${stock}.` };
  });
}

export async function saveDiscountCode(_: AdminResult, data: FormData): Promise<AdminResult> {
  return guarded(async () => {
    const code = String(data.get("code") ?? "").trim().toUpperCase();
    const percentOff = Number(data.get("percentOff"));
    const limitText = String(data.get("usageLimit") ?? "").trim(), endsText = String(data.get("endsAt") ?? "").trim();
    const usageLimit = limitText ? Number(limitText) : null, endsAt = endsText ? new Date(endsText + "T23:59:59Z") : null;
    if (!/^[A-Z0-9_-]{3,40}$/.test(code)) return { error: "Codes are 3–40 letters, numbers, - or _." };
    if (!Number.isInteger(percentOff) || percentOff < 1 || percentOff > 90) return { error: "Percent off must be a whole number from 1 to 90." };
    if (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 1)) return { error: "Usage limit must be a whole number, or empty for no limit." };
    if (endsAt && Number.isNaN(endsAt.getTime())) return { error: "Choose a valid end date." };
    await db.insert(discountCodes).values({ code, percentOff, usageLimit, endsAt, active: true })
      .onConflictDoUpdate({ target: discountCodes.code, set: { percentOff, usageLimit, endsAt, active: true } });
    return { done: `${code} saved: ${percentOff}% off.` };
  });
}

export async function setCodeActive(code: string, active: boolean): Promise<AdminResult> {
  return guarded(async () => {
    const [row] = await db.update(discountCodes).set({ active: Boolean(active) }).where(eq(discountCodes.code, String(code))).returning({ code: discountCodes.code });
    if (!row) return { error: "Code not found." };
    return { done: `${row.code} ${active ? "turned on" : "turned off"}.` };
  });
}

