import type { Metadata } from "next";
import Link from "next/link";

// Every page under /admin checks the admin role itself (see src/lib/admin.ts); this layout is only the navigation.
export const metadata: Metadata = { title: "Admin — The Runway", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <main className="admin-page">
    <nav className="admin-nav" aria-label="Admin">
      <b>Admin</b>
      <Link href="/admin">Orders</Link>
      <Link href="/admin/stock">Stock</Link>
      <Link href="/admin/discounts">Discount codes</Link>
    </nav>
    {children}
  </main>;
}
