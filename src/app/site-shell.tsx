"use client";
import Link from "next/link";
import { useEffect, useRef } from "react";
import StoreHeader from "./store-header";
import SiteFooter from "./site-footer";
import ProductImage from "./product-image";
import { bag, bagCount, bagSubtotal, lineTotal, useBag, useBagUi } from "./bag-store";
import { productByCatalogId } from "./store-data";
import { catalog, money } from "./runway-data";

// Header, bag drawer, "added" notice and footer, shared by every page.
export default function SiteShell({ children }: { children: React.ReactNode }) {
  const lines = useBag(), ui = useBagUi(), count = bagCount(lines);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!ui.open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") bag.close();
      if (e.key === "Tab") {
        const items = Array.from(document.querySelectorAll<HTMLElement>(".bag-drawer a, .bag-drawer button"));
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = overflow; previous?.focus(); window.removeEventListener("keydown", key); };
  }, [ui.open]);

  return <>
    <StoreHeader count={count} onBag={bag.open} />
    {children}
    <SiteFooter />
    <div className={"notice " + (ui.notice ? "visible" : "")} role="status">{ui.notice}{ui.notice && <button onClick={bag.open}>View bag ({count})</button>}</div>
    {ui.open && <div className="overlay" onClick={bag.close}><section className="drawer bag-drawer" role="dialog" aria-modal="true" aria-label="Shopping bag" onClick={e => e.stopPropagation()}>
      <div className="drawer-head"><h2>Your bag</h2><button ref={closeButton} aria-label="Close bag" onClick={bag.close}>×</button></div>
      {!lines.length && <p>Your bag is empty. Explore a look to get started.</p>}
      {lines.map((line, i) => {
        const page = productByCatalogId(line.id);
        return <article className="bag-line" key={line.id + line.size + line.discount}>
          <div className="bag-product-image"><ProductImage id={line.id} /></div><div>
            <h3>{page ? <Link href={"/products/" + page.handle} onClick={bag.close}>{catalog[line.id].name}</Link> : catalog[line.id].name}</h3><p>Size {line.size}</p>
            {line.discount && <small>Bundle discount 10%</small>}
            <div className="quantity"><button aria-label={"Decrease " + catalog[line.id].name} onClick={() => bag.setQuantity(i, line.quantity - 1)}>−</button><span>{line.quantity}</span><button aria-label={"Increase " + catalog[line.id].name} onClick={() => bag.setQuantity(i, line.quantity + 1)}>+</button></div>
            <button onClick={() => bag.remove(i)}>Remove</button></div><span>{money(lineTotal(line))}</span>
        </article>;
      })}
      <div className="subtotal">Subtotal <b>{money(bagSubtotal(lines))}</b></div>
      {lines.length > 0 && <div className="bag-drawer-actions"><Link className="black" href="/checkout" onClick={bag.close}>Check out</Link><Link className="bag-view-cart" href="/cart" onClick={bag.close}>View cart</Link></div>}
      <button className={lines.length ? "continue-collection" : "black"} onClick={bag.close}>Continue exploring</button>
    </section></div>}
  </>;
}
