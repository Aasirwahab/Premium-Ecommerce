"use client";
import { useEffect, useState, type RefObject } from "react";
import { loopProgress } from "./infinite-rail";

// Shows how far a horizontally scrolling rail has moved (phones only, via CSS).
// With `loop`, position is measured within one copy of an endless rail.
export default function ScrollDots({ target, count, variant = "dots", loop = false }: { target: RefObject<HTMLElement | null>; count: number; variant?: "dots" | "line"; loop?: boolean }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const update = () => {
      if (loop) { setProgress(loopProgress(el, count)); return; }
      const max = el.scrollWidth - el.clientWidth;
      setProgress(max > 0 ? el.scrollLeft / max : 0);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { el.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [target, count, loop]);
  if (variant === "line") return <div className="scroll-line" aria-hidden="true"><i style={{ "--progress": progress } as React.CSSProperties} /></div>;
  const active = loop ? Math.floor(progress * count) % count : Math.round(progress * (count - 1));
  return <div className="scroll-dots" aria-hidden="true">{Array.from({ length: count }, (_, i) => <i key={i} className={i === active ? "is-active" : ""} />)}</div>;
}
