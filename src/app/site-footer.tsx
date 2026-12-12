"use client";
import { useState } from "react";

const columns = [
  { title: "Shop", links: [["Try the Look", "/#runway"], ["Nike Orbit", "/#shoe-orbit"], ["Shoes", "/pages/runway#shoes"], ["The Runway", "/pages/runway"]] },
  // Placeholder destinations until these pages exist.
  { title: "Help", links: [["Shipping", "#"], ["Returns", "#"], ["Size guide", "#"], ["Contact", "#"]] },
  { title: "Company", links: [["About", "#"], ["Journal", "#"], ["Careers", "#"], ["Stores", "#"]] },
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
          {column.links.map(([label, href]) => <a key={label} href={href}>{label}</a>)}
        </div>)}
      </nav>
    </div>
    <p className="footer-wordmark" aria-hidden="true">OBSESSED.</p>
    <div className="footer-bottom">
      <span>&copy; 2026 The Runway. All rights reserved.</span>
      <span><a href="#">Privacy</a><a href="#">Terms</a></span>
      <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Back to top &uarr;</button>
    </div>
  </footer>;
}
