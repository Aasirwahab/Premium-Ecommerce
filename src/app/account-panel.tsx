"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { whoAmI } from "./account/actions";

type Me = Awaited<ReturnType<typeof whoAmI>>;

// The header's account panel. Asks the server who is signed in each time it opens.
export default function AccountPanel({ count, onBag, onClose }: { count: number; onBag: () => void; onClose: () => void }) {
  const [me, setMe] = useState<Me | undefined>(undefined);
  useEffect(() => { whoAmI().then(setMe, () => setMe(null)); }, []);
  if (me === undefined) return <><h2>Your account</h2><p aria-busy="true">Checking…</p></>;
  return <>
    <h2>{me ? "Hi, " + me.name.split(" ")[0] : "Your account"}</h2>
    {me
      ? <><p>Signed in as {me.email}.</p><Link className="black" href="/account" onClick={onClose}>Your account</Link></>
      : <><p>Sign in to see your orders and keep your bag on every device.</p><Link className="black" href="/account/sign-in" onClick={onClose}>Sign in</Link><Link className="continue-collection" href="/account/sign-up" onClick={onClose}>Create an account</Link></>}
    <button className="continue-collection" onClick={onBag}>View your bag ({count})</button>
  </>;
}
