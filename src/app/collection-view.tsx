"use client";
import { useState } from "react";
import ProductCard from "./product-card";
import type { StoreProduct } from "./store-data";

const sorts = {
  featured: { label: "Featured", fn: () => 0 },
  "price-asc": { label: "Price, low to high", fn: (a: StoreProduct, b: StoreProduct) => a.price - b.price },
  "price-desc": { label: "Price, high to low", fn: (a: StoreProduct, b: StoreProduct) => b.price - a.price },
  "title-asc": { label: "Alphabetically, A-Z", fn: (a: StoreProduct, b: StoreProduct) => a.title.localeCompare(b.title) },
  "title-desc": { label: "Alphabetically, Z-A", fn: (a: StoreProduct, b: StoreProduct) => b.title.localeCompare(a.title) },
};
type SortKey = keyof typeof sorts;

// Product grid with the reference's toolbar: Availability and Price filters, item count, Sort and grid size.
export default function CollectionView({ items, emptyText = "No products found. Try removing a filter." }: { items: StoreProduct[]; emptyText?: string }) {
  const [inStock, setInStock] = useState(false);
  const [min, setMin] = useState(""), [max, setMax] = useState("");
  const [sort, setSort] = useState<SortKey>("featured");
  const [dense, setDense] = useState(false);
  const highest = Math.max(0, ...items.map(p => p.price));
  // Every demo product is in stock, so "In stock" keeps them all.
  const shown = items
    .filter(p => !inStock || p.sizes.length > 0)
    .filter(p => (min === "" || p.price >= Number(min)) && (max === "" || p.price <= Number(max)))
    .sort(sorts[sort].fn);
  const active = (inStock ? 1 : 0) + (min !== "" || max !== "" ? 1 : 0);

  return <>
    <div className="collection-toolbar">
      <div className="collection-filters">
        <details><summary>Availability</summary><div className="filter-panel">
          <label><input type="checkbox" checked={inStock} onChange={e => setInStock(e.target.checked)} /> In stock ({items.length})</label>
          <label className="is-disabled"><input type="checkbox" disabled /> Out of stock (0)</label>
        </div></details>
        <details><summary>Price</summary><div className="filter-panel">
          <p>The highest price is ${highest.toFixed(2)}</p>
          <div className="price-range">
            <label>$ <input inputMode="numeric" placeholder="From" value={min} onChange={e => setMin(e.target.value.replace(/\D/g, ""))} aria-label="Minimum price" /></label>
            <label>$ <input inputMode="numeric" placeholder="To" value={max} onChange={e => setMax(e.target.value.replace(/\D/g, ""))} aria-label="Maximum price" /></label>
          </div>
        </div></details>
        {active > 0 && <button type="button" className="clear-filters" onClick={() => { setInStock(false); setMin(""); setMax(""); }}>Clear all</button>}
      </div>
      <div className="collection-tools">
        <span>{shown.length} {shown.length === 1 ? "item" : "items"}</span>
        <label className="sort-select">Sort <select value={sort} onChange={e => setSort(e.target.value as SortKey)} aria-label="Sort products">
          {Object.entries(sorts).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}
        </select></label>
        <div className="grid-toggle" role="group" aria-label="Grid size">
          <button type="button" aria-pressed={!dense} aria-label="Large grid" onClick={() => setDense(false)}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="1" width="6" height="6" /><rect x="9" y="1" width="6" height="6" /><rect x="1" y="9" width="6" height="6" /><rect x="9" y="9" width="6" height="6" /></svg></button>
          <button type="button" aria-pressed={dense} aria-label="Small grid" onClick={() => setDense(true)}><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">{[1, 6, 11].flatMap(y => [1, 6, 11].map(x => <rect key={x + "-" + y} x={x} y={y} width="3.5" height="3.5" />))}</svg></button>
        </div>
      </div>
    </div>
    {shown.length ? <div className={"product-grid " + (dense ? "cols-4" : "cols-2")}>{shown.map(p => <ProductCard key={p.handle} product={p} />)}</div> : <p className="collection-empty">{emptyText}</p>}
  </>;
}
