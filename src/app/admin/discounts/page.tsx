import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { discountCodes } from "@/db/schema";
import { requireAdminPage } from "@/lib/admin";
import { CodeForm, CodeToggle } from "../admin-controls";

export default function AdminDiscountsPage() {
  return <Suspense fallback={<p aria-busy="true">Loading codes…</p>}><Codes /></Suspense>;
}

async function Codes() {
  await requireAdminPage("/admin/discounts");
  const codes = await db.select().from(discountCodes).orderBy(asc(discountCodes.code));
  const now = new Date();
  return <>
    <h1>Discount codes</h1>
    <p className="admin-note">Add a code, or save an existing code again to change it. A code counts as used when an order is placed, and the use is returned if that order is cancelled.</p>
    <CodeForm />
    <table className="admin-table">
      <thead><tr><th>Code</th><th>Off</th><th>Used</th><th>Ends</th><th>Status</th><th /></tr></thead>
      <tbody>{codes.map(c => {
        const ended = c.endsAt && c.endsAt < now, full = c.usageLimit !== null && c.usedCount >= c.usageLimit;
        return <tr key={c.code}>
          <td><b>{c.code}</b></td>
          <td>{c.percentOff}%</td>
          <td>{c.usedCount}{c.usageLimit !== null ? " / " + c.usageLimit : ""}</td>
          <td>{c.endsAt ? c.endsAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"}</td>
          <td>{!c.active ? "Off" : ended ? "Ended" : full ? "Used up" : "Live"}</td>
          <td><CodeToggle code={c.code} active={c.active} /></td>
        </tr>;
      })}</tbody>
    </table>
  </>;
}
