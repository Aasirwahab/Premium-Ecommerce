import assert from "node:assert/strict";
import { after, test } from "node:test";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { cartItems, discountCodes, orderItems, orders } from "../src/db/schema";
import { cleanup, codeUses, customer, makeCart, setStock, stockOf, trackOrder } from "./helpers";
import { readBag } from "../src/lib/bag";
import { OrderProblem, placeOrder } from "../src/lib/orders";
import { changeOrderStatus } from "../src/lib/order-admin";

after(cleanup);

test("placing an order takes stock, uses the code, saves items and empties the bag", async () => {
  const stock = await stockOf("sweatshirt", "M"), uses = await codeUses();
  const cart = await makeCart([{ productId: "sweatshirt", size: "M", quantity: 2 }], "RUNWAY10");
  const { number, totalCents } = await placeOrder({ cartId: cart, bag: await readBag(cart), userId: null, customer, shipping: "express", payment: "cod" });
  trackOrder(number);
  try {
    assert.match(number, /^RW-[2-9A-Z]{6}$/);
    assert.equal(totalCents, 2 * 19900 - 3980 + 1500); // 10% off, plus $15 express
    assert.equal(await stockOf("sweatshirt", "M"), stock - 2);
    assert.equal(await codeUses(), uses + 1);
    const [order] = await db.select().from(orders).where(eq(orders.number, number));
    assert.equal(order.status, "awaiting_payment");
    assert.equal((await db.select().from(orderItems).where(eq(orderItems.orderId, order.id))).length, 1);
    assert.equal((await db.select().from(cartItems).where(eq(cartItems.cartId, cart))).length, 0, "bag emptied");
  } finally {
    await changeOrderStatus(number, "cancelled"); // puts stock and the code use back
  }
  assert.equal(await stockOf("sweatshirt", "M"), stock);
  assert.equal(await codeUses(), uses);
});

test("not enough stock refuses the whole order and changes nothing", async () => {
  const hoodie = await stockOf("hoodie", "L"), tshirt = await stockOf("tshirt", "XL"), uses = await codeUses();
  try {
    await setStock("tshirt", "XL", 1);
    const cart = await makeCart([{ productId: "hoodie", size: "L", quantity: 1 }, { productId: "tshirt", size: "XL", quantity: 2 }], "RUNWAY10");
    await assert.rejects(placeOrder({ cartId: cart, bag: await readBag(cart), userId: null, customer, shipping: "standard", payment: "cod" }), OrderProblem);
    assert.equal(await stockOf("hoodie", "L"), hoodie, "first line's stock rolled back");
    assert.equal(await codeUses(), uses, "code use rolled back");
    assert.equal((await db.select().from(cartItems).where(eq(cartItems.cartId, cart))).length, 2, "bag kept");
  } finally {
    await setStock("tshirt", "XL", tshirt);
  }
});

test("a code that was used up in the meantime refuses the order", async () => {
  const uses = await codeUses();
  try {
    const cart = await makeCart([{ productId: "luka", size: "41", quantity: 1 }], "RUNWAY10");
    const bag = await readBag(cart);
    await db.update(discountCodes).set({ usageLimit: uses }).where(eq(discountCodes.code, "RUNWAY10"));
    await assert.rejects(placeOrder({ cartId: cart, bag, userId: null, customer, shipping: "standard", payment: "cod" }), /RUNWAY10/);
  } finally {
    await db.update(discountCodes).set({ usageLimit: null }).where(eq(discountCodes.code, "RUNWAY10"));
  }
});

test("an empty bag can't be ordered", async () => {
  const cart = await makeCart([]);
  await assert.rejects(placeOrder({ cartId: cart, bag: await readBag(cart), userId: null, customer, shipping: "standard", payment: "cod" }), OrderProblem);
});
