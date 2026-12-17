import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CollectionView from "../../collection-view";
import { getCollection, getCollections } from "@/lib/catalog";

export async function generateStaticParams() {
  return (await getCollections()).map(collection => ({ handle: collection.handle }));
}

export async function generateMetadata({ params }: PageProps<"/collections/[handle]">): Promise<Metadata> {
  const collection = await getCollection((await params).handle);
  return { title: (collection?.title ?? "Collection") + " — The Runway" };
}

export default function CollectionPage({ params }: PageProps<"/collections/[handle]">) {
  return <Suspense fallback={<main className="collection-page" aria-busy="true" />}><Collection params={params} /></Suspense>;
}
async function Collection({ params }: { params: Promise<{ handle: string }> }) {
  const collection = await getCollection((await params).handle);
  if (!collection) notFound();
  return <main className="collection-page">
    <h1>{collection.title}</h1>
    <CollectionView items={collection.items} />
  </main>;
}
