"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import StoreHeader from "./store-header";
import HomeRail from "./home-rail";
import BagsRail from "./bags-rail";
import ShoeOrbit from "./shoe-orbit";
import LuminaSlider from "./lumina-slider";
import BrandStory from "./brand-story";
import SiteFooter from "./site-footer";
import StoryRow from "./story-row";
import { catalog, cdn, looks, money, type ProductId } from "./runway-data";

type Line = { id: ProductId; size: string; quantity: number; discount: boolean };
const lookCount = looks.length;
const wrapLook = (value: number) => ((value % lookCount) + lookCount) % lookCount;
const lookImage = (image: string | number) => cdn + image + ".webp?v=1792848434&width=900";
// Carousel curves by distance from centre (0, 1, 2, 3 looks away), measured from the reference recording.
const LOOK_X = [0, .29, .45, .58], LOOK_SCALE = [1, .86, .76, .7], LOOK_SOFT = [0, .22, .8, 1], LOOK_OPACITY = [1, 1, .9, 0];
const curve = (table: number[], distance: number) => {
  const i = Math.min(Math.floor(distance), table.length - 2), t = Math.min(distance - i, 1);
  return table[i] + (table[i + 1] - table[i]) * t;
};
const SPREAD = 2.78; // converts stage-relative offsets into % of a model's own width (desktop)
// Phones (from the mobile recording): the current look sits left of centre, upcoming looks trail off to the right,
// and the previous look slides out to the left. Offsets are fractions of the stage width.
const NARROW_MODEL_WIDTH = .64, NARROW_SHIFT = -.2, NARROW_X = [0, .33, .58, .8], NARROW_SCALE = [1, .8, .68, .6], NARROW_SOFT = [0, .25, .6, 1];
const stepPixels = (modelWidth: number, narrow: boolean) => modelWidth * (narrow ? NARROW_X[1] / NARROW_MODEL_WIDTH : LOOK_X[1] * SPREAD);
function placeNarrow(rel: number, ghost: boolean, detail: number) {
  const distance = Math.min(Math.abs(rel), 3), ahead = rel >= 0;
  const shift = NARROW_SHIFT * (1 - detail);
  const stageX = shift + (ahead ? curve(NARROW_X, distance) : -distance * .45);
  const scale = ahead ? curve(NARROW_SCALE, distance) : 1 - distance * .1;
  const soft = ahead ? curve(NARROW_SOFT, distance) : Math.min(1, distance * 1.2);
  const opacity = ghost ? 0 : (ahead ? curve(LOOK_OPACITY, distance) : Math.max(0, 1 - distance * 1.6)) * (1 - detail * Math.min(1, distance * 2));
  return { transform: "translate3d(" + stageX / NARROW_MODEL_WIDTH * 100 + "%," + -(1 - scale) * 30 + "%,0) scale(" + scale + ")", opacity, zIndex: ghost ? 1 : 20 - Math.round(distance * 4), soft, sharp: 1 - soft * soft };
}
function placeModel(index: number, position: number, ghost: boolean, detail: number, narrow: boolean) {
  const rel = wrapLook(index - position * (ghost ? .85 : 1) + (ghost ? .5 : 0) + lookCount / 2) - lookCount / 2;
  if (narrow) return placeNarrow(rel, ghost, detail);
  const distance = Math.min(Math.abs(rel), 3);
  const scale = curve(LOOK_SCALE, distance) * (ghost ? .8 : 1);
  const x = Math.sign(rel) * curve(LOOK_X, distance) * SPREAD * (ghost ? 1.04 : 1) * 100;
  const lift = (1 - scale) * (ghost ? 45 : 35);
  const opacity = ghost
    ? .22 * Math.min(1, 3 - distance) * Math.min(1, Math.max(0, distance - .4)) * (1 - detail)
    : curve(LOOK_OPACITY, distance) * (1 - detail * Math.min(1, distance * 2));
  const soft = ghost ? 1 : curve(LOOK_SOFT, distance);
  return { transform: "translate3d(" + x + "%," + -lift + "%,0) scale(" + scale + ")", opacity, zIndex: ghost ? 1 : 20 - Math.round(distance * 4), soft, sharp: 1 - soft * soft };
}
function ProductImage({id}: {id: ProductId}) {
  const product = catalog[id];
  return product.sprite
    ? <div className="product-photo-frame"><div role="img" aria-label={product.name} className="product-photo" style={{backgroundImage: 'url("' + product.image + '")',backgroundSize:product.image.includes("bag-views")?"400% 200%":undefined,backgroundPosition: (product.sprite.column*(product.image.includes("bag-views")?100/3:50))+"% "+(product.sprite.row*(product.image.includes("bag-views")?100:20))+"%"}} /></div>
    : <img src={product.image.startsWith("/")?product.image:cdn + product.image + "&width=200"} alt={product.name} />;
}
export default function Home() {
  const pathname = usePathname();
  const [look, setLook] = useState(0);
  const [detail, setDetail] = useState(false);
  const [expanded, setExpanded] = useState<ProductId | null>(null);
  const [sizes, setSizes] = useState<Partial<Record<ProductId, string>>>({});
  const [playing, setPlaying] = useState(false);
  const [bag, setBag] = useState<Line[]>([]);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [quickProduct, setQuickProduct] = useState<ProductId|null>(null);
  const dragged = useRef(false);
  const modelsBox = useRef<HTMLDivElement>(null);
  // One continuous carousel position drives every model; React only tracks the nearest look.
  const motion = useRef({ pos: 0, target: 0, dragTo: 0, detail: 0, detailTarget: 0, pending: false, dragging: false, startX: 0, startPos: 0, lastX: 0, lastT: 0, velocity: 0, unit: 1, frame: 0, time: 0 });
  function paint() {
    const box = modelsBox.current;
    if (!box) return;
    const m = motion.current, narrow = window.matchMedia("(max-width: 700px)").matches;
    // Only touch a style when its value really changes, so unchanged layers are left alone.
    const put = (el: HTMLElement | null, prop: "transform" | "opacity" | "zIndex" | "visibility", value: string) => { if (el && el.style[prop] !== value) el.style[prop] = value; };
    const fixed = (n: number) => String(Math.round(n * 1000) / 1000);
    box.querySelectorAll<HTMLElement>("[data-slot]").forEach(el => {
      const p = placeModel(Number(el.dataset.slot), m.pos, el.dataset.ghost === "1", m.detail, narrow);
      put(el, "transform", p.transform);
      put(el, "opacity", fixed(p.opacity));
      put(el, "zIndex", String(p.zIndex));
      put(el, "visibility", p.opacity < .01 ? "hidden" : "visible");
      put(el.querySelector<HTMLElement>(".soft"), "opacity", fixed(p.soft));
      put(el.querySelector<HTMLElement>(".sharp"), "opacity", fixed(p.sharp));
    });
  }
  function animate(time: number) {
    const m = motion.current;
    const dt = m.time ? Math.min(.05, (time - m.time) / 1000) : 1 / 60;
    m.time = time;
    const ease = 1 - Math.exp(-dt * 6.5);
    // While dragging, trail the pointer by a few milliseconds to soak up mouse jitter.
    if (m.dragging) m.pos += (m.dragTo - m.pos) * (1 - Math.exp(-dt * 30));
    else { m.pos += (m.target - m.pos) * ease; if (Math.abs(m.target - m.pos) < .0005) m.pos = m.target; }
    m.detail += (m.detailTarget - m.detail) * ease;
    if (Math.abs(m.detailTarget - m.detail) < .002) m.detail = m.detailTarget;
    paint();
    if (m.dragging || m.pos !== m.target || m.detail !== m.detailTarget) m.frame = requestAnimationFrame(animate);
    else { m.frame = 0; m.time = 0; }
  }
  function startMotion() {
    const m = motion.current;
    if (!m.dragging && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { m.pos = m.target; m.detail = m.detailTarget; paint(); return; }
    if (!m.frame) m.frame = requestAnimationFrame(animate);
  }
  function releaseDrag(e: React.PointerEvent<HTMLDivElement>) {
    const m = motion.current;
    if (!m.pending) return;
    m.pending = false;
    cursor.current?.classList.remove("is-pressed");
    if (!m.dragging) return;
    m.dragging = false;
    e.currentTarget.classList.remove("dragging");
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (e.timeStamp - m.lastT > 90) m.velocity = 0; // held still before letting go: no fling
    m.target = Math.round(m.dragTo + Math.max(-.9, Math.min(.9, m.velocity * .15))); // a flick carries at most one extra look
    m.velocity = 0;
    const next = wrapLook(m.target);
    if (next !== look) { setLook(next); setExpanded(null); setNotice(""); }
    startMotion();
  }
  // Arrows, keys, autoplay, pagination and clicks all set `look`; glide there the short way round.
  useEffect(() => {
    const m = motion.current;
    if (m.dragging) return;
    const shown = wrapLook(Math.round(m.target));
    if (shown === look) return;
    let step = look - shown;
    if (step > lookCount / 2) step -= lookCount;
    if (step < -lookCount / 2) step += lookCount;
    m.target = Math.round(m.target) + step;
    startMotion();
  }, [look]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { motion.current.detailTarget = detail ? 1 : 0; startMotion(); }, [detail]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const box = modelsBox.current, m = motion.current;
    if (!box) return;
    const observer = new ResizeObserver(() => paint());
    observer.observe(box);
    return () => { observer.disconnect(); cancelAnimationFrame(m.frame); m.frame = 0; m.time = 0; };
  }, []);
  const cursor = useRef<HTMLDivElement>(null);
  const [cursorMode, setCursorMode] = useState<"Drag" | "View" | null>(null);
  const silhouettes = useRef(new Map<string, ImageData>());
  useEffect(() => {
    let active = true;
    looks.forEach(item => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => {
        if (!active) return;
        try {
          const canvas = document.createElement("canvas");
          canvas.width = 180; canvas.height = 320;
          const context = canvas.getContext("2d", { willReadFrequently: true });
          if (!context) return;
          context.drawImage(image, 0, 0, 180, 320);
          silhouettes.current.set(String(item.image), context.getImageData(0, 0, 180, 320));
        } catch { /* Use fitted body bounds when the CDN disallows canvas access. */ }
      };
      image.src = cdn + item.image + ".webp?v=1792848434&width=900";
    });
    return () => { active = false; };
  }, []);
  function bodyAt(model: HTMLElement, x: number, y: number) {
    const image = model.querySelector("img");
    if (!image?.naturalWidth) return false;
    const rect = image.getBoundingClientRect();
    const scale = Math.min(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
    const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
    const nx = (x - rect.left - (rect.width - width) / 2) / width;
    const ny = (y - rect.top - (rect.height - height) / 2) / height;
    if (nx < 0 || nx >= 1 || ny < 0 || ny >= 1) return false;
    const mask = silhouettes.current.get(model.dataset.image || "");
    if (mask) return mask.data[(Math.floor(ny * 320) * 180 + Math.floor(nx * 180)) * 4 + 3] > 35;
    const halfWidth = ny < .15 ? .16 : ny < .52 ? .29 : .24;
    return Math.abs(nx - .5) < halfWidth && ny > .015 && ny < .99;
  }
  const rail = useRef<HTMLElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const current = looks[look];
  const total = current.products.reduce((sum, id) => sum + catalog[id].price, 0);
  const selection = (id: ProductId) => sizes[id] || catalog[id].sizes[0];

  function selectLook(index: number, inspect = false) {
    setLook((index + looks.length) % looks.length);
    setExpanded(null);
    setDetail(inspect);
    setNotice("");
  }
  function showProduct(id: ProductId) {
    setExpanded(id);
    if (window.matchMedia("(max-width: 700px)").matches) {
      rail.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
  useEffect(() => {
    if (!playing || detail || open || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => { setLook(v => (v + 1) % looks.length); setExpanded(null); }, 5000);
    return () => clearInterval(timer);
  }, [playing, detail, open, look]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).matches("input,select,textarea") || open) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        setLook(v => (v + (e.key === "ArrowRight" ? 1 : 5)) % looks.length);
        setExpanded(null);
      }
      if (e.key === "Escape") { setDetail(false); setExpanded(null); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key === "Tab") {
        const items = Array.from(document.querySelectorAll<HTMLButtonElement>(".drawer button"));
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = overflow; previous?.focus(); window.removeEventListener("keydown", key); };
  }, [open]);
  function add(ids: ProductId[], discount = false, overrides: Partial<Record<ProductId,string>> = {}) {
    setBag(previous => {
      const next = previous.map(line => ({ ...line }));
      ids.forEach(id => {
        const size = overrides[id] || selection(id);
        const existing = next.find(line => line.id === id && line.size === size && line.discount === discount);
        if (existing) existing.quantity++;
        else next.push({ id, size, quantity: 1, discount });
      });
      return next;
    });
    setExpanded(null);
    setNotice(discount ? "Full look added to bag" : catalog[ids[0]].name + " added to bag");
  }
  function quantity(index: number, delta: number) {
    setBag(previous => previous.map((line, i) => i === index ? { ...line, quantity: line.quantity + delta } : line).filter(line => line.quantity > 0));
  }
  const count = bag.reduce((sum, line) => sum + line.quantity, 0);
  const linePrice = (line: Line) => catalog[line.id].price * line.quantity * (line.discount ? 0.9 : 1);

  return <>
    <StoreHeader count={count} onBag={()=>setOpen(true)} onProduct={id=>{const index=looks.findIndex(item=>item.products.includes(id));if(index>=0){selectLook(index,true);showProduct(id);document.querySelector("#runway")?.scrollIntoView({behavior:"smooth"})}else setQuickProduct(id)}}/>
    <main>
      {pathname==="/"&&<StoryRow onOpen={index=>{selectLook(index,true);document.querySelector("#runway")?.scrollIntoView({behavior:"smooth"})}}/>}
      {pathname==="/"&&<HomeRail onAdd={(id,size)=>add([id],false,{[id]:size})}/>}
      <section id="runway" className={"runway " + (detail ? "detail" : "")} aria-label="Shop the look">
        <div className="stage"
          onPointerDown={e => {
            dragged.current = false; // a new press always starts clean, even on the controls
            if((e.pointerType === "mouse" && (e.button !== 0 || detail)) || (e.target as HTMLElement).closest(".controls,.close,.pins")) return;
            const m = motion.current, model = modelsBox.current?.querySelector<HTMLElement>("button[data-slot]");
            m.pending = true; m.startX = m.lastX = e.clientX; m.lastT = e.timeStamp; m.startPos = m.pos; m.velocity = 0;
            m.unit = Math.max(1, stepPixels(model?.offsetWidth || 300, window.matchMedia("(max-width: 700px)").matches));
            if (e.pointerType === "mouse") cursor.current?.classList.add("is-pressed");
          }}
          onPointerMove={e => {
            if(e.pointerType==="mouse" && !detail) {
              const bounds=e.currentTarget.getBoundingClientRect();
              if(cursor.current)cursor.current.style.transform="translate3d("+(e.clientX-bounds.left)+"px,"+(e.clientY-bounds.top)+"px,0) translate(-50%,-50%)";
              const target=e.target as HTMLElement;
              const model=target.closest<HTMLElement>(".model.current");
              setCursorMode(target.closest(".controls,.heading,.close") ? null : motion.current.pending ? "Drag" : model && bodyAt(model,e.clientX,e.clientY) ? "View" : "Drag");
            }
            const m = motion.current;
            if (!m.pending) return;
            const dx = e.clientX - m.startX;
            if (!m.dragging && Math.abs(dx) > 6) {
              m.dragging = true; dragged.current = true; m.target = m.dragTo = m.pos;
              // Keep receiving movement/release on either side, outside the stage too.
              try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
              e.currentTarget.classList.add("dragging");
              startMotion();
            }
            if (!m.dragging) return;
            const dt = Math.max(1, e.timeStamp - m.lastT) / 1000;
            m.velocity = m.velocity * .6 + (-(e.clientX - m.lastX) / m.unit / dt) * .4;
            m.lastX = e.clientX; m.lastT = e.timeStamp;
            // No React state changes mid-drag: the product list updates once, on release.
            m.dragTo = m.startPos - dx / m.unit;
          }}
          onPointerUp={releaseDrag}
          onPointerCancel={e => { releaseDrag(e); setCursorMode(null); }}
          // Touch pointers start captured by the touched model; when the stage takes capture, that model's
          // "lost capture" bubbles up here. Only the stage's own loss ends the drag.
          onLostPointerCapture={e => { if (e.target === e.currentTarget) releaseDrag(e); }}
          onPointerLeave={() => {if(!motion.current.pending)setCursorMode(null);}}
          onDragStart={e=>e.preventDefault()}
          onClickCapture={e=>{if(dragged.current){e.preventDefault();e.stopPropagation();dragged.current=false;}}}>
          <div className="heading">{detail ? <><small>LOOK {String(look + 1).padStart(2, "0")}</small><h1>{current.title}</h1></> : <><h1>Try the Look.</h1><p>Six looks, styled head to toe. Tap a pin to see the piece.</p></>}</div>
          {detail && <button className="close" aria-label="Close look" onClick={() => { setDetail(false); setExpanded(null); }}>×</button>}
          <div className="models" ref={modelsBox}>{looks.map((item, i) => {
            // Initial placement only (constant across renders); the motion loop owns these styles afterwards.
            const p = placeModel(i, 0, true, 0, false);
            return <span className="model ghost" key={"ghost-" + i} data-slot={i} data-ghost="1" aria-hidden="true"
              style={{ transform: p.transform, opacity: p.opacity, zIndex: p.zIndex }}>
              <img className="soft" src={lookImage(item.image)} alt="" draggable={false} decoding="async" /></span>;
          })}{looks.map((item, i) => {
            const p = placeModel(i, 0, false, 0, false);
            return <button className={"model " + (i === look ? "current" : "")} key={i} data-slot={i} data-image={item.image}
              style={{ transform: p.transform, opacity: p.opacity, zIndex: p.zIndex }}
              onClick={e => {if(e.detail === 0 || bodyAt(e.currentTarget,e.clientX,e.clientY))selectLook(i, true);}} aria-label={"View look " + (i + 1) + ": " + item.title}
              tabIndex={detail && i !== look ? -1 : 0}>
              <img className="sharp" src={lookImage(item.image)} alt={item.title} draggable={false} style={{ opacity: p.sharp }} />
              <img className="soft" src={lookImage(item.image)} alt="" aria-hidden="true" draggable={false} decoding="async" style={{ opacity: p.soft }} />
              {!detail && <span className="view-cue">{i===look?"View":"Explore"}</span>}
            </button>;
          })}</div>
          {detail ? <><div className="pins" key={look}>{current.products.map((id, i) => <button key={id}
            style={{ top: ["33%", "60%", "87%"][i] }} aria-label={"Shop " + catalog[id].name}
            className={expanded === id ? "selected" : ""} onClick={() => showProduct(id)}>
            {i + 1}<span>{catalog[id].name}</span>
          </button>)}</div><p className="hint">Tap a dot to shop the piece</p></> :
            <><div className="look-track" aria-hidden="true"><i style={{ "--look": look } as React.CSSProperties} /></div><div className="controls"><button aria-label="Previous look" onClick={() => selectLook(look - 1)}>←</button>
              <div className={"segments " + (playing && !open ? "is-playing" : "")} role="group" aria-label="Choose a look">{looks.map((item, i) => <button key={i} className={look === i ? "selected" : i < look ? "is-past" : ""}
                aria-current={look === i ? "true" : undefined} onClick={() => selectLook(i)}
                aria-label={"Look " + (i + 1) + ": " + item.title}><i key={look + "-" + playing + "-" + open} aria-hidden="true"/><small>{String(i + 1).padStart(2, "0")}<span className="look-caption" aria-hidden={look!==i}>{item.title}</span></small></button>)}</div>
              <button aria-label={playing ? "Pause autoplay" : "Start autoplay"} aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? "Ⅱ" : "▷"}</button>
              <button aria-label="Next look" onClick={() => selectLook(look + 1)}>→</button></div></>}
          {!detail && <><div ref={cursor} className={"runway-cursor " + (cursorMode ? "is-visible" : "")} aria-hidden="true">{cursorMode || "Drag"}</div><p className="drag-instruction">Drag to explore · Click a look to view</p></>}
        </div>
        <aside className="rail" ref={rail} aria-label="In this look">
          <div className="rail-title"><h2><span className="desktop-only">In this look</span><span className="mobile-only">{current.title}</span></h2><small>{current.products.length} PIECES</small></div>
          <div className="products" key={look}>{current.products.map((id, i) => {
            const product = catalog[id];
            const added = bag.some(line => line.id === id && line.size === selection(id));
            return <article key={id} className={expanded === id ? "expanded" : ""}>
              <div className="product"><div className="product-image"><ProductImage id={id}/><span>{i + 1}</span></div>
                <div><small>NIKE</small><h3>{product.name}</h3><p>{money(product.price)}</p></div>
                <button aria-label={"Choose size for " + product.name} aria-expanded={expanded === id}
                  onClick={() => setExpanded(expanded === id ? null : id)}>{expanded === id ? "×" : added ? "✓" : "+"}</button>
              </div>
              {expanded === id && <div className="picker">
                <p>{product.kind}</p><div className="sizes" role="group" aria-label={product.kind + " for " + product.name}>
                  {product.sizes.map(size => <button key={size} aria-pressed={selection(id) === size}
                    className={selection(id) === size ? "selected" : ""} onClick={() => setSizes(v => ({ ...v, [id]: size }))}>{size}</button>)}
                </div><button className="black" onClick={() => add([id])}>Add to bag</button>
              </div>}
            </article>;
          })}</div>
          <div className="bundle"><div><p>Complete the look</p><small>Bundle all {current.products.length} and save 10%</small></div>
            <div><s>{money(total)}</s> {money(total * .9)}</div>
            <button className="black" onClick={() => add(current.products, true)}><span className="desktop-only">Add full look to bag ⟶</span><span className="mobile-only">Add full look — {money(total * .9)}</span></button></div>
        </aside>
      </section>
      {pathname==="/"&&<><HomeRail straight onAdd={(id,size)=>add([id],false,{[id]:size})}/><BagsRail onProduct={setQuickProduct}/></>}
      {pathname==="/"&&<ShoeOrbit onDetails={(id,size)=>{setSizes(v=>({...v,[id]:size}));setQuickProduct(id)}}/>}
      {pathname==="/"&&<><BrandStory/><LuminaSlider/></>}
      {/* The Shoes grid only appears on the Runway page; the home page ends with the Lumina slider. */}
      {pathname!=="/"&&<section className="shoes" id="shoes"><h2>Shoes</h2><div>{(["luka", "jordan", "orbit"] as ProductId[]).map(id => <button key={id}
        onClick={() => { const index = id === "luka" ? 5 : id === "jordan" ? 0 : 1; selectLook(index, true); showProduct(looks[index].products[2]); rail.current?.scrollIntoView({ behavior: "smooth" }); }}>
        <img src={cdn + catalog[id].image + "&width=640"} alt={catalog[id].name} /><h3>{catalog[id].name}</h3><p>{money(catalog[id].price)}</p>
      </button>)}</div></section>}
    </main>
    <SiteFooter/>
    {quickProduct&&<div className="overlay" onClick={()=>setQuickProduct(null)}><section className="drawer" role="dialog" aria-modal="true" aria-label={catalog[quickProduct].name} onClick={e=>e.stopPropagation()}><div className="drawer-head"><h2>{catalog[quickProduct].name}</h2><button autoFocus aria-label="Close product" onClick={()=>setQuickProduct(null)}>×</button></div><div className="quick-product-photo"><ProductImage id={quickProduct}/></div><p>{money(catalog[quickProduct].price)}</p><div className="sizes">{catalog[quickProduct].sizes.map(size=><button key={size} className={selection(quickProduct)===size?"selected":""} onClick={()=>setSizes(v=>({...v,[quickProduct]:size}))}>{size}</button>)}</div><button className="black" onClick={()=>{add([quickProduct]);setQuickProduct(null)}}>Add to bag</button></section></div>}
    <div className={"notice " + (notice ? "visible" : "")} role="status">{notice}{notice && <button onClick={() => setOpen(true)}>View bag ({count})</button>}</div>
    {open && <div className="overlay" onClick={() => setOpen(false)}><section className="drawer" role="dialog" aria-modal="true" aria-label="Shopping bag" onClick={e => e.stopPropagation()}>
      <div className="drawer-head"><h2>Your bag</h2><button ref={closeButton} aria-label="Close bag" onClick={() => setOpen(false)}>×</button></div>
      {!bag.length && <p>Your bag is empty. Explore a look to get started.</p>}
      {bag.map((line, i) => <article className="bag-line" key={line.id + line.size + line.discount}>
        <div className="bag-product-image"><ProductImage id={line.id}/></div><div><h3>{catalog[line.id].name}</h3><p>Size {line.size}</p>
          {line.discount && <small>Bundle discount 10%</small>}
          <div className="quantity"><button aria-label={"Decrease " + catalog[line.id].name} onClick={() => quantity(i, -1)}>−</button><span>{line.quantity}</span><button aria-label={"Increase " + catalog[line.id].name} onClick={() => quantity(i, 1)}>+</button></div>
          <button onClick={() => setBag(v => v.filter((_, j) => i !== j))}>Remove</button></div><span>{money(linePrice(line))}</span>
      </article>)}
      <div className="subtotal">Subtotal <b>{money(bag.reduce((sum, line) => sum + linePrice(line), 0))}</b></div>
      <button className="black" onClick={() => setOpen(false)}>Continue exploring</button>
    </section></div>}
  </>;
}
