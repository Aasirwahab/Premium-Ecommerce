"use client";
import { useState } from "react";

// Demo contact form: shows a thank-you message; nothing is sent.
export default function ContactForm() {
  const [sent, setSent] = useState("");
  if (sent) return <div className="contact-sent" role="status"><p>Thanks, {sent}. We&rsquo;ve got your message.</p><small>This is a demo store, so the message wasn&rsquo;t actually sent anywhere.</small><button type="button" className="continue-collection" onClick={() => setSent("")}>Send another message</button></div>;
  return <form className="contact-form" onSubmit={e => { e.preventDefault(); setSent(String(new FormData(e.currentTarget).get("name") || "").split(" ")[0] || "friend"); }}>
    <div className="contact-pair">
      <input name="name" placeholder="Name" autoComplete="name" aria-label="Name" />
      <input name="email" type="email" required placeholder="Email *" autoComplete="email" aria-label="Email" />
    </div>
    <input name="phone" type="tel" placeholder="Phone number" autoComplete="tel" aria-label="Phone number" />
    <textarea name="comment" rows={8} placeholder="Comment" aria-label="Comment" />
    <button className="black" type="submit">Send</button>
  </form>;
}
