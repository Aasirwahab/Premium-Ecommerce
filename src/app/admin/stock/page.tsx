import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { products, variants } from "@/db/schema";
import { requireAdminPage } from "@/lib/admin";
import { money } from "../../runway-data";
import { StockInput } from "../admin-controls";

export default function AdminStockPage() {
  return <Suspense fallback={<p aria-busy="true">Loading stock…</p>}><Stock /></Suspense>;
}

// Every product with the stock of each size. Sold-out sizes are highlighted.
async function Stock() {
  await requireAdminPage("/admin/stock");
  const [rows, sizes] = await Promise.all([
    db.select().from(products).orderBy(asc(products.position)),
    db.select().from(variants).orderBy(asc(variants.position)),
  ]);
  return <>
    <h1>Stock</h1>
    <p className="admin-note">Change a number and press Save. Cancelling an order puts its stock back automatically.</p>
    <ul className="admin-stock-list">{rows.map(product => <li key={product.id}>
      <div><b>{product.title}</b> <small>{product.type} · {money(product.priceCents / 100)}{product.active ? "" : " · hidden"}</small></div>
      <div className="admin-sizes">{sizes.filter(v => v.productId === product.id).map(v => <StockInput key={v.id} variantId={v.id} stock={v.stock} label={v.size} />)}</div>
    </li>)}</ul>
  </>;
}
