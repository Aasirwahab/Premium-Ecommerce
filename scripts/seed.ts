// Loads the current catalog (src/app/store-data.ts and runway-data.ts) into the database.
// Safe to run again: products, images and collections are updated in place, and existing stock is kept.
import { sql } from "drizzle-orm";
import { db } from "../src/db";
import { collections, discountCodes, productCollections, productImages, products, variants } from "../src/db/schema";
import { products as storeProducts, collections as storeCollections } from "../src/app/store-data";
import { catalog } from "../src/app/runway-data";

const STARTING_STOCK = 25; // placeholder stock for new sizes

type Row = typeof products.$inferInsert & { images: { url: string; view?: string }[]; sizes: string[] };

const pageIds = new Set(storeProducts.map(p => p.catalogId));
const rows: Row[] = [
  // Products with their own page.
  ...storeProducts.map((p, i): Row => ({
    id: p.catalogId, handle: p.handle, title: p.title, type: p.type, priceCents: Math.round(p.price * 100),
    sizeLabel: p.sizeLabel, description: p.description, position: i,
    images: p.images.map(url => ({ url, view: p.views ? Object.entries(p.views).find(([, file]) => file === url)?.[0] : undefined })),
    sizes: p.sizes,
  })),
  // Runway look pieces and bags: sold from the home page, no product page yet.
  ...Object.entries(catalog)
    .filter(([id]) => !pageIds.has(id) && !id.startsWith("orbit-shoe-")) // orbit shoes are display copies of the three shoes
    .map(([id, item], i): Row => ({
      id, handle: null, title: item.name, priceCents: Math.round(item.price * 100), sizeLabel: item.kind, description: [], position: 100 + i,
      type: id.endsWith("Bag") ? "Bags" : item.kind === "Shoe size" ? "Shoes" : "Clothing",
      images: [{ url: item.image }], sizes: item.sizes,
    })),
];

async function main() {
  for (const { images, sizes, ...product } of rows) {
    await db.insert(products).values(product).onConflictDoUpdate({
      target: products.id,
      set: { handle: product.handle, title: product.title, type: product.type, priceCents: product.priceCents, sizeLabel: product.sizeLabel, description: product.description, position: product.position, updatedAt: sql`now()` },
    });
    await db.delete(productImages).where(sql`${productImages.productId} = ${product.id}`);
    await db.insert(productImages).values(images.map((image, position) => ({ productId: product.id, url: image.url, view: image.view ?? null, position })));
    await db.insert(variants).values(sizes.map((size, position) => ({ productId: product.id, size, sku: `${product.id}-${size}`.toUpperCase(), stock: STARTING_STOCK, position })))
      .onConflictDoUpdate({ target: [variants.productId, variants.size], set: { position: sql`excluded.position` } });
  }

  const handles = Object.keys(storeCollections);
  for (const [position, handle] of handles.entries()) {
    const { title, handles: members } = storeCollections[handle];
    await db.insert(collections).values({ handle, title, position }).onConflictDoUpdate({ target: collections.handle, set: { title, position } });
    await db.delete(productCollections).where(sql`${productCollections.collectionHandle} = ${handle}`);
    const ids = members.map(h => storeProducts.find(p => p.handle === h)!.catalogId);
    if (ids.length) await db.insert(productCollections).values(ids.map((productId, i) => ({ collectionHandle: handle, productId, position: i })));
  }

  // The demo code from the old browser-only bag. Existing codes are left as they are.
  await db.insert(discountCodes).values({ code: "RUNWAY10", percentOff: 10 }).onConflictDoNothing();

  console.log(`Seeded ${rows.length} products (${storeProducts.length} with pages), ${handles.length} collections and the RUNWAY10 code.`);
}

main().catch(error => { console.error(error); process.exit(1); });
