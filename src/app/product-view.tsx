"use client";
/* eslint-disable @next/next/no-img-element */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ProductCard from "./product-card";
import { SizeTable } from "./size-guide";
import { bag } from "./bag-store";
import { money } from "./runway-data";
import { imageUrl, policies, products, productByHandle } from "./store-data";

export default function ProductView({ handle }: { handle: string }) {
  const product = productByHandle(handle)!;
  const router = useRouter();
  const [size, setSize] = useState(product.sizes[0]);
  const [quantity, setQuantity] = useState(1);
  const [slide, setSlide] = useState(0);
  const [stuck, setStuck] = useState(false);
  const guide = useRef<HTMLDialogElement>(null), buy = useRef<HTMLDivElement>(null), gallery = useRef<HTMLDivElement>(null);
  const related = products.filter(p => p.handle !== handle).sort((a, b) => Number(b.type === product.type) - Number(a.type === product.type)).slice(0, 4);

  // Sticky add-to-cart bar once the main buy buttons scroll out of view.
  useEffect(() => {
    const target = buy.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0));
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  const add = (then?: () => void) => { bag.add([{ id: product.catalogId, size }], { quantity }); then?.(); };

  return <main className="product-page">
    <div className="product-layout">
      <div className="product-gallery" ref={gallery} onScroll={e => { const el = e.currentTarget; setSlide(Math.round(el.scrollLeft / el.clientWidth)); }}>
        {product.images.map((file, i) => <figure key={file + i} className={product.type === "Shoes" ? "is-shoe" : ""}>
          <img src={imageUrl(file, 1100)} alt={product.title + (product.views ? [" front", " side", " back"][i] : " view " + (i + 1))} fetchPriority={i === 0 ? "high" : undefined} />
        </figure>)}
      </div>
      <div className="product-gallery-dots" aria-hidden="true">{product.images.map((_, i) => <i key={i} className={i === slide ? "is-active" : ""} />)}</div>
      <section className="product-info" aria-label="Product information">
        <h1>{product.title}</h1>
        <p className="product-price">{money(product.price)}</p>
        <fieldset className="product-sizes">
          <legend>{product.sizeLabel}</legend>
          <div>{product.sizes.map(s => <button key={s} type="button" aria-pressed={size === s} className={size === s ? "selected" : ""} onClick={() => setSize(s)}>{s}</button>)}</div>
        </fieldset>
        <button type="button" className="find-size" onClick={() => guide.current?.showModal()}>
          <svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" aria-hidden="true"><rect x=".5" y=".5" width="17" height="11" rx="1" /><path d="M4 1v4M7 1v3M10 1v4M13 1v3" /></svg>
          Find your size
        </button>
        <div className="product-buy" ref={buy}>
          <div className="qty" role="group" aria-label="Quantity">
            <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity(q => Math.max(1, q - 1))}>−</button>
            <output aria-live="polite">{quantity}</output>
            <button type="button" aria-label="Increase quantity" onClick={() => setQuantity(q => Math.min(10, q + 1))}>+</button>
          </div>
          <button type="button" className="black add-to-cart" onClick={() => add()}>Add to cart</button>
        </div>
        <button type="button" className="buy-now" onClick={() => add(() => router.push("/checkout"))}>Buy it now</button>
        <div className="product-accordions">
          <details open><summary>Description</summary><div><p>{product.description[0]}</p><ul>{product.description.slice(1).map(point => <li key={point}>{point}</li>)}</ul></div></details>
          <details><summary>Return policy</summary><div><p>{policies.returns}</p></div></details>
          <details><summary>Shipping</summary><div><p>{policies.shipping}</p></div></details>
          <details><summary>Manufacturing</summary><div><p>{policies.manufacturing}</p></div></details>
        </div>
      </section>
    </div>
    <section className="related" aria-labelledby="related-title">
      <h2 id="related-title">You may also like</h2>
      <div className="product-grid cols-4">{related.map(p => <ProductCard key={p.handle} product={p} />)}</div>
    </section>
    <div className={"sticky-buy " + (stuck ? "is-visible" : "")} aria-hidden={!stuck}>
      <img src={imageUrl(product.images[0], 120)} alt="" />
      <div><strong>{product.title}</strong><span>{size} · {money(product.price)}</span></div>
      <button type="button" className="black" tabIndex={stuck ? 0 : -1} onClick={() => add()}>Add to cart</button>
    </div>
    <dialog ref={guide} className="size-guide-dialog" aria-label="Size guide" onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="size-guide-head"><h2>Find your size</h2><button type="button" aria-label="Close size guide" onClick={() => guide.current?.close()}>×</button></div>
      <SizeTable type={product.type} />
      <p>Between sizes? {product.type === "Shoes" ? "Go half a size up for thick socks." : "Our pieces are cut oversized — size down for a closer fit."}</p>
    </dialog>
  </main>;
}
