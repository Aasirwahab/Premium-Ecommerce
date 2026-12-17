import assert from "node:assert/strict";
import { after, test } from "node:test";
import { cleanup, makeCart, setStock, stockOf } from "./helpers";
import { lookFor, readBag, roomFor } from "../src/lib/bag";
import { looks } from "../src/app/runway-data";

after(cleanup);
const look = looks[0].products; // three pieces: top, trousers, shoes

test("a whole look added as a bundle gets 10% off each piece", async () => {
  const cart = await makeCart(look.map((id, i) => ({ productId: id, size: ["S", "30", "40"][i], quantity: 1, bundle: true })));
  const bag = await readBag(cart);
  assert.equal(bag.lines.length, 3);
  assert.ok(bag.lines.every(line => line.discount));
  assert.equal(bag.subtotal, Math.round((199 + 199 + 149) * 0.9 * 100) / 100);
});

test("the bundle price stops when a piece of the look is removed", async () => {
  const cart = await makeCart(look.slice(0, 2).map((id, i) => ({ productId: id, size: ["S", "30"][i], quantity: 1, bundle: true })));
  const bag = await readBag(cart);
  assert.ok(bag.lines.every(line => !line.discount));
  assert.equal(bag.subtotal, 199 + 199);
});

test("a bundle flag forced onto a single item gives no discount", async () => {
  const cart = await makeCart([{ productId: "luka", size: "40", quantity: 1, bundle: true }]);
  const bag = await readBag(cart);
  assert.equal(bag.lines[0].discount, false);
  assert.equal(bag.subtotal, 149);
});

test("only a complete look counts as a bundle", () => {
  assert.ok(lookFor(look));
  assert.equal(lookFor(look.slice(0, 2)), undefined);
  assert.equal(lookFor(["luka"]), undefined);
});

test("room in the bag is capped by stock, counting what's already in it", async () => {
  const before = await stockOf("hoodie", "S");
  try {
    await setStock("hoodie", "S", 3);
    const cart = await makeCart([{ productId: "hoodie", size: "S", quantity: 2 }]);
    assert.equal(await roomFor(cart, "hoodie", "S"), 1);
    assert.equal(await roomFor(cart, "hoodie", "XXL"), null, "unknown size");
    assert.equal(await roomFor(cart, "no-such-product", "S"), null, "unknown product");
  } finally {
    await setStock("hoodie", "S", before);
  }
});

test("an unknown or missing cart reads as an empty bag", async () => {
  assert.deepEqual((await readBag(null)).lines, []);
});
