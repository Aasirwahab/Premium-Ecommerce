"use server";
import { currentUser } from "@/lib/auth";
import { currentCartId, readBag } from "@/lib/bag";
import { OrderProblem, placeOrder } from "@/lib/orders";
import { allowed, clientIp, limits, tooMany } from "@/lib/rate-limit";
import { sendOrderEmails } from "@/lib/order-emails";
import { bankTransferDetails, countries, paymentLabels, shippingOptions, type PaymentMethod, type ShippingMethod } from "@/lib/store-settings";

export type PlacedOrder = {
  number: string; email: string; payment: PaymentMethod; total: number;
  lines: { key: number; name: string; size: string; quantity: number }[];
  bankDetails: string | null; // shown after a bank-transfer order
  emailed: boolean; // a confirmation email went out
};
export type CheckoutResult = { error?: string; order?: PlacedOrder };

const text = (data: FormData, key: string, max = 120) => String(data.get(key) ?? "").trim().slice(0, max);

// Places a real order from the shopper's own bag. Prices, stock and the code are all checked on the server.
export async function submitOrder(_: CheckoutResult, data: FormData): Promise<CheckoutResult> {
  // Orders need an account. Checked here too, because actions can be called without the page.
  const user = await currentUser();
  if (!user) return { error: "Please sign in to place your order." };
  const customer = {
    email: user.email.toLowerCase(), // always the account's email, so the order shows in that account
    name: [text(data, "first", 60), text(data, "last", 60)].filter(Boolean).join(" "),
    line1: text(data, "address"), city: text(data, "city", 80), postcode: text(data, "postcode", 20), country: text(data, "country", 60),
  };
  const shipping = String(data.get("shipping")) as ShippingMethod, payment = String(data.get("payment")) as PaymentMethod;

  if (!text(data, "first") || !text(data, "last") || !customer.line1 || !customer.city || !customer.postcode) return { error: "Fill in your name and delivery address." };
  if (!countries.includes(customer.country)) return { error: "Choose a delivery country." };
  if (!(shipping in shippingOptions)) return { error: "Choose a shipping method." };
  if (!(payment in paymentLabels) || (payment === "bank" && !bankTransferDetails())) return { error: "Choose how you'd like to pay." };

  const cartId = await currentCartId();
  const bag = await readBag(cartId);
  if (!cartId || !bag.lines.length) return { error: "Your bag is empty." };
  if (!(await allowed(["order:ip:" + await clientIp(), limits.orderPerIp]))) return { error: tooMany };

  try {
    const { number, totalCents } = await placeOrder({ cartId, bag, userId: user.id, customer, shipping, payment });
    // The order is saved; the emails can't undo it. A failed confirmation leaves orders.confirmation_sent_at empty.
    const emailed = await sendOrderEmails({
      number, customer, shipping, payment, total: totalCents / 100, subtotal: bag.subtotal, discount: bag.discount, code: bag.code,
      lines: bag.lines.map(line => ({ name: line.name, size: line.size, quantity: line.quantity, total: line.total })),
      bankDetails: payment === "bank" ? bankTransferDetails() : null,
    }).catch(error => { console.error("[email] Order emails failed:", error); return false; });
    return { order: {
      number, email: customer.email, payment, total: totalCents / 100,
      lines: bag.lines.map(line => ({ key: line.key, name: line.name, size: line.size, quantity: line.quantity })),
      bankDetails: payment === "bank" ? bankTransferDetails() : null, emailed,
    } };
  } catch (error) {
    if (error instanceof OrderProblem) return { error: error.message };
    console.error("placeOrder failed", error);
    return { error: "We couldn't place your order. Nothing was charged — please try again." };
  }
}
