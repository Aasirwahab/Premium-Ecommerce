"use client";
import { createContext, useContext, useMemo } from "react";
import { catalog as artwork, type Product } from "./runway-data";
import type { StoreProduct } from "./store-data";
import type { CatalogItem } from "@/lib/catalog";

// The database catalog, loaded once by the root layout. runway-data.ts still supplies the artwork
// (image, sprite, crop); names, prices and sizes come from the database.
type Value = { catalog: Record<string, Product>; products: StoreProduct[] };
const CatalogContext = createContext<Value>({ catalog: {}, products: [] });

export function CatalogProvider({ items, products, children }: { items: Record<string, CatalogItem>; products: StoreProduct[]; children: React.ReactNode }) {
  const value = useMemo(() => {
    const byName = new Map(Object.values(items).map(item => [item.name.toLowerCase(), item]));
    const catalog: Record<string, Product> = {};
    for (const [id, art] of Object.entries(artwork)) {
      // Orbit shoes are display copies of the three shoes, matched by name.
      const item = items[id] ?? (id.startsWith("orbit-shoe-") ? byName.get(art.name.toLowerCase()) : undefined);
      // An item missing from the database keeps its file values so the sections still draw; the server refuses to sell it.
      catalog[id] = item ? { ...art, name: item.name, price: item.price, sizes: item.sizes, kind: item.kind } : art;
    }
    return { catalog, products };
  }, [items, products]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export const useCatalog = () => useContext(CatalogContext).catalog;

// Products with a page, plus lookups by handle and title.
export function useStoreProducts() {
  const { products } = useContext(CatalogContext);
  return {
    products,
    byHandle: (handle: string) => products.find(p => p.handle === handle),
    byTitle: (title: string) => products.find(p => p.title.toLowerCase() === title.toLowerCase()),
  };
}
