import "server-only";
import { randomInt } from "node:crypto";
import { and, eq, gte, sql } from "drizzle-orm";
import { inTransaction } from "@/db/tx";
import { cartItems, carts, discountCodes, orderItems, orders, variants } from "@/db/schema";
import type { Bag } from "./bag-types";
import { shippingOptions, type PaymentMethod, type ShippingMethod } from "./store-settings";

export type Customer = { email: string; name: string; line1: string; city: string; postcode: string; country: string };

// A reason to stop that the customer can act on (the transaction is rolled back).
export class OrderProblem extends Error {}

const cents = (dollars: number) => Math.round(dollars * 100);
// e.g. RW-7K3F9Q. No 0/O/1/I, so it reads cleanly over the phone.
const orderNumber = () => "RW-" + Array.from({ length: 6 }, () => "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"[randomInt(32)]).join("");

// Turns a server-priced bag into an order in one transaction: takes the stock (only if enough is left),
// uses up the discount code (only if it's still valid), saves the order and empties the bag.
// If anything fails, nothing is changed.
export async function placeOrder(input: { cartId: string; bag: Bag; userId: string | null; customer: Customer; shipping: ShippingMethod; payment: PaymentMethod }) {
  const { cartId, bag, userId, customer, shipping, payment } = input;
  if (!bag.lines.length) throw new OrderProblem("Your bag is empty.");

  const subtotalCents = cents(bag.subtotal), discountCents = cents(bag.discount), shippingCents = shippingOptions[shipping].cents;
  const totalCents = subtotalCents - discountCents + shippingCents;

  // Bundle and single lines of the same size share stock, so take it per product and size.
  const needed = new Map<string, { productId: string; size: string; name: string; quantity: number }>();
  for (const line of bag.lines) {
    const key = line.id + "|" + line.size, entry = needed.get(key);
    if (entry) entry.quantity += line.quantity;
    else needed.set(key, { productId: line.id, size: line.size, name: line.name, quantity: line.quantity });
  }

  return inTransaction(async tx => {
    for (const { productId, size, name, quantity } of needed.values()) {
      const taken = await tx.update(variants).set({ stock: sql`${variants.stock} - ${quantity}` })
        .where(and(eq(variants.productId, productId), eq(variants.size, size), gte(variants.stock, quantity)))
        .returning({ id: variants.id });
      if (!taken.length) throw new OrderProblem(`Sorry, we don't have ${quantity} of ${name} in size ${size} any more. Please update your bag.`);
    }

    if (bag.code) {
      const used = await tx.update(discountCodes).set({ usedCount: sql`${discountCodes.usedCount} + 1` })
        .where(and(eq(discountCodes.code, bag.code), eq(discountCodes.active, true),
          sql`(${discountCodes.startsAt} is null or ${discountCodes.startsAt} <= now())`,
          sql`(${discountCodes.endsAt} is null or ${discountCodes.endsAt} >= now())`,
          sql`(${discountCodes.usageLimit} is null or ${discountCodes.usedCount} < ${discountCodes.usageLimit})`))
        .returning({ code: discountCodes.code });
      if (!used.length) throw new OrderProblem(`The code ${bag.code} can't be used any more. Remove it from your bag to continue.`);
    }

    const [order] = await tx.insert(orders).values({
      number: orderNumber(), userId, ...customer, shippingMethod: shipping, paymentMethod: payment,
      discountCode: bag.code, subtotalCents, discountCents, shippingCents, totalCents,
    }).returning({ id: orders.id, number: orders.number });

    await tx.insert(orderItems).values(bag.lines.map(line => ({
      orderId: order.id, productId: line.id, name: line.name, size: line.size, quantity: line.quantity,
      unitPriceCents: cents(line.unitPrice), totalCents: cents(line.total), bundle: line.discount,
    })));

    await tx.delete(cartItems).where(eq(cartItems.cartId, cartId));
    await tx.update(carts).set({ discountCode: null, updatedAt: sql`now()` }).where(eq(carts.id, cartId));

    return { number: order.number, totalCents };
  });
}
