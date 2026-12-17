"use client";
import Link from "next/link";
import { useActionState } from "react";
import { joinNewsletter, type FormState } from "./form-actions";

const columns = [
  { title: "Shop", links: [["Try the Look", "/#runway"], ["Men", "/collections/men"], ["Shoes", "/collections/shoes"], ["Shoe Atelier", "/pages/shoe-atelier"], ["On the wire", "/pages/on-the-wire"], ["The Runway", "/pages/runway"]] },
  { title: "Help", links: [["Shipping", "/pages/shipping"], ["Returns", "/pages/returns"], ["Size guide", "/pages/size-guide"], ["Contact", "/pages/contact"]] },
  { title: "Company", links: [["About", "/pages/about"], ["News", "/blogs/news"], ["Careers", "/pages/careers"], ["Stores", "/pages/stores"]] },
];

export default function SiteFooter() {
  // Sign-ups are saved and added to the Brevo newsletter list (see form-actions.ts).
  const [news, join, joining] = useActionState(joinNewsletter, {} as FormState);
  return <footer className="site-footer">
    <div className="footer-top">
      <div className="footer-news">
        <h2>Stay obsessed.</h2>
        <p>New drops, restocks and runway notes. No spam, ever.</p>
        {news.done
          ? <p className="footer-thanks" role="status">You&rsquo;re on the list. Welcome in.</p>
          : <form action={join}>
            <label htmlFor="footer-email" className="footer-sr">Email address</label>
            <input id="footer-email" name="email" type="email" required placeholder="Email address" autoComplete="email" aria-invalid={Boolean(news.error) || undefined} />
            <input name="website" className="form-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <button aria-label="Subscribe" disabled={joining}>&rarr;</button>
            {news.error && <p className="footer-error" role="alert">{news.error}</p>}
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
