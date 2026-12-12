import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CollectionView from "../../collection-view";
import { collections, productByHandle } from "../../store-data";

export function generateStaticParams() {
  return Object.keys(collections).map(handle => ({ handle }));
}

export async function generateMetadata({ params }: PageProps<"/collections/[handle]">): Promise<Metadata> {
  const collection = collections[(await params).handle];
  return { title: (collection?.title ?? "Collection") + " — The Runway" };
}

export default function CollectionPage({ params }: PageProps<"/collections/[handle]">) {
  return <Suspense fallback={<main className="collection-page" aria-busy="true" />}><Collection params={params} /></Suspense>;
}
async function Collection({ params }: { params: Promise<{ handle: string }> }) {
  const collection = collections[(await params).handle];
  if (!collection) notFound();
  return <main className="collection-page">
    <h1>{collection.title}</h1>
    <CollectionView items={collection.handles.map(handle => productByHandle(handle)!)} />
  </main>;
}
