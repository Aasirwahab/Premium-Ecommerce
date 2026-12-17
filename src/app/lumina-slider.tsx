"use client";
import Image from "next/image";
import { useRef, useState } from "react";

// Photos from Unsplash (free for commercial use under the Unsplash License), cropped to 2400×1500 WebP:
// https://unsplash.com/photos/man-wearing-sunglasses-with-orange-lenses-EkZiJ9oiaj4
// https://unsplash.com/photos/person-wearing-blue-coat-and-blue-snow-goggles-G7HmT-my2OM
// `ratio` is the file's width / height; `position` keeps the glasses in view when the photo is cropped.
const slides = [
  { image: "/brand/lumina-orange-lenses.webp", ratio: 2400 / 1500, title: "Lumina", text: "A soft, radiant light that illuminates the soul.", position: "50% 50%", href: "#runway" },
  { image: "/brand/after-dark-goggles.webp", ratio: 2400 / 1500, title: "After Dark", text: "Cold light, warm lenses. Built for the long night.", position: "50% 42%", href: "#shoe-orbit" },
];
// The photo fills the slider's height: up to 44.6vw (min 480px) on wider screens, a 4:3 box on phones.
// Tell the browser how wide that makes the image, so it downloads a sharp enough copy.
const sizes = (ratio: number) => `(max-width: 700px) ${Math.ceil(75 * ratio)}vw, max(100vw, ${Math.ceil(480 * ratio)}px, ${Math.ceil(44.6 * ratio)}vw)`;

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
      <div className="lumina-media"><Image src={slide.image} alt="" fill sizes={sizes(slide.ratio)} quality={90} priority={i === 0} draggable={false} style={{ objectPosition: slide.position }} /></div>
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
