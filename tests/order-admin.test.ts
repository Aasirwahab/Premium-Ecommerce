import assert from "node:assert/strict";
import { after, test } from "node:test";
import { cleanup, codeUses, customer, makeCart, setStock, stockOf, trackOrder } from "./helpers";
import { readBag } from "../src/lib/bag";
import { OrderProblem, placeOrder } from "../src/lib/orders";
import { changeOrderStatus } from "../src/lib/order-admin";

after(cleanup);

async function newOrder(productId: string, size: string, quantity: number, code: string | null = null) {
  const cart = await makeCart([{ productId, size, quantity }], code);
  const { number } = await placeOrder({ cartId: cart, bag: await readBag(cart), userId: null, customer, shipping: "standard", payment: "cod" });
  trackOrder(number);
  return number;
}

test("orders move awaiting payment → paid → shipped, and shipped is final", async () => {
  const stock = await stockOf("blazer", "M");
  const number = await newOrder("blazer", "M", 1);
  try {
    await assert.rejects(changeOrderStatus(number, "shipped"), OrderProblem, "can't ship before payment");
    const paid = await changeOrderStatus(number, "paid");
    assert.equal(paid.status, "paid");
    assert.ok(paid.paidAt instanceof Date);
    await assert.rejects(changeOrderStatus(number, "paid"), OrderProblem, "can't mark paid twice");
    assert.equal((await changeOrderStatus(number, "shipped")).status, "shipped");
    await assert.rejects(changeOrderStatus(number, "cancelled"), OrderProblem, "can't cancel after shipping");
    assert.equal(await stockOf("blazer", "M"), stock - 1, "shipped stock stays taken");
  } finally {
    await setStock("blazer", "M", stock); // the test order is deleted afterwards, so give its stock back
  }
});

test("cancelling puts the stock and the code use back, exactly once", async () => {
  const stock = await stockOf("sweatshirtPlus", "S"), uses = await codeUses();
  const number = await newOrder("sweatshirtPlus", "S", 3, "RUNWAY10");
  assert.equal(await stockOf("sweatshirtPlus", "S"), stock - 3);
  await changeOrderStatus(number, "cancelled");
  assert.equal(await stockOf("sweatshirtPlus", "S"), stock);
  assert.equal(await codeUses(), uses);
  await assert.rejects(changeOrderStatus(number, "cancelled"), OrderProblem);
  assert.equal(await stockOf("sweatshirtPlus", "S"), stock, "no double restock");
});

test("an unknown order is refused", async () => {
  await assert.rejects(changeOrderStatus("RW-NOPE00", "paid"), OrderProblem);
});
