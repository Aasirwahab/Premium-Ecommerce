"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { bag } from "../bag-store";
import { addAddress, removeAddress, resetPassword, sendResetCode, signIn, signOut, signUp, type FormResult } from "./actions";

const none: FormResult = {};
const FormError = ({ result }: { result: FormResult }) => result.error ? <p className="account-error" role="alert">{result.error}</p> : null;

// After sign-in or sign-up: pick up the account's bag, then go where the shopper was heading.
function useFinish(result: FormResult) {
  const router = useRouter();
  useEffect(() => {
    if (!result.done || !result.redirectTo) return;
    bag.reload();
    router.replace(result.redirectTo);
    router.refresh();
  }, [result, router]);
}

export function SignInForm() {
  const [result, action, pending] = useActionState(signIn, none);
  const redirectTo = useSearchParams().get("redirectTo") ?? "/account";
  useFinish(result);
  return <form className="account-form" action={action}>
    {redirectTo === "/checkout" && <p>Sign in or create an account to check out. Your bag is saved.</p>}
    <input type="hidden" name="redirectTo" value={redirectTo} />
    <input name="email" type="email" required placeholder="Email" autoComplete="email" aria-label="Email" />
    <input name="password" type="password" required placeholder="Password" autoComplete="current-password" aria-label="Password" />
    <FormError result={result} />
    <button className="black" type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
    <p className="account-links"><Link href="/account/reset-password">Forgot your password?</Link><Link href={"/account/sign-up?redirectTo=" + encodeURIComponent(redirectTo)}>Create an account</Link></p>
  </form>;
}

export function SignUpForm() {
  const [result, action, pending] = useActionState(signUp, none);
  const redirectTo = useSearchParams().get("redirectTo") ?? "/account";
  useFinish(result);
  return <form className="account-form" action={action}>
    <input type="hidden" name="redirectTo" value={redirectTo} />
    <input name="name" required placeholder="Name" autoComplete="name" aria-label="Name" />
    <input name="email" type="email" required placeholder="Email" autoComplete="email" aria-label="Email" />
    <input name="password" type="password" required minLength={8} placeholder="Password (8+ characters)" autoComplete="new-password" aria-label="Password" />
    <FormError result={result} />
    <button className="black" type="submit" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
    <p className="account-links"><Link href={"/account/sign-in?redirectTo=" + encodeURIComponent(redirectTo)}>Already have an account? Sign in</Link></p>
  </form>;
}

// Two steps: email a code, then enter it with a new password.
export function ResetForm() {
  const [sent, send, sending] = useActionState(sendResetCode, none);
  const [reset, save, saving] = useActionState(resetPassword, none);
  const [email, setEmail] = useState("");
  if (reset.done) return <div className="account-form" role="status"><p>Your password has been changed.</p><Link className="black" href="/account/sign-in">Sign in</Link></div>;
  if (!sent.done) return <form className="account-form" action={send}>
    <p>Enter your email and we&rsquo;ll send you a code to reset your password.</p>
    <input name="email" type="email" required placeholder="Email" autoComplete="email" aria-label="Email" value={email} onChange={e => setEmail(e.target.value)} />
    <FormError result={sent} />
    <button className="black" type="submit" disabled={sending}>{sending ? "Sending…" : "Send code"}</button>
    <p className="account-links"><Link href="/account/sign-in">Back to sign in</Link></p>
  </form>;
  return <form className="account-form" action={save}>
    <p>If <b>{email}</b> has an account, we&rsquo;ve emailed it a code. It may take a minute to arrive.</p>
    <input type="hidden" name="email" value={email} />
    <input name="code" required inputMode="numeric" autoComplete="one-time-code" placeholder="Code" aria-label="Code" />
    <input name="password" type="password" required minLength={8} placeholder="New password (8+ characters)" autoComplete="new-password" aria-label="New password" />
    <FormError result={reset} />
    <button className="black" type="submit" disabled={saving}>{saving ? "Saving…" : "Change password"}</button>
  </form>;
}

export function SignOutButton() {
  const router = useRouter(), [pending, start] = useTransition();
  return <button type="button" className="continue-collection" disabled={pending} onClick={() => start(async () => {
    await signOut();
    await bag.reload();
    router.replace("/");
    router.refresh();
  })}>{pending ? "Signing out…" : "Sign out"}</button>;
}

const countries = ["United Kingdom", "United States", "Canada", "Australia", "Germany", "France", "Sri Lanka", "United Arab Emirates"];

export function AddressForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [result, action, pending] = useActionState(async (previous: FormResult, data: FormData) => {
    const next = await addAddress(previous, data);
    if (next.done) { setOpen(false); router.refresh(); } // close the form and show the new address
    return next;
  }, none);
  if (!open) return <button type="button" className="continue-collection" onClick={() => setOpen(true)}>Add an address</button>;
  return <form className="account-form" action={action}>
    <input name="name" required placeholder="Full name" autoComplete="name" aria-label="Full name" />
    <input name="line1" required placeholder="Address" autoComplete="address-line1" aria-label="Address" />
    <div className="checkout-pair"><input name="city" required placeholder="City" autoComplete="address-level2" aria-label="City" /><input name="postcode" required placeholder="Postal code" autoComplete="postal-code" aria-label="Postal code" /></div>
    <select name="country" aria-label="Country" defaultValue="United Kingdom">{countries.map(c => <option key={c}>{c}</option>)}</select>
    <FormError result={result} />
    <button className="black" type="submit" disabled={pending}>{pending ? "Saving…" : "Save address"}</button>
  </form>;
}

export function RemoveAddress({ id }: { id: number }) {
  const router = useRouter(), [pending, start] = useTransition();
  return <button type="button" className="account-remove" disabled={pending} onClick={() => start(async () => { await removeAddress(id); router.refresh(); })}>Remove</button>;
}
