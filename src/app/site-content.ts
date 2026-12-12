import { policies } from "./store-data";

// Text for the footer's information pages and the News journal (demo store copy).
export type InfoPage = { title: string; intro: string; sections: { heading: string; body: string[] }[]; sizeGuide?: boolean };

export const infoPages: Record<string, InfoPage> = {
  about: {
    title: "About The Runway",
    intro: "We make things that work better and last longer. The Runway brings heavyweight streetwear and everyday sneakers together, styled head to toe.",
    sections: [
      { heading: "What we make", body: ["Oversized fleece, clean tees and tailored layers, cut from heavyweight fabrics and built to be worn for years.", "Every piece is photographed front, side and back so you can see exactly what you're getting."] },
      { heading: "How we design", body: ["Clean design and honest materials. Fewer pieces, made better — each one has to earn its place on the rail."] },
    ],
  },
  shipping: {
    title: "Shipping",
    intro: policies.shipping,
    sections: [
      { heading: "Delivery options", body: ["Standard delivery: 3–5 working days, free.", "Express delivery: 1–2 working days, $15.00."] },
      { heading: "Tracking", body: ["Once your order ships you'll get an email with a tracking link."] },
    ],
  },
  returns: {
    title: "Returns",
    intro: policies.returns,
    sections: [
      { heading: "30-day returns", body: ["Send back unworn pieces with their tags within 30 days of delivery for a refund to your original payment method.", "Shoes must be returned in their original box."] },
      { heading: "Exchanges", body: ["Need a different size? Start a return and place a new order — it's the fastest way to get the right fit."] },
    ],
  },
  "size-guide": {
    title: "Size guide",
    intro: "Our clothing is cut oversized. If you prefer a closer fit, size down. Shoes are listed in EU sizes.",
    sections: [{ heading: "How to measure", body: ["Chest: measure around the fullest part of your chest, under the arms.", "Foot length: stand on paper, mark heel and longest toe, and measure the distance."] }],
    sizeGuide: true,
  },
  careers: {
    title: "Careers",
    intro: "We're a small team that cares about product, photography and craft.",
    sections: [{ heading: "Open roles", body: ["There are no open roles right now. If you'd like to work with us in the future, send a short note through the contact page."] }],
  },
  stores: {
    title: "Stores",
    intro: "The Runway is online-only for now, so every piece is available here, any time.",
    sections: [{ heading: "Pop-ups", body: ["We'll announce pop-up events in the News journal first."] }],
  },
  privacy: {
    title: "Privacy policy",
    intro: "This demo store doesn't collect or send personal data.",
    sections: [
      { heading: "Your bag", body: ["Items you add to your bag are saved only in your own browser's storage on this device, so your bag is still there when you come back."] },
      { heading: "Forms", body: ["The contact, newsletter and checkout forms are demonstrations: nothing you type is sent to a server."] },
    ],
  },
  terms: {
    title: "Terms of service",
    intro: "This website is a demonstration storefront.",
    sections: [{ heading: "Orders", body: ["Orders placed here are not real: no payment is taken and nothing is shipped.", "Prices and availability shown are for demonstration only."] }],
  },
};

export type Post = { slug: string; title: string; date: string; image: string; excerpt: string; body: string[] };
export const posts: Post[] = [
  {
    slug: "six-looks-styled-head-to-toe",
    title: "Six looks, styled head to toe",
    date: "2026-11-28",
    image: "2610071516592552.webp",
    excerpt: "Inside the Runway: how we built six complete outfits from a handful of heavyweight pieces.",
    body: ["Every look on the Runway starts with one heavyweight layer — a hoodie, a sweatshirt or a blazer — and builds out from there.", "Wide-leg denim keeps the proportions relaxed, and a clean sneaker finishes it. Tap a pin on any look to shop the exact pieces."],
  },
  {
    slug: "a-place-for-every-pair",
    title: "A place for every pair",
    date: "2026-11-14",
    image: "4.png",
    excerpt: "The Shoe Atelier wall puts seventeen pairs side by side. Here's how to find yours.",
    body: ["We built the Shoe Atelier so you can see every pair at once, on its own shelf.", "Switch between four, six or eight pairs a row, shuffle the wall, and pick a pair to choose your size."],
  },
  {
    slug: "made-to-last",
    title: "Made to last",
    date: "2026-10-30",
    image: "2610071514560224.webp",
    excerpt: "Heavyweight fleece, oversized cuts and why we photograph every piece front, side and back.",
    body: ["Heavyweight fleece holds its shape wash after wash, and an oversized cut keeps it easy to layer.", "We hang every piece on the rail and photograph it from the front, the side and the back, so there are no surprises."],
  },
];
export const postBySlug = (slug: string) => posts.find(post => post.slug === slug);
