"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { bag } from "./bag-store";
import { money } from "./runway-data";
import { imageUrl } from "./store-data";
import { useStoreProducts } from "./catalog-context";
import { useSwing } from "./use-swing";

// "New in · On the wire": garments hang from long wires at staggered heights.
const wires = [
  { handle: "sweatshirt-plus", drop: 10 },
  { handle: "blazzer", drop: 170 },
  { handle: "sweatshirt", drop: 210 },
  { handle: "hoodie", drop: 20 },
];

function morph(update: () => void) {
  const doc = document as Document & { startViewTransition?: (callback: () => void) => unknown };
  if (doc.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) doc.startViewTransition(() => flushSync(update));
  else update();
}

export default function OnTheWire() {
  const { byHandle } = useStoreProducts();
  const hung = wires.flatMap(item => { const product = byHandle(item.handle); return product?.views ? [{ ...item, product }] : []; });
  const [selected, setSelected] = useState<number | null>(null);
  const [face, setFace] = useState<"front" | "back">("front");
  const [size, setSize] = useState("S");
  const pick = selected === null ? null : hung[selected];
  const row = useRef<HTMLUListElement>(null);
  // Each garment swings on its wire when you swipe the row or brush past it.
  useSwing(row, { item: "li > button", strength: 1.2 });
  useEffect(() => {
    if (selected === null) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") morph(() => setSelected(null)); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [selected]);

  return <main className={"wire-page " + (pick ? "has-focus" : "")}>
    <div className="wire-head"><p className="eyebrow">New in</p><h1>On the wire</h1></div>
    <ul className="wire-row" ref={row} aria-hidden={pick ? true : undefined}>
      {hung.map((item, i) => <li key={item.handle} style={{ "--drop": item.drop + "px", "--sway-delay": -i * 1.3 + "s" } as React.CSSProperties}>
        <span className="wire-line" aria-hidden="true" />
        <button type="button" tabIndex={pick ? -1 : 0} aria-label={item.product.title + ", " + money(item.product.price)} onClick={() => { new Image().src = imageUrl(item.product.views!.back, 600); setFace("front"); setSize("S"); morph(() => setSelected(i)); }}>
          <img src={imageUrl(item.product.views!.front, 600)} alt="" style={{ viewTransitionName: selected === i ? undefined : "wire-" + i }} />
          <span className="wire-label"><span>{item.product.title}</span><span>{money(item.product.price)}</span></span>
        </button>
      </li>)}
    </ul>
    {pick && selected !== null && <section className="wire-focus" aria-label={pick.product.title}>
      <button type="button" className="wire-close" aria-label="Close" onClick={() => morph(() => setSelected(null))}>×</button>
      <span className="wire-line" aria-hidden="true" />
      <img src={imageUrl(pick.product.views![face], 600)} alt={pick.product.title + " " + face} style={{ viewTransitionName: "wire-" + selected }} />
      <div className="wire-toggle" role="group" aria-label="View">{(["front", "back"] as const).map(v => <button key={v} type="button" aria-pressed={face === v} onClick={() => setFace(v)}>{v}</button>)}</div>
      <h2>{pick.product.title}</h2>
      <p>{money(pick.product.price)}</p>
      <div className="wire-sizes" role="group" aria-label="Size">{pick.product.sizes.map(s => <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)}>{s}</button>)}</div>
      <div className="wire-actions">
        <button type="button" className="black" onClick={() => bag.add([{ id: pick.product.catalogId, size }])}>Add to cart</button>
        <Link href={"/products/" + pick.product.handle}>View details</Link>
      </div>
    </section>}
  </main>;
}
