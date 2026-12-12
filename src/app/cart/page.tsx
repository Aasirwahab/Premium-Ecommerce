import type { Metadata } from "next";
import CartView from "../cart-view";

export const metadata: Metadata = { title: "Your shopping cart — The Runway" };
export default function CartPage() { return <CartView />; }
