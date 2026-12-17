"use client";
import { useActionState, useState } from "react";
import { sendContactMessage, type FormState } from "./form-actions";

// Contact form: the message is saved and emailed to the store, which can reply straight to the customer.
export default function ContactForm() {
  const [form, setForm] = useState(0); // a new key gives an empty form for "Send another message"
  return <ContactFields key={form} onReset={() => setForm(n => n + 1)} />;
}

function ContactFields({ onReset }: { onReset: () => void }) {
  const [state, action, pending] = useActionState(sendContactMessage, {} as FormState);
  if (state.done) return <div className="contact-sent" role="status"><p>Thanks, {state.done}. We&rsquo;ve got your message.</p><small>We usually reply within one working day.</small><button type="button" className="continue-collection" onClick={onReset}>Send another message</button></div>;
  return <form className="contact-form" action={action}>
    <div className="contact-pair">
      <input name="name" placeholder="Name" autoComplete="name" aria-label="Name" />
      <input name="email" type="email" required placeholder="Email *" autoComplete="email" aria-label="Email" />
    </div>
    <input name="phone" type="tel" placeholder="Phone number" autoComplete="tel" aria-label="Phone number" />
    <textarea name="comment" rows={8} required placeholder="Comment" aria-label="Comment" />
    <input name="website" className="form-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
    {state.error && <p className="account-error" role="alert">{state.error}</p>}
    <button className="black" type="submit" disabled={pending}>{pending ? "Sending…" : "Send"}</button>
  </form>;
}
