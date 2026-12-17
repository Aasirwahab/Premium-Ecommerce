"use client";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { resendConfirmation, saveDiscountCode, setCodeActive, setOrderStatus, setStock, type AdminResult } from "./actions";
import { statusLabels, type OrderStatus } from "@/lib/store-settings";

const Message = ({ result }: { result: AdminResult | null }) => result
  ? <span className={result.error ? "admin-msg is-error" : "admin-msg"} role={result.error ? "alert" : "status"}>{result.error ?? result.done}</span>
  : null;

// Runs an admin action, shows its message and refreshes the page's data.
function useAdminAction() {
  const router = useRouter(), [pending, start] = useTransition(), [result, setResult] = useState<AdminResult | null>(null);
  const run = (action: () => Promise<AdminResult>) => start(async () => { const next = await action(); setResult(next); if (!next.error) router.refresh(); });
  return { pending, result, run };
}

const verbs: Partial<Record<OrderStatus, string>> = { paid: "Mark paid", shipped: "Mark shipped", cancelled: "Cancel" };

export function OrderActions({ number, next, needsConfirmation }: { number: string; next: OrderStatus[]; needsConfirmation: boolean }) {
  const { pending, result, run } = useAdminAction();
  return <div className="admin-actions">
    {next.map(to => <button key={to} type="button" className={to === "cancelled" ? "admin-danger" : ""} disabled={pending}
      onClick={() => {
        if (to === "cancelled" && !window.confirm(`Cancel ${number}? Its stock goes back on sale and the customer is emailed.`)) return;
        run(() => setOrderStatus(number, to));
      }}>{verbs[to] ?? statusLabels[to]}</button>)}
    {needsConfirmation && <button type="button" disabled={pending} onClick={() => run(() => resendConfirmation(number))}>Resend confirmation</button>}
    <Message result={result} />
  </div>;
}

export function StockInput({ variantId, stock, label }: { variantId: number; stock: number; label: string }) {
  const { pending, result, run } = useAdminAction();
  const [value, setValue] = useState(String(stock));
  const changed = value !== String(stock);
  return <form className="admin-stock" onSubmit={e => { e.preventDefault(); run(() => setStock(variantId, Number(value))); }}>
    <label><span>{label}</span><input type="number" min={0} step={1} inputMode="numeric" value={value} onChange={e => setValue(e.target.value)} aria-label={"Stock for " + label} className={stock === 0 ? "is-out" : ""} /></label>
    {changed && <button type="submit" disabled={pending}>Save</button>}
    {result?.error && <Message result={result} />}
  </form>;
}

export function CodeForm() {
  const router = useRouter();
  const [result, action, pending] = useActionState(async (previous: AdminResult, data: FormData) => {
    const next = await saveDiscountCode(previous, data);
    if (!next.error) router.refresh();
    return next;
  }, {});
  return <form className="admin-code-form" action={action}>
    <input name="code" required placeholder="CODE" aria-label="Code" style={{ textTransform: "uppercase" }} />
    <input name="percentOff" type="number" min={1} max={90} required placeholder="% off" aria-label="Percent off" />
    <input name="usageLimit" type="number" min={1} placeholder="Uses (blank = unlimited)" aria-label="Usage limit" />
    <input name="endsAt" type="date" aria-label="Ends on (optional)" />
    <button className="black" type="submit" disabled={pending}>Save code</button>
    <Message result={result.error || result.done ? result : null} />
  </form>;
}

export function CodeToggle({ code, active }: { code: string; active: boolean }) {
  const { pending, result, run } = useAdminAction();
  return <span className="admin-actions">
    <button type="button" disabled={pending} onClick={() => run(() => setCodeActive(code, !active))}>{active ? "Turn off" : "Turn on"}</button>
    {result?.error && <Message result={result} />}
  </span>;
}
