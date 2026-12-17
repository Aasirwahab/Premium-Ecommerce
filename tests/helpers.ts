// Shared helpers for the test suite (pnpm test). Tests run against the Neon "test" branch from .env.test.
import { and, eq } from "drizzle-orm";
import { db } from "../src/db";
import { cartItems, carts, discountCodes, orders, variants } from "../src/db/schema";

if (process.env.TEST_DATABASE_BRANCH !== "test") {
  throw new Error("Refusing to run: tests create and delete data, so they only run with .env.test (TEST_DATABASE_BRANCH=test).");
}

export const customer = { email: "test@example.com", name: "Test Customer", line1: "1 Test Street", city: "Testville", postcode: "T1 1ST", country: "United Kingdom" };

export async function stockOf(productId: string, size: string) {
  const [row] = await db.select({ stock: variants.stock }).from(variants).where(and(eq(variants.productId, productId), eq(variants.size, size)));
  return row.stock;
}
export async function setStock(productId: string, size: string, stock: number) {
  await db.update(variants).set({ stock }).where(and(eq(variants.productId, productId), eq(variants.size, size)));
}
export async function codeUses(code = "RUNWAY10") {
  const [row] = await db.select().from(discountCodes).where(eq(discountCodes.code, code));
  return row.usedCount;
}

// A cart with these lines (and optional code). Everything made here is removed by cleanup().
const madeCarts: string[] = [], madeOrders: string[] = [];
export async function makeCart(lines: { productId: string; size: string; quantity: number; bundle?: boolean }[], discountCode: string | null = null) {
  const [cart] = await db.insert(carts).values({ discountCode }).returning();
  if (lines.length) await db.insert(cartItems).values(lines.map(line => ({ cartId: cart.id, bundle: false, ...line })));
  madeCarts.push(cart.id);
  return cart.id;
}
export const trackOrder = (number: string) => { madeOrders.push(number); };
export async function cleanup() {
  for (const id of madeCarts.splice(0)) await db.delete(carts).where(eq(carts.id, id));
  for (const number of madeOrders.splice(0)) await db.delete(orders).where(eq(orders.number, number));
}
