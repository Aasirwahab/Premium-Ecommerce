/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { posts } from "../../site-content";
import { imageUrl } from "../../store-data";

export const metadata: Metadata = { title: "News — The Runway" };
const date = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function NewsPage() {
  return <main className="news-page">
    <h1>News</h1>
    <div className="news-grid">{posts.map(post => <Link key={post.slug} className="news-card" href={"/blogs/news/" + post.slug}>
      <span className="news-media"><img src={imageUrl(post.image, 800)} alt="" loading="lazy" /></span>
      <time dateTime={post.date}>{date(post.date)}</time>
      <h2>{post.title}</h2>
      <p>{post.excerpt}</p>
    </Link>)}</div>
  </main>;
}
