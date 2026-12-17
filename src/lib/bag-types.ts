// The bag as the server prices it. Shared by the server actions and the browser.
export type BagLine = {
  key: number; // cart_items.id
  id: string; // product id
  name: string;
  handle: string | null; // product page, if the item has one
  size: string;
  quantity: number;
  discount: boolean; // bundle price applied (the whole look is in the bag)
  unitPrice: number; // dollars
  total: number; // dollars, after any bundle discount
};

export type Bag = {
  lines: BagLine[];
  subtotal: number;
  code: string | null;
  discount: number; // from the discount code, in dollars
  notice?: string; // e.g. when there wasn't enough stock for the request
};

export const emptyBag: Bag = { lines: [], subtotal: 0, code: null, discount: 0 };
