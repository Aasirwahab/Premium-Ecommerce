import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import CheckoutView from "../checkout-view";
import { currentUser } from "@/lib/auth";
import { bankTransferDetails } from "@/lib/store-settings";

export const metadata: Metadata = { title: "Checkout — The Runway" };

export default function CheckoutPage() {
  return <Suspense fallback={<main className="checkout-page" aria-busy="true" />}><Checkout /></Suspense>;
}

// Orders need an account: signed-out shoppers sign in (or sign up) and come straight back. Their bag comes with them.
// Bank transfer is offered only when the store's bank details are set (BANK_TRANSFER_DETAILS).
async function Checkout() {
  const user = await currentUser();
  if (!user) redirect("/account/sign-in?redirectTo=/checkout");
  return <CheckoutView bankTransfer={Boolean(bankTransferDetails())} customer={{ name: user.name, email: user.email }} />;
}
