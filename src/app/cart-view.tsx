"use client";
import Link from "next/link";
import { useState } from "react";
import ProductCard from "./product-card";
import ProductImage from "./product-image";
import { bag, bagCount, bagSubtotal, discountFor, lineTotal, useBag, useDiscountCode } from "./bag-store";
import { catalog, money } from "./runway-data";
import { productByCatalogId, productByHandle } from "./store-data";

const suggestions = ["air-jordan-12-retro", "blazzer", "hoodie", "hoodie-black"].map(handle => productByHandle(handle)!);
const usd = (value: number) => money(value) + " USD";

// Laid out like the reference cart: items on the left, a grey summary column on the right.
export default function CartView() {
  const lines = useBag(), applied = useDiscountCode();
  const [code, setCode] = useState(""), [error, setError] = useState("");
  const subtotal = bagSubtotal(lines), discount = discountFor(lines, applied);
  const related = <section className="related" aria-labelledby="cart-related">
    <div className="related-head"><h2 id="cart-related">You may also like</h2><Link href="/collections/all">View all</Link></div>
    <div className="product-grid cols-4">{suggestions.map(p => <ProductCard key={p.handle} product={p} />)}</div>
  </section>;

  if (!lines.length) return <main className="cart-page">
    <div className="cart-empty">
      <h1>Your cart is empty</h1>
      <p>Your bag is saved on this device while you browse.</p>
      <Link className="black" href="/collections/all">Continue shopping</Link>
    </div>
    {related}
  </main>;

  return <main className="cart-page cart-full">
    <div className="cart-layout">
      <section className="cart-items" aria-labelledby="cart-title">
        <h1 id="cart-title">Cart <span className="cart-badge" aria-label={bagCount(lines) + " items"}>{bagCount(lines)}</span></h1>
        <ul>{lines.map((line, i) => {
          const product = catalog[line.id], page = productByCatalogId(line.id);
          return <li className="cart-line" key={line.id + line.size + line.discount}>
            <div className="cart-thumb">{page ? <Link href={"/products/" + page.handle} tabIndex={-1} aria-hidden="true"><ProductImage id={line.id} /></Link> : <ProductImage id={line.id} />}</div>
            <div className="cart-line-info">
              <h2>{page ? <Link href={"/products/" + page.handle}>{product.name}</Link> : product.name}</h2>
              <p>{line.size}</p>
              <p>{money(product.price)}</p>
              {line.discount && <p className="cart-discount">Bundle discount 10%</p>}
            </div>
            <div className="cart-line-qty">
              <div className="qty" role="group" aria-label={"Quantity for " + product.name}>
                <button type="button" aria-label={"Decrease " + product.name} onClick={() => bag.setQuantity(i, line.quantity - 1)}>−</button>
                <output>{line.quantity}</output>
                <button type="button" aria-label={"Increase " + product.name} onClick={() => bag.setQuantity(i, line.quantity + 1)}>+</button>
              </div>
              <button type="button" className="cart-bin" aria-label={"Remove " + product.name + " - " + line.size} onClick={() => bag.remove(i)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" /></svg>
              </button>
            </div>
            <b className="cart-line-total">{money(lineTotal(line))}</b>
          </li>;
        })}</ul>
      </section>
      <aside className="cart-side" aria-label="Order summary">
        <details className="cart-code" open={Boolean(applied) || undefined}>
          <summary>Discount</summary>
          {applied
            ? <p className="cart-code-applied"><span>{applied} · −{money(discount)}</span><button type="button" onClick={() => bag.removeCode()}>Remove</button></p>
            : <form onSubmit={e => { e.preventDefault(); if (bag.applyCode(code)) { setCode(""); setError(""); } else setError("Enter a valid discount code"); }}>
              <input value={code} onChange={e => { setCode(e.target.value); setError(""); }} placeholder="Discount code" aria-label="Discount code" aria-invalid={Boolean(error)} aria-describedby={error ? "code-error" : undefined} />
              <button type="submit">Apply</button>
              {error && <small id="code-error" role="alert">{error}</small>}
            </form>}
        </details>
        <p className="cart-estimate"><span>Estimated total</span><b>{usd(subtotal - discount)}</b></p>
        <small>Taxes and shipping calculated at checkout.</small>
        <Link className="black" href="/checkout">Check out</Link>
      </aside>
    </div>
    {related}
  </main>;
}
