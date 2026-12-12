"use client";
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";

// Phones get endless rails (as in the reference): items render three times, the view stays in the middle copy,
// and when a scroll settles near either end it jumps back by one copy's width, which looks identical.
const PHONE = "(max-width: 700px)";
export function usePhone() {
  return useSyncExternalStore(
    change => { const query = window.matchMedia(PHONE); query.addEventListener("change", change); return () => query.removeEventListener("change", change); },
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
}

const items = (box: HTMLElement) => box.querySelectorAll<HTMLElement>("[data-loop-item]");
// Width of one copy of the items, measured between the first item of the first and second copies.
export function copyWidth(box: HTMLElement, count: number) {
  const all = items(box);
  return all.length > count ? all[count].offsetLeft - all[0].offsetLeft : 0;
}
// 0–1 position of the screen centre within one copy: drives the dots and the line.
export function loopProgress(box: HTMLElement, count: number) {
  const width = copyWidth(box, count), first = items(box)[0];
  if (!width || !first) return 0;
  const offset = (box.scrollLeft + box.clientWidth / 2 - first.offsetLeft) % width;
  return ((offset + width) % width) / width;
}

export function useInfiniteRail(box: RefObject<HTMLElement | null>, count: number, enabled: boolean, onDrift?: () => void) {
  const holding = useRef(false), holdTimer = useRef(0), drift = useRef(onDrift);
  useEffect(() => { drift.current = onDrift; });
  useEffect(() => {
    const el = box.current;
    if (!enabled || !el) return;
    let anchor = 0, settleTimer = 0;
    const start = requestAnimationFrame(() => { el.scrollLeft = copyWidth(el, count); anchor = el.scrollLeft; });
    const settle = () => {
      if (holding.current) return;
      const width = copyWidth(el, count);
      if (!width) return;
      if (el.scrollLeft < width * .5) { el.scrollLeft += width; anchor += width; }
      else if (el.scrollLeft > width * 1.5) { el.scrollLeft -= width; anchor -= width; }
    };
    const onScroll = () => {
      clearTimeout(settleTimer);
      settleTimer = window.setTimeout(settle, 140);
      // Our own centring animation is not the shopper scrolling away.
      if (holding.current) { anchor = el.scrollLeft; return; }
      if (Math.abs(el.scrollLeft - anchor) > 40) { anchor = el.scrollLeft; drift.current?.(); }
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("scrollend", settle);
    return () => { cancelAnimationFrame(start); clearTimeout(settleTimer); el.removeEventListener("scroll", onScroll); el.removeEventListener("scrollend", settle); };
  }, [box, count, enabled]);
  useEffect(() => () => clearTimeout(holdTimer.current), []);
  return {
    // Glide item `index` (rendered index) to the centre, keeping it centred while its slot widens.
    centre(index: number) {
      const el = box.current;
      if (!el) return;
      holding.current = true;
      clearTimeout(holdTimer.current);
      holdTimer.current = window.setTimeout(() => { holding.current = false; }, 700);
      const from = el.scrollLeft;
      let begin = 0;
      const step = (time: number) => {
        begin ||= time;
        const target = items(el)[index];
        if (!target) return;
        const goal = target.offsetLeft + target.offsetWidth / 2 - el.clientWidth / 2, k = Math.min(1, (time - begin) / 600);
        el.scrollLeft = from + (goal - from) * (1 - Math.pow(1 - k, 3));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
  };
}
