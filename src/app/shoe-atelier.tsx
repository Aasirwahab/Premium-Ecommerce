"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { bag } from "./bag-store";
import { money } from "./runway-data";
import { imageUrl } from "./store-data";
import { useStoreProducts } from "./catalog-context";

// Seventeen pairs on individual shelves, as on the reference "A place for every pair." wall.
const pictures = ["/products/orbit-reference-1.png", "/products/orbit-reference-2.png", "/products/orbit-reference-3.png", "/products/orbit-reference-4.png", "/products/orbit-reference-5.png", "/products/orbit-reference-6.png", "/products/orbit-reference-7.png", "1.png", "2.png", "4.png", "7.png", "8.png", "9.png"];
const names = ["Air Jordan 12 Retro", "Tatum 5 Orbit", "Luka 5"];
const shelves = Array.from({ length: 17 }, (_, i) => ({ key: i, image: pictures[(i * 5) % pictures.length], title: names[i % names.length] }));
const grids = [4, 6, 8] as const;

function morph(update: () => void) {
  const doc = document as Document & { startViewTransition?: (callback: () => void) => unknown };
  if (doc.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) doc.startViewTransition(() => flushSync(update));
  else update();
}

export default function ShoeAtelier() {
  const { byTitle } = useStoreProducts();
  const pairs = shelves.flatMap(({ title, ...pair }) => { const product = byTitle(title); return product ? [{ ...pair, product }] : []; });
  const [columns, setColumns] = useState<(typeof grids)[number]>(6);
  const [order, setOrder] = useState(() => pairs.map(p => p.key));
  const [selected, setSelected] = useState<number | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [sound, setSound] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const pick = selected === null ? null : pairs.find(p => p.key === selected) ?? null;

  // A soft wooden "tick" when sound is on.
  function tick() {
    if (!sound) return;
    const context = audio.current ??= new AudioContext();
    const osc = context.createOscillator(), gain = context.createGain();
    osc.type = "triangle"; osc.frequency.value = 520 + Math.random() * 120;
    gain.gain.setValueAtTime(.06, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + .12);
    osc.connect(gain).connect(context.destination);
    osc.start(); osc.stop(context.currentTime + .13);
  }
  function shuffle() {
    const next = [...order];
    for (let i = next.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [next[i], next[j]] = [next[j], next[i]]; }
    morph(() => setOrder(next));
    tick();
  }

  if (pick) return <main className="atelier-page atelier-detail-page">
    <button type="button" className="atelier-back" onClick={() => morph(() => setSelected(null))}>← Back to the wall</button>
    <div className="atelier-detail">
      <div className="atelier-detail-shoe"><img src={imageUrl(pick.image, 1000)} alt={pick.product.title} style={{ viewTransitionName: "pair-" + pick.key }} /></div>
      <div className="atelier-detail-info">
        <h1>{pick.product.title}</h1>
        <p className="atelier-price">{money(pick.product.price)}</p>
        <p className="atelier-size-label">Shoe size</p>
        <div className="atelier-sizes">{pick.product.sizes.map(s => <button key={s} type="button" aria-pressed={size === s} className={size === s ? "selected" : ""} onClick={() => setSize(s)}>{s}</button>)}</div>
        <button type="button" className="atelier-add" disabled={!size} onClick={() => size && bag.add([{ id: pick.product.catalogId, size }])}>{size ? "Add to bag · " + money(pick.product.price) : "Select a size"}</button>
        <Link className="atelier-full" href={"/products/" + pick.product.handle}>View full details</Link>
        <p className="atelier-note">Free returns within 30 days</p>
      </div>
    </div>
  </main>;

  return <main className="atelier-page">
    <div className="atelier-head">
      <div><p className="eyebrow">Summer 26</p><h1>A place for every pair. <sup>{pairs.length}</sup></h1></div>
      <div className="atelier-controls">
        <div className="atelier-grids" role="group" aria-label="Pairs per row">{grids.map(g => <button key={g} type="button" aria-label={"Grid " + g} aria-pressed={columns === g} onClick={() => morph(() => setColumns(g))}>
          <svg width={g === 4 ? 16 : g === 6 ? 18 : 20} height="14" viewBox={"0 0 " + (g === 4 ? 16 : g === 6 ? 18 : 20) + " 14"} aria-hidden="true">{Array.from({ length: g === 4 ? 4 : g === 6 ? 6 : 8 }, (_, i) => <rect key={i} x={i * (g === 4 ? 4 : g === 6 ? 3 : 2.5)} y="0" width="1.4" height="14" />)}</svg>
        </button>)}</div>
        <button type="button" className="atelier-shuffle" onClick={shuffle}>
          <svg width="16" height="14" viewBox="0 0 16 14" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M1 3h3l7 8h4M1 11h3l2.2-2.5M9.8 4.5 11 3h4M13 1l2 2-2 2M13 9l2 2-2 2" /></svg>Shuffle
        </button>
        <button type="button" className="atelier-sound" aria-label={sound ? "Sound on" : "Sound off"} aria-pressed={sound} onClick={() => setSound(s => !s)}>
          <svg width="18" height="14" viewBox="0 0 18 14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M1 5h3l4-3v10L4 9H1z" />{sound ? <path d="M11 4.5a3.5 3.5 0 0 1 0 5M13 2.5a6.5 6.5 0 0 1 0 9" /> : <path d="m11 5 4 4m0-4-4 4" />}</svg>
        </button>
      </div>
    </div>
    <ul className="atelier-wall" style={{ "--cols": columns, "--cols-phone": columns / 2 } as React.CSSProperties}>
      {order.map(key => { const pair = pairs.find(p => p.key === key); if (!pair) return null; return <li key={key}>
        <button type="button" aria-label={pair.product.title + ", " + money(pair.product.price)} onPointerEnter={tick} onClick={() => { setSize(null); morph(() => setSelected(key)); window.scrollTo({ top: 0 }); }}>
          <img src={imageUrl(pair.image, 500)} alt="" loading="lazy" style={{ viewTransitionName: "pair-" + key }} />
          <span className="atelier-shelf" aria-hidden="true" />
          <span className="atelier-label"><span>{pair.product.title}</span><span>{money(pair.product.price)}</span></span>
        </button>
      </li>; })}
    </ul>
  </main>;
}
