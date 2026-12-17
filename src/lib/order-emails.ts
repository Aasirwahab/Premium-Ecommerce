import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { escapeHtml as h, sendEmail, storeInbox } from "./email";
import { paymentLabels, shippingOptions, type PaymentMethod, type ShippingMethod } from "./store-settings";

export type OrderEmail = {
  number: string;
  customer: { email: string; name: string; line1: string; city: string; postcode: string; country: string };
  lines: { name: string; size: string; quantity: number; total: number }[];
  subtotal: number; discount: number; code: string | null; shipping: ShippingMethod; total: number;
  payment: PaymentMethod; bankDetails: string | null;
};

const money = (value: number) => "$" + value.toFixed(2);

function howToPay(o: OrderEmail) {
  if (o.payment === "cod") return { html: `<p>Please have <b>${money(o.total)}</b> ready in cash when your order arrives.</p>`, text: `Please have ${money(o.total)} ready in cash when your order arrives.` };
  return {
    html: `<p>Please transfer <b>${money(o.total)}</b> to the account below, using <b>${h(o.number)}</b> as the reference. We'll send your order as soon as the payment arrives.</p><pre style="font:inherit;white-space:pre-wrap;background:#f4f2ed;padding:14px 16px">${h(o.bankDetails ?? "")}</pre>`,
    text: `Please transfer ${money(o.total)} to the account below, using ${o.number} as the reference. We'll send your order as soon as the payment arrives.\n\n${o.bankDetails ?? ""}`,
  };
}

function summary(o: OrderEmail) {
  const rows = o.lines.map(l => `<tr><td style="padding:6px 0">${h(l.name)} · ${h(l.size)} × ${l.quantity}</td><td style="padding:6px 0;text-align:right">${money(l.total)}</td></tr>`).join("");
  const extra = [
    ["Subtotal", money(o.subtotal)],
    ...(o.discount ? [[`Discount (${o.code})`, "−" + money(o.discount)]] : []),
    ["Shipping", shippingOptions[o.shipping].cents ? money(shippingOptions[o.shipping].cents / 100) : "Free"],
  ].map(([label, value]) => `<tr><td style="padding:4px 0;color:#555">${h(label)}</td><td style="padding:4px 0;text-align:right;color:#555">${value}</td></tr>`).join("");
  const address = [o.customer.name, o.customer.line1, `${o.customer.city} ${o.customer.postcode}`, o.customer.country];
  return {
    html: `<table style="width:100%;border-collapse:collapse;border-top:1px solid #ddd;margin:18px 0">${rows}${extra}<tr><td style="padding:8px 0;border-top:1px solid #ddd"><b>Total</b></td><td style="padding:8px 0;border-top:1px solid #ddd;text-align:right"><b>${money(o.total)}</b></td></tr></table>
<p style="color:#555">Delivery to:<br>${address.map(h).join("<br>")}<br>${h(shippingOptions[o.shipping].label)} · ${h(paymentLabels[o.payment])}</p>`,
    text: o.lines.map(l => `${l.name} · ${l.size} × ${l.quantity}  ${money(l.total)}`).join("\n")
      + `\nSubtotal ${money(o.subtotal)}${o.discount ? `\nDiscount (${o.code}) −${money(o.discount)}` : ""}\nTotal ${money(o.total)}\n\nDelivery to:\n${address.join("\n")}\n${shippingOptions[o.shipping].label} · ${paymentLabels[o.payment]}`,
  };
}

const wrap = (body: string) => `<div style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.55;color:#111;max-width:560px;margin:0 auto;padding:24px">${body}</div>`;

// Confirmation to the customer and a copy to the store inbox. Never throws; the order is already saved.
// Returns whether the customer's confirmation was sent.
export async function sendOrderEmails(o: OrderEmail): Promise<boolean> {
  const pay = howToPay(o), items = summary(o);
  const sent = await sendEmail({
    to: o.customer.email, toName: o.customer.name,
    subject: `Your order ${o.number}`,
    html: wrap(`<p style="letter-spacing:.2em;font-size:11px;color:#888;text-transform:uppercase">Order ${h(o.number)}</p><h1 style="font-weight:400;font-size:26px;margin:0 0 14px">Thank you for your order, ${h(o.customer.name.split(" ")[0])}.</h1>${pay.html}${items.html}<p>Questions? Just reply to this email and quote <b>${h(o.number)}</b>.</p>`),
    text: `Thank you for your order ${o.number}.\n\n${pay.text}\n\n${items.text}\n\nQuestions? Reply to this email and quote ${o.number}.`,
    ...(storeInbox() ? { replyTo: { email: storeInbox()! } } : {}),
  });
  if (sent) await db.update(orders).set({ confirmationSentAt: new Date() }).where(eq(orders.number, o.number)).catch(error => console.error("[email] Couldn't record confirmation:", error));

  const inbox = storeInbox();
  if (inbox) await sendEmail({
    to: inbox, subject: `New order ${o.number} · ${money(o.total)} · ${paymentLabels[o.payment]}`,
    replyTo: { email: o.customer.email, name: o.customer.name },
    html: wrap(`<h1 style="font-weight:400;font-size:22px">New order ${h(o.number)}</h1><p>From ${h(o.customer.name)} &lt;${h(o.customer.email)}&gt;. Status: awaiting payment.</p>${items.html}`),
    text: `New order ${o.number} from ${o.customer.name} <${o.customer.email}>. Status: awaiting payment.\n\n${items.text}`,
  });
  return sent;
}

const statusMessages = {
  paid: { subject: "Payment received", line: "We've received your payment. We're getting your order ready and will email you when it's on its way." },
  shipped: { subject: "Your order is on its way", line: "Good news: your order has left us and is on its way to you." },
  cancelled: { subject: "Your order has been cancelled", line: "Your order has been cancelled. If you paid by bank transfer, we'll refund you. If you didn't ask for this, just reply to this email." },
} as const;

// Tells the customer their order moved to paid, shipped or cancelled. Returns whether it was sent; never throws.
export async function sendStatusEmail(o: { number: string; email: string; name: string }, status: keyof typeof statusMessages) {
  const message = statusMessages[status];
  return sendEmail({
    to: o.email, toName: o.name,
    subject: `${message.subject} · ${o.number}`,
    html: wrap(`<p style="letter-spacing:.2em;font-size:11px;color:#888;text-transform:uppercase">Order ${h(o.number)}</p><h1 style="font-weight:400;font-size:24px;margin:0 0 14px">${h(message.subject)}</h1><p>Hi ${h(o.name.split(" ")[0])},</p><p>${h(message.line)}</p><p>Questions? Just reply to this email and quote <b>${h(o.number)}</b>.</p>`),
    text: `${message.subject} · ${o.number}\n\nHi ${o.name.split(" ")[0]},\n\n${message.line}\n\nQuestions? Reply to this email and quote ${o.number}.`,
    ...(storeInbox() ? { replyTo: { email: storeInbox()! } } : {}),
  });
}
