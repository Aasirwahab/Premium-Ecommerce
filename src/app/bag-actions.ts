"use server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { cartItems, carts } from "@/db/schema";
import { currentCartId, ensureCartId, lookFor, readBag, roomFor, touch, validCode } from "@/lib/bag";
import type { Bag } from "@/lib/bag-types";

// Every action re-checks its input and returns the whole bag, priced on the server.
const isText = (value: unknown, max = 60): value is string => typeof value === "string" && value.length > 0 && value.length <= max;
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 99;

export async function getBag(): Promise<Bag> {
  return readBag(await currentCartId());
}

export async function addToBag(items: { id: string; size: string }[], quantity = 1, bundle = false): Promise<Bag> {
  if (!Array.isArray(items) || !items.length || items.length > 10 || !items.every(item => isText(item?.id) && isText(item?.size)) || !isCount(quantity) || quantity < 1) {
    return readBag(await currentCartId(), "That item couldn't be added.");
  }
  // The bundle price is only for a complete runway look added together.
  const asBundle = bundle === true && Boolean(lookFor(items.map(item => item.id)));
  const cartId = await ensureCartId();
  const short: string[] = [];
  let added = 0;
  for (const { id, size } of items) {
    const room = await roomFor(cartId, id, size);
    if (room === null) return readBag(cartId, "That item couldn't be added.");
    const amount = Math.min(quantity, room);
    if (amount < quantity) short.push(size);
    if (!amount) continue;
    added += amount;
    await db.insert(cartItems).values({ cartId, productId: id, size, quantity: amount, bundle: asBundle })
      .onConflictDoUpdate({ target: [cartItems.cartId, cartItems.productId, cartItems.size, cartItems.bundle], set: { quantity: sql`${cartItems.quantity} + ${amount}` } });
  }
  await touch(cartId);
  const notice = !short.length ? undefined : added ? "Not enough stock in size " + short.join(", ") + ". We added what we have." : "Sorry, size " + short.join(", ") + " is sold out.";
  return readBag(cartId, notice);
}

export async function setLineQuantity(key: number, quantity: number): Promise<Bag> {
  const cartId = await currentCartId();
  if (!cartId || !Number.isInteger(key) || !isCount(quantity)) return readBag(cartId);
  const owned = and(eq(cartItems.id, key), eq(cartItems.cartId, cartId)); // only lines in this shopper's own cart
  if (quantity === 0) {
    await db.delete(cartItems).where(owned);
    return readBag(cartId);
  }
  const [line] = await db.select().from(cartItems).where(owned);
  if (!line) return readBag(cartId);
  const room = await roomFor(cartId, line.productId, line.size, key);
  const next = Math.min(quantity, room ?? 0);
  if (next === 0) await db.delete(cartItems).where(owned);
  else await db.update(cartItems).set({ quantity: next }).where(owned);
  await touch(cartId);
  return readBag(cartId, next < quantity ? "That's all we have in size " + line.size + "." : undefined);
}

export async function removeLine(key: number): Promise<Bag> {
  return setLineQuantity(key, 0);
}

export async function applyCode(input: string): Promise<Bag & { applied: boolean }> {
  const cartId = await currentCartId();
  const code = cartId && typeof input === "string" ? await validCode(input) : null;
  if (!cartId || !code) return { ...(await readBag(cartId)), applied: false };
  await db.update(carts).set({ discountCode: code.code, updatedAt: sql`now()` }).where(eq(carts.id, cartId));
  return { ...(await readBag(cartId)), applied: true };
}

export async function removeCode(): Promise<Bag> {
  const cartId = await currentCartId();
  if (cartId) await db.update(carts).set({ discountCode: null }).where(eq(carts.id, cartId));
  return readBag(cartId);
}

export async function clearBag(): Promise<Bag> {
  const cartId = await currentCartId();
  if (cartId) {
    await db.delete(cartItems).where(eq(cartItems.cartId, cartId));
    await db.update(carts).set({ discountCode: null }).where(eq(carts.id, cartId));
  }
  return readBag(cartId);
}
