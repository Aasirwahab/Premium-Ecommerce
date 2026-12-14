# Premium Ecommerce

A front-end demo of a premium fashion store, built with Next.js. It recreates the interactive storefront from a Shopify demo store, including the hanging clothes rail, the "Try the Look" runway, the shoe orbit and the bags rail. It also has a full product, collection, cart and checkout flow.

> **Status: demo only.** No backend is connected. Products and prices are placeholder data, the bag is saved in the browser, and checkout and accounts do not process real orders or logins.

---

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Running with Docker](#running-with-docker)
- [Project structure](#project-structure)
- [How it works](#how-it-works)
- [Known limitations](#known-limitations)
- [Further documentation](#further-documentation)

---

## Features

| Area | What it does |
|---|---|
| **Hanging rail** (home page) | 15 garments on a curved rail. They swing with physics, turn forward on hover and open a quick view with size selection. |
| **Try the Look** (runway) | Six styled looks in a drag-to-explore carousel. Autoplay is on by default and off for visitors who have "reduce motion" turned on. Pins on each model open the product, and the full look can be added to the bag with a 10% bundle discount. |
| **Shoe orbit** | A seven-position shoe carousel with a mechanical wheel. It supports dragging, arrow keys and Home/End. |
| **Bags rail** | A swinging rail of bags with quick view. |
| **Store pages** | Product, collection, search, cart, checkout, blog, contact and feature pages. |
| **Bag** | Add, remove and change quantities. Try the demo discount code `RUNWAY10` (10% off). The bag is shared across tabs. |
| **Header** | Navigation, search overlay, account panel, bag count and a mobile menu. |
| **Responsive** | Desktop and mobile layouts, tested at 390 px wide. |

## Tech stack

- **Framework:** [Next.js 16](https://nextjs.org) (App Router) with React 19
- **Language:** TypeScript
- **Styling:** Plain CSS files plus Tailwind CSS 4
- **Package manager:** pnpm 10
- **Runtime:** Node.js 20.9 or newer (Docker images use Node 22)

## Getting started

**Prerequisites:** Node.js 20.9+ and pnpm. If you don't have pnpm, run `corepack enable`.

```bash
# 1. Install dependencies
pnpm install

# 2. Start the development server
pnpm dev
```

Open <http://localhost:3000>. The page reloads as you edit files in `src/app/`.

No environment variables are needed.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Starts the development server with live reload. |
| `pnpm build` | Creates the production build. |
| `pnpm start` | Serves the production build (run `pnpm build` first). |
| `pnpm lint` | Checks the code with ESLint. |
| `pnpm exec tsc --noEmit` | Type-checks the project without building it. |

**Before you commit,** run `pnpm lint`, `pnpm exec tsc --noEmit` and `pnpm build`.

## Running with Docker

There are two Dockerfiles:

| File | Image | Notes |
|---|---|---|
| `Dockerfile` | `premium-ecommerce` (~1.2 GB) | Simple single-stage build. |
| `Dockerfile.prod` | `premium-ecommerce:slim` (~330 MB) | Multi-stage build using Next.js standalone output. Recommended. |

```bash
# Build the slim image
docker build -f Dockerfile.prod -t premium-ecommerce:slim .

# Run it on http://localhost:3002
docker run -d --name shop-slim -p 3002:3000 premium-ecommerce:slim
```

> **Note:** A container runs a finished build, so it does **not** show code changes. After editing, rebuild the image and replace the container:
>
> ```bash
> docker build -f Dockerfile.prod -t premium-ecommerce:slim .
> docker rm -f shop-slim
> docker run -d --name shop-slim -p 3002:3000 premium-ecommerce:slim
> ```

## Project structure

```
premium-ecommerce/
├── public/
│   ├── brand/             Brand and feature imagery
│   └── products/          Product images (see GENERATION.md files inside)
├── src/app/
│   ├── page.tsx           Home page: hanging rail + Try the Look runway
│   ├── layout.tsx         Root layout (fonts + site shell)
│   ├── store-data.ts      Product catalog, prices and sizes
│   ├── runway-data.ts     The six runway looks and their products
│   ├── site-content.ts    Page and blog text
│   ├── bag-store.ts       Shopping bag state (saved in localStorage)
│   ├── *.tsx              Shared components (header, rails, product views…)
│   ├── *.css              Styles: globals, home sections, shop, mobile, shoe orbit
│   ├── products/[handle]/     Product page
│   ├── collections/[handle]/  Collection page
│   ├── cart/  checkout/  search/
│   ├── blogs/news/        Blog list and posts
│   └── pages/             Feature and content pages (runway, shoe-atelier, contact…)
├── Dockerfile             Simple image
├── Dockerfile.prod        Slim production image
├── next.config.ts         Next.js settings
└── RESEARCH.md            Notes from studying the reference store
```

## How it works

- **Product data** lives in TypeScript files (`store-data.ts`, `runway-data.ts`, `site-content.ts`), not in a database. To add or change a product, edit `store-data.ts`.
- **The bag** is stored in the browser's `localStorage`, so it survives a page reload and stays in sync across tabs. In private browsing it falls back to memory. The bag lives in `bag-store.ts`.
- **Images** are stored locally in `public/products/`. Some are AI-generated illustrations, not real supplier photos. The prompts are recorded in `public/products/GENERATION.md` and `BAGS-GENERATION.md`.
- **Docker builds** set `DOCKER_BUILD=1`, which turns on Next.js `standalone` output (see `next.config.ts`). Local and Vercel builds are not affected.

## Known limitations

- No real checkout, payments or accounts. These need a backend, such as the Shopify Storefront API.
- Products and prices are placeholders, not real inventory.
- Garments with no verified back image can't be flipped front to back on the rail.
- The mobile layout is adapted from desktop. It is not a pixel-exact copy of the reference store's mobile site.

## Further documentation

| File | What's in it |
|---|---|
| [`RESEARCH.md`](RESEARCH.md) | What was observed on the reference store, the design decisions made and what was tested. |
| [`public/products/GENERATION.md`](public/products/GENERATION.md) | How the garment images were generated. |
| [`public/products/BAGS-GENERATION.md`](public/products/BAGS-GENERATION.md) | How the bag images were generated. |
| [`AGENTS.md`](AGENTS.md) | Notes for AI coding assistants working on this repo. |
