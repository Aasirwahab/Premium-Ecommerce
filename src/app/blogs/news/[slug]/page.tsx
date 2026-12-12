/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { postBySlug, posts } from "../../../site-content";
import { imageUrl } from "../../../store-data";

export function generateStaticParams() {
  return posts.map(post => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blogs/news/[slug]">): Promise<Metadata> {
  const post = postBySlug((await params).slug);
  return { title: (post?.title ?? "Article not found") + " — The Runway", description: post?.excerpt };
}

export default function ArticlePage({ params }: PageProps<"/blogs/news/[slug]">) {
  return <Suspense fallback={<main className="article-page" aria-busy="true" />}><Article params={params} /></Suspense>;
}
async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const post = postBySlug((await params).slug);
  if (!post) notFound();
  return <main className="article-page">
    <Link className="article-back" href="/blogs/news">← News</Link>
    <h1>{post.title}</h1>
    <time dateTime={post.date}>{new Date(post.date + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time>
    <figure><img src={imageUrl(post.image, 1200)} alt="" /></figure>
    {post.body.map(text => <p key={text}>{text}</p>)}
  </main>;
}
