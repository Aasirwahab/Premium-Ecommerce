import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ProductView from "../../product-view";
import { getProduct, getStoreProducts } from "@/lib/catalog";

export async function generateStaticParams() {
  return (await getStoreProducts()).map(product => ({ handle: product.handle }));
}

export async function generateMetadata({ params }: PageProps<"/products/[handle]">): Promise<Metadata> {
  const product = await getProduct((await params).handle);
  return { title: product ? product.title + " — The Runway" : "Product not found — The Runway", description: product?.description[0] };
}

// URL data is read inside Suspense so navigation can show the page frame instantly.
export default function ProductPage({ params }: PageProps<"/products/[handle]">) {
  return <Suspense fallback={<main className="product-page" aria-busy="true" />}><Product params={params} /></Suspense>;
}
async function Product({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const all = await getStoreProducts();
  const product = all.find(p => p.handle === handle);
  if (!product) notFound();
  const related = all.filter(p => p.handle !== handle).sort((a, b) => Number(b.type === product.type) - Number(a.type === product.type)).slice(0, 4);
  return <ProductView product={product} related={related} />;
}
