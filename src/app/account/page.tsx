import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { addresses, orderItems, orders } from "@/db/schema";
import { currentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/admin";
import { paymentLabels, statusLabels, type OrderStatus, type PaymentMethod } from "@/lib/store-settings";
import { money } from "../runway-data";

import { AddressForm, RemoveAddress, SignOutButton } from "./account-forms";

export const metadata: Metadata = { title: "Your account — The Runway" };

export default function AccountPage() {
  return <main className="contact-page account-page"><Suspense fallback={<p aria-busy="true">Loading your account…</p>}><Account /></Suspense></main>;
}

// Reads the session, so it renders per request inside the Suspense boundary.
async function Account() {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?redirectTo=/account");
  const [saved, placed, admin] = await Promise.all([
    db.select().from(addresses).where(eq(addresses.userId, user.id)).orderBy(desc(addresses.createdAt)),
    db.select().from(orders).where(eq(orders.userId, user.id)).orderBy(desc(orders.createdAt)).limit(20),
    isAdmin(user.id),
  ]);
  const items = placed.length ? await db.select().from(orderItems).where(inArray(orderItems.orderId, placed.map(o => o.id))) : [];
  return <>
    <h1>Hi, {user.name.split(" ")[0]}</h1>
    <p className="account-email">{user.email}{admin && <> · <Link href="/admin">Admin</Link></>}</p>

    <section className="account-section" aria-labelledby="orders-title">
      <h2 id="orders-title">Orders</h2>
      {placed.length ? <ul className="account-orders">{placed.map(order => <li key={order.id}>
        <div className="account-order-head">
          <b>{order.number}</b>
          <span>{order.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
          <span className={"account-status is-" + order.status}>{statusLabels[order.status as OrderStatus] ?? order.status}</span>
          <b>{money(order.totalCents / 100)}</b>
        </div>
        <p>{items.filter(i => i.orderId === order.id).map(i => i.name + " · " + i.size + " × " + i.quantity).join(", ")}</p>
        <small>{paymentLabels[order.paymentMethod as PaymentMethod] ?? order.paymentMethod}</small>
      </li>)}</ul>
        : <p>You haven&rsquo;t placed any orders yet. <Link href="/collections/all">Start shopping</Link></p>}
    </section>

    <section className="account-section" aria-labelledby="addresses-title">
      <h2 id="addresses-title">Addresses</h2>
      {saved.length ? <ul className="account-addresses">{saved.map(a => <li key={a.id}>
        <address>{a.name}<br />{a.line1}<br />{a.city} {a.postcode}<br />{a.country}</address>
        <RemoveAddress id={a.id} />
      </li>)}</ul> : <p>No saved addresses yet.</p>}
      <AddressForm />
    </section>

    <SignOutButton />
  </>;
}
