import { cdn, type ProductId } from "./runway-data";

// The nine real products of the reference store (front-end demo data, no Shopify connection).
export type StoreProduct = {
  handle: string;
  title: string;
  price: number;
  type: "Clothing" | "Shoes";
  sizes: string[];
  sizeLabel: string;
  // Clothing: front, side, back. Shoes: main shot first.
  images: string[];
  views?: { front: string; side: string; back: string };
  collections: string[];
  catalogId: ProductId; // id used by the bag and the existing sections
  description: string[];
};

const clothing = ["S", "M", "L", "XL"], footwear = ["40", "41", "42", "43", "44", "45", "46"];
const garment = (front: string, side: string, back: string) => ({ images: [front, side, back], views: { front, side, back } });
const fleece = (name: string) => [
  `Elevate your wardrobe with our premium ${name} — a modern essential cut for everyday wear. From the studio to a night out, it delivers clean, easy style.`,
  "Relaxed, oversized fit for a modern silhouette",
  "Heavyweight fabric with a soft brushed interior",
  "Available in sizes S, M, L and XL",
  "Easy to dress up or down",
];
const sneaker = (name: string) => [
  `The ${name} pairs a cushioned midsole with a grippy rubber outsole, built to move from court to street.`,
  "Responsive cushioning for all-day comfort",
  "Durable leather and textile upper",
  "Rubber outsole with multi-directional traction",
  "EU sizes 40–46",
];

export const products: StoreProduct[] = [
  { handle: "hoodie-black", title: "Hoodie Black", price: 199, type: "Clothing", sizes: clothing, sizeLabel: "Size", ...garment("2610071101472773.webp", "2610071101516777.webp", "2610071101430110.webp"), collections: ["men"], catalogId: "blackHoodie", description: fleece("Hoodie Black") },
  { handle: "sweatshirt-plus", title: "Sweatshirt Plus", price: 199, type: "Clothing", sizes: clothing, sizeLabel: "Size", ...garment("2610071516592552.webp", "2610071517049148.webp", "2610071517017451.webp"), collections: ["men"], catalogId: "sweatshirtPlus", description: fleece("Sweatshirt Plus") },
  { handle: "hoodie", title: "Hoodie", price: 199, type: "Clothing", sizes: clothing, sizeLabel: "Size", ...garment("2610071514403809.webp", "2610071514447647.webp", "2610071514388245.webp"), collections: ["men"], catalogId: "hoodie", description: fleece("Hoodie") },
  { handle: "tshirt", title: "Tshirt", price: 199, type: "Clothing", sizes: clothing, sizeLabel: "Size", ...garment("2610071515314737.webp", "2610071516549024.webp", "2610071515554298.webp"), collections: ["men"], catalogId: "tshirt", description: fleece("Tshirt") },
  { handle: "sweatshirt", title: "Sweatshirt", price: 199, type: "Clothing", sizes: clothing, sizeLabel: "Size", ...garment("2610071517318112.webp", "2610071517384792.webp", "2610071517292954.webp"), collections: ["men"], catalogId: "sweatshirt", description: fleece("Sweatshirt") },
  { handle: "blazzer", title: "Blazzer", price: 199, type: "Clothing", sizes: clothing, sizeLabel: "Size", ...garment("2610071514560224.webp", "2610071515248388.webp", "2610071514492742.webp"), collections: ["men"], catalogId: "blazer", description: [
    "Elevate your wardrobe with our premium Blazzer — a modern essential crafted for the discerning man. Whether you're heading to the office or a night out, this versatile blazer delivers sharp, sophisticated style effortlessly.",
    "Tailored fit for a clean, polished silhouette",
    "Premium fabric with a comfortable stretch",
    "Available in sizes S, M, L and XL",
    "Versatile design — dress it up or down with ease",
  ] },
  { handle: "luka-5", title: "Luka 5", price: 149, type: "Shoes", sizes: footwear, sizeLabel: "Shoe size", images: ["4.png", "2.png", "7.png", "8.png"], collections: ["shoes"], catalogId: "luka", description: sneaker("Luka 5") },
  { handle: "air-jordan-12-retro", title: "Air Jordan 12 Retro", price: 149, type: "Shoes", sizes: footwear, sizeLabel: "Shoe size", images: ["2.png", "7.png", "8.png", "9.png"], collections: ["shoes"], catalogId: "jordan", description: sneaker("Air Jordan 12 Retro") },
  { handle: "tatum-5-orbit", title: "Tatum 5 Orbit", price: 149, type: "Shoes", sizes: footwear, sizeLabel: "Shoe size", images: ["1.png", "7.png", "8.png", "9.png"], collections: ["shoes"], catalogId: "orbit", description: sneaker("Tatum 5 Orbit") },
];

export const collections: Record<string, { title: string; handles: string[] }> = {
  all: { title: "Products", handles: products.map(p => p.handle) },
  men: { title: "Men", handles: products.filter(p => p.collections.includes("men")).map(p => p.handle) },
  shoes: { title: "Shoes", handles: products.filter(p => p.collections.includes("shoes")).map(p => p.handle) },
};

export const productByHandle = (handle: string) => products.find(p => p.handle === handle);
export const productByCatalogId = (id: ProductId) => products.find(p => p.catalogId === id);
// Shoe names elsewhere on the site (orbit, atelier) resolve to a product page by title.
export const productByTitle = (title: string) => products.find(p => p.title.toLowerCase() === title.toLowerCase());
export const imageUrl = (file: string, width = 900) => file.startsWith("/") ? file : cdn + file + "?width=" + width;

export const policies = {
  returns: "Our goal is for every customer to be totally satisfied with their purchase. If this isn't the case, let us know and we'll do our best to work with you to make it right.",
  shipping: "We will work quickly to ship your order as soon as possible. Once your order has shipped, you will receive an email with further information. Delivery times vary depending on your location.",
  manufacturing: "Our products are manufactured both locally and globally. We carefully select our manufacturing partners to ensure our products are high quality and a fair value.",
};
