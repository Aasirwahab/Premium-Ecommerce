import { boolean, index, integer, pgTable, primaryKey, serial, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

// One row per sellable item. `id` is the id the bag already uses (e.g. "blackHoodie", "look-0-1", "greenBag").
// Items with a product page also have a `handle`.
export const products = pgTable("products", {
  id: text("id").primaryKey(),
  handle: text("handle").unique(),
  title: text("title").notNull(),
  type: text("type").notNull(), // "Clothing" | "Shoes" | "Bags"
  priceCents: integer("price_cents").notNull(),
  sizeLabel: text("size_label").notNull(),
  description: text("description").array().notNull().default([]),
  active: boolean("active").notNull().default(true),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Image file name on the CDN, or a /public path. `view` marks the front/side/back garment shots.
export const productImages = pgTable("product_images", {
  id: serial("id").primaryKey(),
  productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  view: text("view"),
  position: integer("position").notNull().default(0),
});

// One row per size, with its stock.
export const variants = pgTable("variants", {
  id: serial("id").primaryKey(),
  productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  size: text("size").notNull(),
  sku: text("sku").notNull().unique(),
  stock: integer("stock").notNull().default(0),
  position: integer("position").notNull().default(0),
}, t => [unique().on(t.productId, t.size)]);

export const collections = pgTable("collections", {
  handle: text("handle").primaryKey(),
  title: text("title").notNull(),
  position: integer("position").notNull().default(0),
});

export const productCollections = pgTable("product_collections", {
  collectionHandle: text("collection_handle").notNull().references(() => collections.handle, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  position: integer("position").notNull().default(0),
}, t => [primaryKey({ columns: [t.collectionHandle, t.productId] })]);

// Discount codes checked on the server. `usedCount` goes up when an order is placed.
export const discountCodes = pgTable("discount_codes", {
  code: text("code").primaryKey(), // stored upper-case
  percentOff: integer("percent_off").notNull(),
  active: boolean("active").notNull().default(true),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  usageLimit: integer("usage_limit"),
  usedCount: integer("used_count").notNull().default(0),
});

// One bag per browser, found by the httpOnly `cart_id` cookie.
export const carts = pgTable("carts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id"), // Neon Auth user (neon_auth.user.id); null for a signed-out shopper
  discountCode: text("discount_code").references(() => discountCodes.code, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index().on(t.userId)]);

// Saved delivery addresses for signed-in customers.
export const addresses = pgTable("addresses", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  line1: text("line1").notNull(),
  city: text("city").notNull(),
  postcode: text("postcode").notNull(),
  country: text("country").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index().on(t.userId)]);

// `bundle` marks pieces added as a full runway look; they get 10% off while the whole look is in the bag.
export const cartItems = pgTable("cart_items", {
  id: serial("id").primaryKey(),
  cartId: uuid("cart_id").notNull().references(() => carts.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  size: text("size").notNull(),
  quantity: integer("quantity").notNull(),
  bundle: boolean("bundle").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [unique().on(t.cartId, t.productId, t.size, t.bundle)]);

// A placed order. Customer and address are copied in, so later account changes don't rewrite history.
// status: awaiting_payment → paid → shipped, or cancelled. payment_method: "cod" (cash on delivery) or "bank" (bank transfer).
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  number: text("number").notNull().unique(), // shown to the customer, e.g. RW-7K3F9Q
  userId: text("user_id"), // Neon Auth user, or null for a guest order
  email: text("email").notNull(),
  name: text("name").notNull(),
  line1: text("line1").notNull(),
  city: text("city").notNull(),
  postcode: text("postcode").notNull(),
  country: text("country").notNull(),
  shippingMethod: text("shipping_method").notNull(), // "standard" | "express"
  paymentMethod: text("payment_method").notNull(),
  status: text("status").notNull().default("awaiting_payment"),
  discountCode: text("discount_code"),
  subtotalCents: integer("subtotal_cents").notNull(),
  discountCents: integer("discount_cents").notNull().default(0),
  shippingCents: integer("shipping_cents").notNull().default(0),
  totalCents: integer("total_cents").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  confirmationSentAt: timestamp("confirmation_sent_at", { withTimezone: true }), // null: the confirmation email hasn't gone out
}, t => [index().on(t.userId), index().on(t.status)]);

// What was bought, at the price paid. product_id is kept as text so an order survives a product being removed.
export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull(),
  name: text("name").notNull(),
  size: text("size").notNull(),
  quantity: integer("quantity").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
  totalCents: integer("total_cents").notNull(), // after any bundle discount
  bundle: boolean("bundle").notNull().default(false),
}, t => [index().on(t.orderId)]);

// Messages from the contact form. emailed_at is set once the store inbox has been sent a copy.
export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  emailedAt: timestamp("emailed_at", { withTimezone: true }),
});

// Newsletter sign-ups (email stored lower-case). synced_at is set once the address is on the Brevo list.
export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  email: text("email").primaryKey(),
  source: text("source").notNull().default("footer"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  syncedAt: timestamp("synced_at", { withTimezone: true }),
});

// Counters for rate limits (src/lib/rate-limit.ts): one row per key per time window. Old rows are cleared as it goes.
export const rateLimits = pgTable("rate_limits", {
  key: text("key").notNull(), // e.g. "sign-in:ip:203.0.113.5"
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull().default(0),
}, t => [primaryKey({ columns: [t.key, t.windowStart] }), index().on(t.windowStart)]);
