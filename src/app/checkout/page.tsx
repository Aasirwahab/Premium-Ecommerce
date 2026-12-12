import type { Metadata } from "next";
import CheckoutView from "../checkout-view";

export const metadata: Metadata = { title: "Checkout — The Runway" };
export default function CheckoutPage() { return <CheckoutView />; }
