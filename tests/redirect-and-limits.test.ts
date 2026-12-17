import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import "./helpers";
import { safeRedirect } from "../src/lib/auth";
import { withinLimit } from "../src/lib/rate-limit";

test("sign-in only redirects to pages on this site", () => {
  assert.equal(safeRedirect("/account"), "/account");
  assert.equal(safeRedirect("/products/luka-5?size=40#top"), "/products/luka-5?size=40#top");
  for (const bad of ["//evil.com", "/\t/evil.com", "/\n/evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", null, 42]) {
    assert.equal(safeRedirect(bad), "/account", String(bad));
  }
});

test("rate limits allow up to the limit, then refuse, per key", async () => {
  const key = "test:" + randomUUID(), other = "test:" + randomUUID();
  for (let i = 1; i <= 3; i++) assert.equal(await withinLimit(key, 3, 600), true, "attempt " + i);
  assert.equal(await withinLimit(key, 3, 600), false, "attempt 4 is refused");
  assert.equal(await withinLimit(other, 3, 600), true, "other keys are unaffected");
});
