import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { inTransaction } from "@/db/tx";
import { discountCodes, orderItems, orders, variants } from "@/db/schema";
import { OrderProblem } from "./orders";
import type { OrderEmail } from "./order-emails";
import { bankTransferDetails, nextStatuses, statusLabels, type OrderStatus, type PaymentMethod, type ShippingMethod } from "./store-settings";

// Moves an order to a new status in one transaction. The update only matches while the order still has the
// status we read, so a double click or two admins can't apply it twice. Cancelling puts the stock back
// and returns the discount code use.
export async function changeOrderStatus(number: string, to: OrderStatus) {
  return inTransaction(async tx => {
    const [order] = await tx.select().from(orders).where(eq(orders.number, number));
    if (!order) throw new OrderProblem("Order not found.");
    const from = order.status as OrderStatus;
    if (!nextStatuses[from]?.includes(to)) throw new OrderProblem(`An order that is ${statusLabels[from]?.toLowerCase() ?? from} can't be marked ${statusLabels[to].toLowerCase()}.`);

    const [updated] = await tx.update(orders)
      .set({ status: to, ...(to === "paid" ? { paidAt: new Date() } : {}) })
      .where(and(eq(orders.id, order.id), eq(orders.status, from)))
      .returning();
    if (!updated) throw new OrderProblem("Someone else just changed this order. Reload and try again.");

    if (to === "cancelled") {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      for (const item of items) {
        await tx.update(variants).set({ stock: sql`${variants.stock} + ${item.quantity}` })
          .where(and(eq(variants.productId, item.productId), eq(variants.size, item.size)));
      }
      if (order.discountCode) await tx.update(discountCodes).set({ usedCount: sql`greatest(${discountCodes.usedCount} - 1, 0)` }).where(eq(discountCodes.code, order.discountCode));
    }
    return updated;
  });
}

// Rebuilds the confirmation email's contents from a saved order (for "Resend confirmation").
export async function orderEmailFor(number: string): Promise<OrderEmail | null> {
  const [order] = await db.select().from(orders).where(eq(orders.number, number));
  if (!order) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(orderItems.id);
  return {
    number: order.number,
    customer: { email: order.email, name: order.name, line1: order.line1, city: order.city, postcode: order.postcode, country: order.country },
    lines: items.map(i => ({ name: i.name, size: i.size, quantity: i.quantity, total: i.totalCents / 100 })),
    subtotal: order.subtotalCents / 100, discount: order.discountCents / 100, code: order.discountCode,
    shipping: order.shippingMethod as ShippingMethod, total: order.totalCents / 100, payment: order.paymentMethod as PaymentMethod,
    bankDetails: order.paymentMethod === "bank" ? bankTransferDetails() : null,
  };
}
