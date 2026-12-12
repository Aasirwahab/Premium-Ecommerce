"use client";
import { useSyncExternalStore } from "react";
import { catalog, type ProductId } from "./runway-data";

// One bag for the whole site, kept in localStorage (front-end demo: there is no server cart).
export type Line = { id: ProductId; size: string; quantity: number; discount: boolean };
type Ui = { open: boolean; notice: string };

const KEY = "runway-bag", CODE_KEY = "runway-discount";
// Demo discount codes (no server): code -> share of the subtotal taken off.
export const discountCodes: Record<string, number> = { RUNWAY10: .1 };
const listeners = new Set<() => void>();
const noLines: Line[] = [], closedUi: Ui = { open: false, notice: "" };
let lines: Line[] | null = null;
let ui: Ui = closedUi;
let code: string | null | undefined;
let noticeTimer = 0;

const emit = () => listeners.forEach(listener => listener());
function readLines() {
  if (lines === null) {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      lines = Array.isArray(saved) ? saved.filter((line: Line) => catalog[line.id] && line.quantity > 0) : [];
    } catch { lines = []; }
  }
  return lines as Line[];
}
function write(next: Line[]) {
  lines = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep in memory */ }
  emit();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const storage = (e: StorageEvent) => { if (e.key === KEY) { lines = null; listener(); } if (e.key === CODE_KEY) { code = undefined; listener(); } };
  window.addEventListener("storage", storage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", storage); };
}
function readCode() {
  if (code === undefined) { try { const saved = localStorage.getItem(CODE_KEY); code = saved && discountCodes[saved] ? saved : null; } catch { code = null; } }
  return code;
}
function writeCode(next: string | null) {
  code = next;
  try { if (next) localStorage.setItem(CODE_KEY, next); else localStorage.removeItem(CODE_KEY); } catch { /* keep in memory */ }
  emit();
}
function setUi(next: Partial<Ui>) { ui = { ...ui, ...next }; emit(); }

export const useBag = () => useSyncExternalStore(subscribe, readLines, () => noLines);
export const useDiscountCode = () => useSyncExternalStore(subscribe, readCode, () => null);
export const discountFor = (all: Line[], applied: string | null) => applied ? Math.round(bagSubtotal(all) * (discountCodes[applied] ?? 0) * 100) / 100 : 0;
export const useBagUi = () => useSyncExternalStore(subscribe, () => ui, () => closedUi);
export const lineTotal = (line: Line) => catalog[line.id].price * line.quantity * (line.discount ? .9 : 1);
export const bagCount = (all: Line[]) => all.reduce((sum, line) => sum + line.quantity, 0);
export const bagSubtotal = (all: Line[]) => all.reduce((sum, line) => sum + lineTotal(line), 0);

export const bag = {
  add(items: { id: ProductId; size: string }[], options: { discount?: boolean; quantity?: number; message?: string; quiet?: boolean } = {}) {
    const { discount = false, quantity = 1 } = options;
    const next = readLines().map(line => ({ ...line }));
    items.forEach(({ id, size }) => {
      const existing = next.find(line => line.id === id && line.size === size && line.discount === discount);
      if (existing) existing.quantity += quantity;
      else next.push({ id, size, quantity, discount });
    });
    write(next);
    if (options.quiet) return; // the caller shows its own confirmation
    clearTimeout(noticeTimer);
    setUi({ notice: options.message || (discount ? "Full look added to bag" : catalog[items[0].id].name + " added to bag") });
    noticeTimer = window.setTimeout(() => setUi({ notice: "" }), 4500);
  },
  setQuantity(index: number, quantity: number) {
    write(readLines().map((line, i) => i === index ? { ...line, quantity } : line).filter(line => line.quantity > 0));
  },
  remove(index: number) { write(readLines().filter((_, i) => i !== index)); },
  clear() { write([]); writeCode(null); },
  // Returns false for an unknown code.
  applyCode(input: string) { const value = input.trim().toUpperCase(); if (!discountCodes[value]) return false; writeCode(value); return true; },
  removeCode() { writeCode(null); },
  open() { clearTimeout(noticeTimer); setUi({ open: true, notice: "" }); },
  close() { setUi({ open: false }); },
};
