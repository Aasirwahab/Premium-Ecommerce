"use client";
import { useEffect, type RefObject } from "react";

// Physics-based swing ("secondary motion") for things hanging from a rail or wire.
// Each piece is a damped pendulum hanging from its hook. Accelerating the rail (swiping, flicking, stopping),
// scrolling the page, or brushing past a piece pushes it; it then swings and settles on its own.
// Angles are written straight to the CSS `rotate` property (pivot = transform-origin), outside React.
type Piece = { angle: number; speed: number; tag: number; tagSpeed: number; stiffness: number; damping: number; side: number; shown: string; tagShown: string };
type Slot = { el: HTMLElement; tagEl: HTMLElement | null; left: number; right: number; piece: Piece };
type Options = { item: string; tag?: string; strength?: number };

const MAX = 14, TAG_MAX = 22, REST = .05;

export function useSwing(scroller: RefObject<HTMLElement | null>, { item, tag, strength = 1 }: Options) {
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    // With "reduce motion" on, keep the swing but make it smaller and calmer.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gain = strength * (reduced ? .7 : 1);
    const pieces = new WeakMap<HTMLElement, Piece>();
    let frame = 0, lastTime = 0, quietSince = 0;
    let lastX = box.scrollLeft, lastVX = 0, lastY = window.scrollY, lastVY = 0;

    const state = (el: HTMLElement, index: number) => {
      let piece = pieces.get(el);
      if (!piece) {
        // Slightly different weight and length per piece, so they never move in lockstep.
        const variety = ((index * 7) % 5) / 4;
        piece = { angle: 0, speed: 0, tag: 0, tagSpeed: 0, stiffness: 26 + variety * 14, damping: (reduced ? 5.5 : 2) + variety * .8, side: index % 2 ? 1 : -1, shown: "", tagShown: "" };
        pieces.set(el, piece);
      }
      return piece;
    };
    // Pieces and their positions are cached and refreshed every few frames; only on-screen pieces are simulated.
    let slots: Slot[] = [], sinceRefresh = 0;
    const refresh = () => {
      slots = Array.from(box.querySelectorAll<HTMLElement>(item)).map((el, i) => ({ el, tagEl: tag ? el.querySelector<HTMLElement>(tag) : null, left: el.offsetLeft, right: el.offsetLeft + el.offsetWidth, piece: state(el, i) }));
      sinceRefresh = 0;
    };
    const paint = (el: HTMLElement | null, value: string, piece: Piece, key: "shown" | "tagShown") => { if (el && piece[key] !== value) { piece[key] = value; el.style.rotate = value; } };
    const visible = () => { const r = box.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; };

    function step(time: number) {
      const dt = lastTime ? Math.min(.05, (time - lastTime) / 1000) : 1 / 60;
      lastTime = time;
      // How hard the rail (horizontal scroll) and the page (vertical scroll) are speeding up or slowing down.
      const x = box!.scrollLeft, y = window.scrollY;
      // The endless rails jump back by a whole copy now and then; that's not real movement.
      const jumped = Math.abs(x - lastX) > box!.clientWidth * .6;
      const vx = jumped ? lastVX : (x - lastX) / dt, vy = (y - lastY) / dt;
      const ax = (vx - lastVX) / dt, ay = (vy - lastVY) / dt;
      lastX = x; lastVX = vx; lastY = y; lastVY = vy;
      const moving = Math.abs(vx) > 1 || Math.abs(vy) > 1;
      let energy = 0;
      if (++sinceRefresh > 15) refresh();
      const margin = box!.clientWidth * .25, from = x - margin, to = x + box!.clientWidth + margin;
      for (const { el, tagEl, left, right, piece: p } of slots) {
        if (right < from || left > to) {
          // Off screen: settle instantly instead of simulating.
          if (p.shown || p.tagShown) { p.angle = p.speed = p.tag = p.tagSpeed = 0; paint(el, "", p, "shown"); paint(tagEl, "", p, "tagShown"); }
          continue;
        }
        // Content moves opposite to scrollLeft; the hanging weight lags behind its hook.
        const push = (-ax * .045 + ay * .006 * p.side) * gain;
        const accel = -p.stiffness * p.angle - p.damping * p.speed + Math.max(-900, Math.min(900, push));
        p.speed += accel * dt;
        p.angle = Math.max(-MAX, Math.min(MAX, p.angle + p.speed * dt));
        // The price tag swings a little behind its garment.
        if (tag) {
          const tagAccel = -70 * p.tag - 3.2 * p.tagSpeed - accel * .7;
          p.tagSpeed += tagAccel * dt;
          p.tag = Math.max(-TAG_MAX, Math.min(TAG_MAX, p.tag + p.tagSpeed * dt));
        }
        energy += Math.abs(p.angle) + Math.abs(p.speed) * .05 + Math.abs(p.tag) * .5;
        paint(el, Math.abs(p.angle) < REST && Math.abs(p.speed) < REST ? "" : p.angle.toFixed(1) + "deg", p, "shown");
        paint(tagEl, Math.abs(p.tag) < REST ? "" : p.tag.toFixed(1) + "deg", p, "tagShown");
      }
      if (moving) quietSince = time;
      // Keep animating while anything still moves; otherwise sleep until the next push.
      if (energy > .05 || time - quietSince < 250) frame = requestAnimationFrame(step);
      else { frame = 0; lastTime = 0; }
    }
    const wake = () => {
      if (frame) return;
      lastX = box.scrollLeft; lastY = window.scrollY; lastVX = lastVY = 0;
      quietSince = performance.now();
      refresh();
      frame = requestAnimationFrame(step);
    };
    const onPageScroll = () => { if (visible()) wake(); };
    // Brushing past with the mouse, or touching a piece, gives it a little nudge.
    let hovered: Element | null = null;
    const nudge = (el: HTMLElement, direction: number, amount: number) => {
      const p = state(el, Array.from(box.querySelectorAll<HTMLElement>(item)).indexOf(el));
      p.speed += direction * amount * gain;
      wake();
    };
    const onOver = (e: PointerEvent) => {
      const el = (e.target as Element).closest<HTMLElement>(item);
      if (!el || el === hovered || e.pointerType !== "mouse") return;
      hovered = el;
      nudge(el, e.movementX < 0 ? 1 : -1, 22 + Math.min(40, Math.abs(e.movementX) * 3));
    };
    const onOut = (e: PointerEvent) => { if (!(e.relatedTarget instanceof Element) || !e.relatedTarget.closest(item)) hovered = null; };
    const onDown = (e: PointerEvent) => {
      const el = (e.target as Element).closest<HTMLElement>(item);
      if (el && e.pointerType !== "mouse") nudge(el, Math.random() < .5 ? -1 : 1, 26);
    };

    box.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("scroll", onPageScroll, { passive: true });
    box.addEventListener("pointerover", onOver);
    box.addEventListener("pointerout", onOut);
    box.addEventListener("pointerdown", onDown);
    return () => {
      cancelAnimationFrame(frame);
      box.removeEventListener("scroll", wake);
      window.removeEventListener("scroll", onPageScroll);
      box.removeEventListener("pointerover", onOver);
      box.removeEventListener("pointerout", onOut);
      box.removeEventListener("pointerdown", onDown);
    };
  }, [scroller, item, tag, strength]);
}
