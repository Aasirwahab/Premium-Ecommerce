import "server-only";
import { asc, eq, isNotNull, and } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { collections, productCollections, productImages, products, variants } from "@/db/schema";
import type { StoreProduct } from "@/app/store-data";

// Products with a page, shaped like the old store-data list so the views stay unchanged.
// Cached; call updateTag("products") after changing the catalog.
export async function getStoreProducts(): Promise<StoreProduct[]> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  const [rows, images, sizes, links] = await Promise.all([
    db.select().from(products).where(and(isNotNull(products.handle), eq(products.active, true))).orderBy(asc(products.position)),
    db.select().from(productImages).orderBy(asc(productImages.position)),
    db.select().from(variants).orderBy(asc(variants.position)),
    db.select().from(productCollections),
  ]);
  return rows.map(row => {
    const own = images.filter(image => image.productId === row.id);
    const view = (name: string) => own.find(image => image.view === name)?.url;
    const front = view("front"), side = view("side"), back = view("back");
    return {
      handle: row.handle!, title: row.title, price: row.priceCents / 100, type: row.type as StoreProduct["type"],
      sizes: sizes.filter(size => size.productId === row.id).map(size => size.size), sizeLabel: row.sizeLabel,
      images: own.map(image => image.url), views: front && side && back ? { front, side, back } : undefined,
      collections: links.filter(link => link.productId === row.id).map(link => link.collectionHandle),
      catalogId: row.id, description: row.description,
    };
  });
}

// Name, price and sizes of every sellable item (look pieces and bags too), for the home page sections and bag.
export type CatalogItem = { name: string; price: number; sizes: string[]; kind: string; handle: string | null };
export async function getCatalogItems(): Promise<Record<string, CatalogItem>> {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  const [rows, sizes] = await Promise.all([
    db.select().from(products).where(eq(products.active, true)),
    db.select().from(variants).orderBy(asc(variants.position)),
  ]);
  return Object.fromEntries(rows.map(row => [row.id, {
    name: row.title, price: row.priceCents / 100, kind: row.sizeLabel, handle: row.handle,
    sizes: sizes.filter(size => size.productId === row.id).map(size => size.size),
  }]));
}

export async function getProduct(handle: string) {
  return (await getStoreProducts()).find(product => product.handle === handle);
}

export async function getCollections() {
  "use cache";
  cacheTag("products");
  cacheLife("hours");
  const [rows, links] = await Promise.all([
    db.select().from(collections).orderBy(asc(collections.position)),
    db.select().from(productCollections).orderBy(asc(productCollections.position)),
  ]);
  return rows.map(row => ({ handle: row.handle, title: row.title, productIds: links.filter(link => link.collectionHandle === row.handle).map(link => link.productId) }));
}

export async function getCollection(handle: string) {
  const collection = (await getCollections()).find(c => c.handle === handle);
  if (!collection) return undefined;
  const all = await getStoreProducts();
  return { title: collection.title, items: collection.productIds.map(id => all.find(p => p.catalogId === id)).filter(p => p !== undefined) };
}
