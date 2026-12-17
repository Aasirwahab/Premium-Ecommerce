import Link from "next/link";
import { Suspense } from "react";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { requireAdminPage } from "@/lib/admin";
import { nextStatuses, paymentLabels, shippingOptions, statusLabels, type OrderStatus, type PaymentMethod, type ShippingMethod } from "@/lib/store-settings";
import { money } from "../runway-data";
import { OrderActions } from "./admin-controls";

const filters: (OrderStatus | "all")[] = ["awaiting_payment", "paid", "shipped", "cancelled", "all"];

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin">) {
  return <Suspense fallback={<p aria-busy="true">Loading orders…</p>}><Orders searchParams={searchParams} /></Suspense>;
}

// Newest 100 orders with the chosen status. Defaults to the ones that need action: awaiting payment.
async function Orders({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("/admin");
  const asked = (await searchParams).status;
  const status = filters.includes(asked as OrderStatus) ? asked as OrderStatus | "all" : "awaiting_payment";
  const [counts, list] = await Promise.all([
    db.select({ status: orders.status, n: sql<number>`count(*)::int` }).from(orders).groupBy(orders.status),
    db.select().from(orders).where(status === "all" ? undefined : eq(orders.status, status)).orderBy(desc(orders.createdAt)).limit(100),
  ]);
  const items = list.length ? await db.select().from(orderItems).where(inArray(orderItems.orderId, list.map(o => o.id))) : [];
  const count = (s: OrderStatus | "all") => s === "all" ? counts.reduce((sum, c) => sum + c.n, 0) : counts.find(c => c.status === s)?.n ?? 0;

  return <>
    <h1>Orders</h1>
    <div className="admin-filters">{filters.map(f => <Link key={f} href={"/admin?status=" + f} aria-current={f === status ? "page" : undefined}>
      {f === "all" ? "All" : statusLabels[f]} <small>{count(f)}</small>
    </Link>)}</div>
    {!list.length && <p className="admin-empty">No orders here.</p>}
    <ul className="admin-orders">{list.map(order => <li key={order.id}>
      <div className="admin-order-head">
        <b>{order.number}</b>
        <span className={"account-status is-" + order.status}>{statusLabels[order.status as OrderStatus] ?? order.status}</span>
        <span>{order.createdAt.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
        <b className="admin-total">{money(order.totalCents / 100)}</b>
      </div>
      <div className="admin-order-body">
        <div>
          <p><b>{order.name}</b> · <a href={"mailto:" + order.email}>{order.email}</a>{order.userId ? "" : " · guest"}</p>
          <p>{order.line1}, {order.city} {order.postcode}, {order.country}</p>
          <p>{paymentLabels[order.paymentMethod as PaymentMethod] ?? order.paymentMethod} · {shippingOptions[order.shippingMethod as ShippingMethod]?.label ?? order.shippingMethod}{order.discountCode ? " · code " + order.discountCode : ""}</p>
          {!order.confirmationSentAt && <p className="admin-warn">Confirmation email not sent</p>}
        </div>
        <ul>{items.filter(i => i.orderId === order.id).map(i => <li key={i.id}>{i.name} · {i.size} × {i.quantity} <span>{money(i.totalCents / 100)}</span></li>)}</ul>
      </div>
      <OrderActions number={order.number} next={nextStatuses[order.status as OrderStatus] ?? []} needsConfirmation={!order.confirmationSentAt && order.status !== "cancelled"} />
    </li>)}</ul>
  </>;
}
