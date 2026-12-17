import type { Metadata } from "next";
import { Suspense } from "react";
import SearchView from "../search-view";
import { getStoreProducts } from "@/lib/catalog";

export const metadata: Metadata = { title: "Search — The Runway" };
export default function SearchPage() {
  return <main className="collection-page search-page"><h1>Search results</h1><Suspense fallback={<p className="collection-empty">Loading…</p>}><Search /></Suspense></main>;
}
async function Search() {
  return <SearchView products={await getStoreProducts()} />;
}
