import type { Metadata } from "next";
import CheckoutView from "../checkout-view";
import { bankTransferDetails } from "@/lib/store-settings";

export const metadata: Metadata = { title: "Checkout — The Runway" };
// Bank transfer is offered only when the store's bank details are set (BANK_TRANSFER_DETAILS).
export default function CheckoutPage() { return <CheckoutView bankTransfer={Boolean(bankTransferDetails())} />; }
