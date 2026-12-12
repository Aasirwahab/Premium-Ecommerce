"use client";
import Link from "next/link";
import { useState } from "react";

const columns = [
  { title: "Shop", links: [["Try the Look", "/#runway"], ["Men", "/collections/men"], ["Shoes", "/collections/shoes"], ["Shoe Atelier", "/pages/shoe-atelier"], ["On the wire", "/pages/on-the-wire"], ["The Runway", "/pages/runway"]] },
  { title: "Help", links: [["Shipping", "/pages/shipping"], ["Returns", "/pages/returns"], ["Size guide", "/pages/size-guide"], ["Contact", "/pages/contact"]] },
  { title: "Company", links: [["About", "/pages/about"], ["News", "/blogs/news"], ["Careers", "/pages/careers"], ["Stores", "/pages/stores"]] },
];

export default function SiteFooter() {
  // Front-end only: nothing is sent anywhere until a newsletter service is connected.
  const [joined, setJoined] = useState(false);
  return <footer className="site-footer">
    <div className="footer-top">
      <div className="footer-news">
        <h2>Stay obsessed.</h2>
        <p>New drops, restocks and runway notes. No spam, ever.</p>
        {joined
          ? <p className="footer-thanks" role="status">You&rsquo;re on the list. Welcome in.</p>
          : <form onSubmit={e => { e.preventDefault(); setJoined(true); }}>
            <label htmlFor="footer-email" className="footer-sr">Email address</label>
            <input id="footer-email" type="email" required placeholder="Email address" autoComplete="email" />
            <button aria-label="Subscribe">&rarr;</button>
          </form>}
      </div>
      <nav className="footer-links" aria-label="Footer">
        {columns.map(column => <div key={column.title}>
          <h3>{column.title}</h3>
          {column.links.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
        </div>)}
      </nav>
    </div>
    <p className="footer-wordmark" aria-hidden="true">OBSESSED.</p>
    <div className="footer-bottom">
      <span>&copy; 2026 The Runway. All rights reserved.</span>
      <span><Link href="/pages/privacy">Privacy</Link><Link href="/pages/terms">Terms</Link></span>
      <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Back to top &uarr;</button>
    </div>
  </footer>;
}
