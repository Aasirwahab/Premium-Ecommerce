"use client";
import { useSyncExternalStore } from "react";
import { addToBag, applyCode, clearBag, getBag, removeCode, removeLine, setLineQuantity } from "./bag-actions";
import { emptyBag, type Bag, type BagLine } from "@/lib/bag-types";

// One bag for the whole site. It lives in the database; this keeps the latest copy the server sent back.
export type Line = BagLine;
type Ui = { open: boolean; notice: string };

const SYNC_KEY = "runway-bag-sync"; // tells other tabs to reload the bag
const listeners = new Set<() => void>();
const closedUi: Ui = { open: false, notice: "" };
let state: Bag = emptyBag, loaded = false, started = false;
let ui: Ui = closedUi;
let noticeTimer = 0;
let queue: Promise<unknown> = Promise.resolve(); // changes run one at a time, in order

const emit = () => listeners.forEach(listener => listener());
function setUi(next: Partial<Ui>) { ui = { ...ui, ...next }; emit(); }
function notify(message: string) {
  clearTimeout(noticeTimer);
  setUi({ notice: message });
  noticeTimer = window.setTimeout(() => setUi({ notice: "" }), 4500);
}
function store({ notice, ...next }: Bag, fromOtherTab = false) {
  state = next; loaded = true;
  if (!fromOtherTab) { try { localStorage.setItem(SYNC_KEY, String(Date.now())); } catch { /* private mode */ } }
  emit();
  return notice;
}
function load(fromOtherTab = false) { return getBag().then(next => store(next, fromOtherTab)).catch(() => { loaded = true; emit(); }); }

// Runs a server change after any earlier ones, then shows its notice (or `message` when all went well).
function run(change: () => Promise<Bag>, message?: (next: Bag) => string) {
  const task = queue.then(change).then(next => {
    const notice = store(next);
    if (notice) notify(notice); else if (message) notify(message(next));
    return next;
  }, () => { notify("We couldn't update your bag. Please try again."); return null; });
  queue = task;
  return task;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) { started = true; load(true); }
  const storage = (e: StorageEvent) => { if (e.key === SYNC_KEY) load(true); };
  window.addEventListener("storage", storage);
  return () => { listeners.delete(listener); window.removeEventListener("storage", storage); };
}

export const useBag = () => useSyncExternalStore(subscribe, () => state, () => emptyBag);
// False until the first copy of the bag has arrived, so pages don't flash "empty".
export const useBagLoaded = () => useSyncExternalStore(subscribe, () => loaded, () => false);
export const useBagUi = () => useSyncExternalStore(subscribe, () => ui, () => closedUi);
export const bagCount = (lines: Line[]) => lines.reduce((sum, line) => sum + line.quantity, 0);

export const bag = {
  add(items: { id: string; size: string }[], options: { discount?: boolean; quantity?: number; message?: string; quiet?: boolean } = {}) {
    const { discount = false, quantity = 1 } = options;
    const message = options.quiet ? undefined : (next: Bag) => options.message || (discount ? "Full look added to bag" : (next.lines.find(line => line.id === items[0].id)?.name ?? "Item") + " added to bag");
    return run(() => addToBag(items, quantity, discount), message);
  },
  setQuantity(index: number, quantity: number) { const line = state.lines[index]; if (line) run(() => setLineQuantity(line.key, quantity)); },
  remove(index: number) { const line = state.lines[index]; if (line) run(() => removeLine(line.key)); },
  clear() { return run(clearBag); },
  // Resolves to false for a code the server doesn't accept.
  async applyCode(input: string) {
    let applied = false;
    await run(async () => { const result = await applyCode(input); applied = result.applied; return result; });
    return applied;
  },
  removeCode() { run(removeCode); },
  // After sign-in or sign-out the server may hand back a different bag.
  reload() { return load(); },
  open() { clearTimeout(noticeTimer); setUi({ open: true, notice: "" }); },
  close() { setUi({ open: false }); },
};
