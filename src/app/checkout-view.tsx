"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import ProductImage from "./product-image";
import { bag, useBag, useBagLoaded } from "./bag-store";
import { money } from "./runway-data";
import { submitOrder, type CheckoutResult } from "./checkout/actions";
import { countries, paymentLabels, shippingOptions, type PaymentMethod, type ShippingMethod } from "@/lib/store-settings";

// Checkout for a signed-in customer: places a real order (cash on delivery, or bank transfer when the store has set its bank details).
export default function CheckoutView({ bankTransfer, customer }: { bankTransfer: boolean; customer: { name: string; email: string } }) {
  const [firstName, ...rest] = customer.name.trim().split(/\s+/), lastName = rest.join(" ");
  const { lines, subtotal, discount, code: applied } = useBag(), loaded = useBagLoaded();
  const [shipping, setShipping] = useState<ShippingMethod>("standard");
  const [payment, setPayment] = useState<PaymentMethod>("cod");
  const [result, action, pending] = useActionState(async (previous: CheckoutResult, data: FormData) => {
    const next = await submitOrder(previous, data);
    if (next.order) { bag.reload(); window.scrollTo({ top: 0 }); } // the server has emptied the bag
    return next;
  }, {});
  const shippingCost = shippingOptions[shipping].cents / 100, total = subtotal - discount + shippingCost;

  const placed = result.order;
  if (placed) return <main className="checkout-page checkout-done">
    <p className="eyebrow">Order {placed.number}</p>
    <h1>Thank you for your order.</h1>
    {placed.payment === "cod"
      ? <p>Please have <b>{money(placed.total)}</b> ready in cash when your order arrives.</p>
      : <div className="checkout-bank">
        <p>Please transfer <b>{money(placed.total)}</b> to the account below, using <b>{placed.number}</b> as the reference. We&rsquo;ll send your order as soon as the payment arrives.</p>
        <pre>{placed.bankDetails}</pre>
      </div>}
    <ul className="checkout-lines">{placed.lines.map(line => <li key={line.key}><span>{line.name} · {line.size} × {line.quantity}</span></li>)}</ul>
    <p className="checkout-total">Total <b>{money(placed.total)}</b> <small>({paymentLabels[placed.payment].toLowerCase()})</small></p>
    <p>{placed.emailed ? <>We&rsquo;ve emailed a confirmation to <b>{placed.email}</b>. </> : null}Keep your order number <b>{placed.number}</b> for any questions. You&rsquo;ll also find it in <Link href="/account">your account</Link>.</p>
    <Link className="black" href="/collections/all">Continue shopping</Link>
  </main>;

  if (!loaded) return <main className="checkout-page" aria-busy="true" />;

  if (!lines.length) return <main className="checkout-page checkout-done">
    <h1>Your bag is empty</h1>
    <p>Add a piece or two, then come back to check out.</p>
    <Link className="black" href="/collections/all">Shop all products</Link>
  </main>;

  return <main className="checkout-page">
    <form className="checkout-form" action={action}>
      <h1>Checkout</h1>
      <fieldset><legend>Contact</legend>
        <input type="email" value={customer.email} readOnly aria-label="Email" title="Your account email. Order emails go here." />
      </fieldset>
      <fieldset><legend>Delivery</legend>
        <select name="country" aria-label="Country" defaultValue="United Kingdom">{countries.map(c => <option key={c}>{c}</option>)}</select>
        <div className="checkout-pair"><input name="first" required defaultValue={firstName} placeholder="First name" autoComplete="given-name" aria-label="First name" /><input name="last" required defaultValue={lastName} placeholder="Last name" autoComplete="family-name" aria-label="Last name" /></div>
        <input name="address" required placeholder="Address" autoComplete="address-line1" aria-label="Address" />
        <div className="checkout-pair"><input name="city" required placeholder="City" autoComplete="address-level2" aria-label="City" /><input name="postcode" required placeholder="Postal code" autoComplete="postal-code" aria-label="Postal code" /></div>
      </fieldset>
      <fieldset className="checkout-shipping"><legend>Shipping method</legend>
        {(Object.keys(shippingOptions) as ShippingMethod[]).map(key => <label key={key}>
          <input type="radio" name="shipping" value={key} checked={shipping === key} onChange={() => setShipping(key)} /> <span>{shippingOptions[key].label}</span>
          <b>{shippingOptions[key].cents ? money(shippingOptions[key].cents / 100) : "Free"}</b>
        </label>)}
      </fieldset>
      <fieldset className="checkout-shipping"><legend>Payment</legend>
        <label><input type="radio" name="payment" value="cod" checked={payment === "cod"} onChange={() => setPayment("cod")} /> <span>Cash on delivery · pay when your order arrives</span></label>
        {bankTransfer && <label><input type="radio" name="payment" value="bank" checked={payment === "bank"} onChange={() => setPayment("bank")} /> <span>Bank transfer · we&rsquo;ll show our bank details next</span></label>}
      </fieldset>
      {result.error && <p className="account-error" role="alert">{result.error}</p>}
      <button className="black" type="submit" disabled={pending}>{pending ? "Placing your order…" : "Place order · " + money(total)}</button>
      <Link className="checkout-back" href="/cart">← Return to cart</Link>
    </form>
    <aside className="checkout-summary" aria-label="Order summary">
      {lines.map(line => <div className="checkout-item" key={line.key}>
        <div className="checkout-thumb"><ProductImage id={line.id} /><span>{line.quantity}</span></div>
        <div><p>{line.name}</p><small>{line.size}{line.discount ? " · Bundle −10%" : ""}</small></div>
        <b>{money(line.total)}</b>
      </div>)}
      <p><span>Subtotal</span><span>{money(subtotal)}</span></p>
      {discount > 0 && <p className="checkout-discount"><span>Discount ({applied})</span><span>−{money(discount)}</span></p>}
      <p><span>Shipping</span><span>{shippingCost ? money(shippingCost) : "Free"}</span></p>
      <p className="checkout-grand"><span>Total</span><b>{money(total)}</b></p>
    </aside>
  </main>;
}
