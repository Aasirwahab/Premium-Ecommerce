import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { currentUser } from "./auth";
import { db } from "@/db";
import { cartItems, carts, discountCodes, products, variants } from "@/db/schema";
import { looks } from "@/app/runway-data";
import { emptyBag, type Bag } from "./bag-types";

const COOKIE = "cart_id", MAX_QUANTITY = 99, BUNDLE_OFF = 0.1;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function setCartCookie(id: string) {
  (await cookies()).set(COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 60 });
}

// The signed-in customer's latest bag, if they have one.
async function latestCartOf(userId: string) {
  const [row] = await db.select({ id: carts.id }).from(carts).where(eq(carts.userId, userId)).orderBy(desc(carts.updatedAt)).limit(1);
  return row?.id ?? null;
}

// The cart id for this request: the cookie's cart, unless it belongs to someone else.
// A signed-in customer without a cookie (new device) gets their latest bag back.
export async function currentCartId() {
  const user = await currentUser();
  const id = (await cookies()).get(COOKIE)?.value;
  if (id && UUID.test(id)) {
    const [row] = await db.select({ id: carts.id, userId: carts.userId }).from(carts).where(eq(carts.id, id));
    if (row && (!row.userId || row.userId === user?.id)) return row.id;
  }
  return user ? latestCartOf(user.id) : null;
}

// The cart id, creating the cart and its cookie on first use.
export async function ensureCartId() {
  const existing = await currentCartId();
  if (existing) {
    if ((await cookies()).get(COOKIE)?.value !== existing) await setCartCookie(existing);
    return existing;
  }
  const user = await currentUser();
  const [row] = await db.insert(carts).values({ userId: user?.id ?? null }).returning({ id: carts.id });
  await setCartCookie(row.id);
  return row.id;
}

// After sign-in: a guest bag joins the customer's own bag (within stock), or becomes theirs if they had none.
export async function adoptBag(userId: string) {
  const id = (await cookies()).get(COOKIE)?.value;
  const [guest] = id && UUID.test(id) ? await db.select().from(carts).where(eq(carts.id, id)) : [];
  const mine = await latestCartOf(userId);
  if (guest && !guest.userId) {
    if (!mine) {
      await db.update(carts).set({ userId, updatedAt: sql`now()` }).where(eq(carts.id, guest.id));
      return;
    }
    const items = await db.select().from(cartItems).where(eq(cartItems.cartId, guest.id));
    for (const item of items) {
      const amount = Math.min(item.quantity, (await roomFor(mine, item.productId, item.size)) ?? 0);
      if (amount) await db.insert(cartItems).values({ cartId: mine, productId: item.productId, size: item.size, quantity: amount, bundle: item.bundle })
        .onConflictDoUpdate({ target: [cartItems.cartId, cartItems.productId, cartItems.size, cartItems.bundle], set: { quantity: sql`${cartItems.quantity} + ${amount}` } });
    }
    if (guest.discountCode) await db.update(carts).set({ discountCode: guest.discountCode }).where(and(eq(carts.id, mine), isNull(carts.discountCode)));
    await db.delete(carts).where(eq(carts.id, guest.id));
  }
  if (mine) { await touch(mine); await setCartCookie(mine); }
}

// After sign-out the bag stays with the account, not on this device.
export async function forgetBag() {
  (await cookies()).delete(COOKIE);
}

// A code that can be used right now, or null.
export async function validCode(input: string) {
  const code = input.trim().toUpperCase();
  if (!code || code.length > 40) return null;
  const [row] = await db.select().from(discountCodes).where(eq(discountCodes.code, code));
  const now = new Date();
  if (!row || !row.active || (row.startsAt && row.startsAt > now) || (row.endsAt && row.endsAt < now) || (row.usageLimit !== null && row.usedCount >= row.usageLimit)) return null;
  return row;
}

// The look whose pieces are exactly these ids, if any.
export const lookFor = (ids: string[]) => looks.find(look => look.products.length === ids.length && look.products.every(id => ids.includes(id)));

// Reads and prices the bag. All prices come from the database; nothing from the browser is trusted.
export async function readBag(cartId: string | null, notice?: string): Promise<Bag> {
  if (!cartId) return notice ? { ...emptyBag, notice } : emptyBag;
  const [cart] = await db.select().from(carts).where(eq(carts.id, cartId));
  const rows = await db.select({ item: cartItems, title: products.title, handle: products.handle, priceCents: products.priceCents })
    .from(cartItems).innerJoin(products, eq(products.id, cartItems.productId))
    .where(eq(cartItems.cartId, cartId)).orderBy(cartItems.id);

  // A bundle line keeps its discount only while every piece of its look is in the bag as a bundle.
  const bundled = new Set(rows.filter(r => r.item.bundle).map(r => r.item.productId));
  const lines = rows.map(({ item, title, handle, priceCents }) => {
    const look = item.bundle ? looks.find(l => l.products.includes(item.productId)) : undefined;
    const discount = Boolean(look && look.products.every(id => bundled.has(id)));
    const totalCents = Math.round(priceCents * item.quantity * (discount ? 1 - BUNDLE_OFF : 1));
    return { key: item.id, id: item.productId, name: title, handle, size: item.size, quantity: item.quantity, discount, unitPrice: priceCents / 100, total: totalCents / 100 };
  });
  const subtotalCents = lines.reduce((sum, line) => sum + Math.round(line.total * 100), 0);

  // Drop a code that has expired or run out since it was applied.
  let code = cart?.discountCode ? await validCode(cart.discountCode) : null;
  if (cart?.discountCode && !code) await db.update(carts).set({ discountCode: null }).where(eq(carts.id, cartId));
  if (!lines.length) code = null;
  const discountCents = code ? Math.round(subtotalCents * code.percentOff / 100) : 0;

  return { lines, subtotal: subtotalCents / 100, code: code?.code ?? null, discount: discountCents / 100, ...(notice ? { notice } : {}) };
}

// How many of a size can still be added, counting what is already in the bag (bundle and single lines share stock).
export async function roomFor(cartId: string, productId: string, size: string, exceptKey?: number) {
  const [variant] = await db.select({ stock: variants.stock }).from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(and(eq(variants.productId, productId), eq(variants.size, size), eq(products.active, true)));
  if (!variant) return null; // unknown product or size
  const [held] = await db.select({ total: sql<number>`coalesce(sum(${cartItems.quantity}), 0)::int` }).from(cartItems)
    .where(and(eq(cartItems.cartId, cartId), eq(cartItems.productId, productId), eq(cartItems.size, size), exceptKey === undefined ? undefined : sql`${cartItems.id} <> ${exceptKey}`));
  return Math.max(0, Math.min(variant.stock, MAX_QUANTITY) - held.total);
}

export async function touch(cartId: string) {
  await db.update(carts).set({ updatedAt: sql`now()` }).where(eq(carts.id, cartId));
}
