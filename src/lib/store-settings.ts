// Checkout settings shared by the checkout page and the order action.

export const countries = ["United Kingdom", "United States", "Canada", "Australia", "Germany", "France", "Sri Lanka", "United Arab Emirates"];

export const shippingOptions = {
  standard: { label: "Standard · 3–5 working days", cents: 0 },
  express: { label: "Express · 1–2 working days", cents: 1500 },
} as const;
export type ShippingMethod = keyof typeof shippingOptions;

export const paymentLabels = { cod: "Cash on delivery", bank: "Bank transfer" } as const;
export type PaymentMethod = keyof typeof paymentLabels;

// Bank transfer is only offered once BANK_TRANSFER_DETAILS is set (account name, bank, account number…),
// so customers never see placeholder details. Server-only: read it in server components and actions.
export const bankTransferDetails = () => process.env.BANK_TRANSFER_DETAILS?.trim() || null;

export type OrderStatus = "awaiting_payment" | "paid" | "shipped" | "cancelled";
export const statusLabels: Record<OrderStatus, string> = { awaiting_payment: "Awaiting payment", paid: "Paid", shipped: "Shipped", cancelled: "Cancelled" };
// Which status an order may move to next. Shipped and cancelled are final.
export const nextStatuses: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: [],
  cancelled: [],
};
