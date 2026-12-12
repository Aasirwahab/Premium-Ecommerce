import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { infoPages } from "../../site-content";
import { SizeTable } from "../../size-guide";

export function generateStaticParams() {
  return Object.keys(infoPages).map(slug => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/pages/[slug]">): Promise<Metadata> {
  const page = infoPages[(await params).slug];
  return { title: (page?.title ?? "Page not found") + " — The Runway", description: page?.intro };
}

export default function InfoPage({ params }: PageProps<"/pages/[slug]">) {
  return <Suspense fallback={<main className="info-page" aria-busy="true" />}><Info params={params} /></Suspense>;
}
async function Info({ params }: { params: Promise<{ slug: string }> }) {
  const page = infoPages[(await params).slug];
  if (!page) notFound();
  return <main className="info-page">
    <h1>{page.title}</h1>
    <p className="info-intro">{page.intro}</p>
    {page.sizeGuide && <div className="info-tables"><SizeTable type="Clothing" /><SizeTable type="Shoes" /></div>}
    {page.sections.map(section => <section key={section.heading}><h2>{section.heading}</h2>{section.body.map(text => <p key={text}>{text}</p>)}</section>)}
    <p className="info-help">Questions? <Link href="/pages/contact">Contact us</Link>.</p>
  </main>;
}
