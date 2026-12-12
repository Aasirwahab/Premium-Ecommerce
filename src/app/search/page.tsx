import type { Metadata } from "next";
import { Suspense } from "react";
import SearchView from "../search-view";

export const metadata: Metadata = { title: "Search — The Runway" };
export default function SearchPage() {
  return <main className="collection-page search-page"><h1>Search results</h1><Suspense fallback={<p className="collection-empty">Loading…</p>}><SearchView /></Suspense></main>;
}
