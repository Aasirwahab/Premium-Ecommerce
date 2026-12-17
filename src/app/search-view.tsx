"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import CollectionView from "./collection-view";
import type { StoreProduct } from "./store-data";

// Matches titles, product type and descriptions, like the reference's search.
export default function SearchView({ products }: { products: StoreProduct[] }) {
  const router = useRouter(), params = useSearchParams();
  const query = params.get("q") ?? "";
  const [draft, setDraft] = useState(query);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = words.length ? products.filter(p => { const text = (p.title + " " + p.type + " " + p.description.join(" ")).toLowerCase(); return words.every(w => text.includes(w)); }) : [];
  return <>
    <form role="search" className="search-box" onSubmit={e => { e.preventDefault(); router.replace("/search?q=" + encodeURIComponent(draft.trim())); }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="10" cy="10" r="6.5" /><path d="m15 15 5 5" /></svg>
      <input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Search" aria-label="Search products" />
      {draft && <button type="button" aria-label="Clear search" onClick={() => { setDraft(""); router.replace("/search"); }}>×</button>}
    </form>
    {query ? <CollectionView key={query} items={results} emptyText={"No results found for “" + query + "”. Check the spelling or try a shorter word."} /> : <p className="collection-empty">Type above to search all products.</p>}
  </>;
}
