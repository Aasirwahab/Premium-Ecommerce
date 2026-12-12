"use client";
import Link from "next/link";
import { useState } from "react";
import ProductImage from "./product-image";
import { bag, bagSubtotal, discountFor, useBag, useDiscountCode, type Line } from "./bag-store";
import { catalog, money } from "./runway-data";

// Demo checkout: nothing is sent anywhere and no payment is taken.
export default function CheckoutView() {
  const lines = useBag(), applied = useDiscountCode();
  const [shipping, setShipping] = useState<"standard" | "express">("standard");
  const [placed, setPlaced] = useState<{ number: string; email: string; lines: Line[]; total: number } | null>(null);
  const subtotal = bagSubtotal(lines), discount = discountFor(lines, applied), shippingCost = shipping === "express" ? 15 : 0, total = subtotal - discount + shippingCost;

  if (placed) return <main className="checkout-page checkout-done">
    <p className="eyebrow">Order {placed.number}</p>
    <h1>Thank you for your order.</h1>
    <p>This is a demo store, so no payment was taken and nothing will ship. A real store would email a confirmation to <b>{placed.email}</b>.</p>
    <ul className="checkout-lines">{placed.lines.map(line => <li key={line.id + line.size + line.discount}><span>{catalog[line.id].name} · {line.size} × {line.quantity}</span></li>)}</ul>
    <p className="checkout-total">Total paid <b>{money(placed.total)}</b> <small>(demo)</small></p>
    <Link className="black" href="/collections/all">Continue shopping</Link>
  </main>;

  if (!lines.length) return <main className="checkout-page checkout-done">
    <h1>Your bag is empty</h1>
    <p>Add a piece or two, then come back to check out.</p>
    <Link className="black" href="/collections/all">Shop all products</Link>
  </main>;

  return <main className="checkout-page">
    <form className="checkout-form" onSubmit={e => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      setPlaced({ number: "#RW" + Math.floor(100000 + Math.random() * 900000), email: String(data.get("email")), lines, total });
      bag.clear();
      window.scrollTo({ top: 0 });
    }}>
      <p className="checkout-demo">Demo checkout — no payment is taken and nothing is sent.</p>
      <h1>Checkout</h1>
      <fieldset><legend>Contact</legend>
        <input name="email" type="email" required placeholder="Email" autoComplete="email" aria-label="Email" />
      </fieldset>
      <fieldset><legend>Delivery</legend>
        <select name="country" aria-label="Country" defaultValue="United Kingdom">{["United Kingdom", "United States", "Canada", "Australia", "Germany", "France", "Sri Lanka", "United Arab Emirates"].map(c => <option key={c}>{c}</option>)}</select>
        <div className="checkout-pair"><input name="first" required placeholder="First name" autoComplete="given-name" aria-label="First name" /><input name="last" required placeholder="Last name" autoComplete="family-name" aria-label="Last name" /></div>
        <input name="address" required placeholder="Address" autoComplete="address-line1" aria-label="Address" />
        <div className="checkout-pair"><input name="city" required placeholder="City" autoComplete="address-level2" aria-label="City" /><input name="postcode" required placeholder="Postal code" autoComplete="postal-code" aria-label="Postal code" /></div>
      </fieldset>
      <fieldset className="checkout-shipping"><legend>Shipping method</legend>
        <label><input type="radio" name="shipping" checked={shipping === "standard"} onChange={() => setShipping("standard")} /> <span>Standard · 3–5 working days</span><b>Free</b></label>
        <label><input type="radio" name="shipping" checked={shipping === "express"} onChange={() => setShipping("express")} /> <span>Express · 1–2 working days</span><b>{money(15)}</b></label>
      </fieldset>
      <button className="black" type="submit">Place order · {money(total)}</button>
      <Link className="checkout-back" href="/cart">← Return to cart</Link>
    </form>
    <aside className="checkout-summary" aria-label="Order summary">
      {lines.map(line => <div className="checkout-item" key={line.id + line.size + line.discount}>
        <div className="checkout-thumb"><ProductImage id={line.id} /><span>{line.quantity}</span></div>
        <div><p>{catalog[line.id].name}</p><small>{line.size}{line.discount ? " · Bundle −10%" : ""}</small></div>
        <b>{money(catalog[line.id].price * line.quantity * (line.discount ? .9 : 1))}</b>
      </div>)}
      <p><span>Subtotal</span><span>{money(subtotal)}</span></p>
      {discount > 0 && <p className="checkout-discount"><span>Discount ({applied})</span><span>−{money(discount)}</span></p>}
      <p><span>Shipping</span><span>{shippingCost ? money(shippingCost) : "Free"}</span></p>
      <p className="checkout-grand"><span>Total</span><b>{money(total)}</b></p>
    </aside>
  </main>;
}
