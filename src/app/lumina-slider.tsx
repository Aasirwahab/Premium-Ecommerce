"use client";
import Image from "next/image";
import { useRef, useState } from "react";

// Images are stand-ins cropped from reference screenshots; swap the files in /public/brand for originals.
const slides = [
  { image: "/brand/lumina-visor.webp", title: "Lumina Slider", text: "A soft, radiant light that illuminates the soul.", position: "62% 30%", href: "#runway" },
  { image: "/brand/obsessed-goggles.webp", title: "After Dark", text: "Cold light, warm lenses. Built for the long night.", position: "50% 20%", href: "#shoe-orbit" },
];

export default function LuminaSlider() {
  const [active, setActive] = useState(0);
  const swipeStart = useRef<number | null>(null);
  const go = (index: number) => setActive((index + slides.length) % slides.length);

  return <section className="lumina" aria-roledescription="carousel" aria-label="Featured collections"
    onPointerDown={e => { if (!(e.target as HTMLElement).closest("a,button")) swipeStart.current = e.clientX; }}
    onPointerUp={e => {
      if (swipeStart.current === null) return;
      const dx = e.clientX - swipeStart.current;
      swipeStart.current = null;
      if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1));
    }}
    onPointerCancel={() => { swipeStart.current = null; }}>
    {slides.map((slide, i) => <div key={slide.image} className={"lumina-slide" + (i === active ? " is-active" : "")}
      role="group" aria-roledescription="slide" aria-label={(i + 1) + " of " + slides.length} aria-hidden={i !== active}>
      <Image src={slide.image} alt="" fill sizes="100vw" priority={i === 0} draggable={false} style={{ objectPosition: slide.position }} />
      <div className="lumina-copy">
        <h2>{slide.title}</h2>
        <p>{slide.text}</p>
        <a href={slide.href} tabIndex={i === active ? 0 : -1}>Shop now</a>
      </div>
    </div>)}
    <div className="lumina-dots">{slides.map((slide, i) => <button key={slide.image} aria-label={"Show slide " + (i + 1)}
      aria-current={i === active ? "true" : undefined} onClick={() => go(i)}>
      {/* The bar fills over the slide's duration; when it finishes, the next slide shows. */}
      {i === active && <i key={active} onAnimationEnd={() => go(active + 1)} />}
    </button>)}</div>
    <p className="lumina-count" aria-live="polite"><b>{String(active + 1).padStart(2, "0")}</b> / {String(slides.length).padStart(2, "0")}</p>
  </section>;
}
