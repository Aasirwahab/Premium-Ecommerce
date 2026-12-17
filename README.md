# Premium Ecommerce

A front-end demo of a premium fashion store, built with Next.js. It recreates the interactive storefront from a Shopify demo store, including the hanging clothes rail, the "Try the Look" runway, the shoe orbit and the bags rail. It also has a full product, collection, cart and checkout flow.

> **Status: in progress.** Products, prices, stock, the bag, customer accounts and orders are stored in a Neon Postgres database. Checkout takes real orders paid by cash on delivery or bank transfer; there is no card payment yet. Products and prices are placeholder data.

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
| **Bag** | Add, remove and change quantities. Prices, stock and discount codes are checked on the server. Try the code `RUNWAY10` (10% off). The bag is shared across tabs. |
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

# 2. Add the database connection (see below), then create the tables and load the products
pnpm db:migrate
pnpm db:seed

# 3. Start the development server
pnpm dev
```

Open <http://localhost:3000>. The page reloads as you edit files in `src/app/`.

### Database

Products, bags and accounts are stored in Neon Postgres (project `premium-ecommerce`) and read with Drizzle. Accounts use Neon Auth, which keeps users and sessions in the `neon_auth` schema of the same database. Create a `.env.local` file (it is git-ignored) with the values for the `dev` branch from the Neon console:

```bash
DATABASE_URL="postgresql://…"
NEON_AUTH_BASE_URL="https://…neonauth…/store/auth"   # Neon console → Auth
NEON_AUTH_COOKIE_SECRET="…"   # any random string of 32+ characters
```

The build needs `NEON_AUTH_COOKIE_SECRET` too, not only the running site.

To offer bank transfer at checkout, also add your bank details (shown to the customer after they order). Without it, checkout offers cash on delivery only. The checkout page reads it when the site is built, so rebuild or redeploy after changing it:

```bash
BANK_TRANSFER_DETAILS="Account name: …
Bank: …
Account number: …"
```

### Email (Brevo)

Order confirmations, new-order and contact-form emails to the store, and newsletter sign-ups go through [Brevo](https://www.brevo.com). Without these settings the store still works: orders, messages and sign-ups are saved, and the server log says the email was skipped.

```bash
BREVO_API_KEY="…"                # Brevo → SMTP & API → API keys
MAIL_FROM_EMAIL="orders@…"       # a sender verified in Brevo → Senders
MAIL_FROM_NAME="The Runway"      # optional
STORE_INBOX_EMAIL="you@…"        # where new orders and contact messages go
BREVO_NEWSLETTER_LIST_ID="2"     # optional: Brevo list for newsletter sign-ups
```

To keep emails out of spam, authenticate your domain in Brevo (Senders, domains → add the DNS records it shows).

Use the `dev` branch for local work and the `main` branch only for production. The table definitions are in `src/db/schema.ts`. After changing them, run `pnpm db:generate` and then `pnpm db:migrate`.

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Starts the development server with live reload. |
| `pnpm build` | Creates the production build. |
| `pnpm start` | Serves the production build (run `pnpm build` first). |
| `pnpm lint` | Checks the code with ESLint. |
| `pnpm exec tsc --noEmit` | Type-checks the project without building it. |
| `pnpm db:generate` | Writes a new migration in `drizzle/` from changes to `src/db/schema.ts`. |
| `pnpm db:migrate` | Applies pending migrations to the database in `DATABASE_URL`. |
| `pnpm db:seed` | Loads the products from `store-data.ts` and `runway-data.ts`. Safe to run again; stock is kept. |
| `pnpm db:studio` | Opens Drizzle Studio to browse and edit the data. |
| `pnpm test` | Runs the automated tests (bag pricing, stock, orders, order admin, redirects, rate limits) against the Neon `test` branch in `.env.test`. |

**Before you commit,** run `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm test` and `pnpm build`.

### Tests

The tests create and delete real rows, so they run against their own Neon branch, never `dev` or `main`. Create `.env.test` (git-ignored) with that branch's connection string; the suite refuses to start without `TEST_DATABASE_BRANCH=test`:

```bash
DATABASE_URL="postgresql://…"            # a throwaway Neon branch, e.g. "test"
TEST_DATABASE_BRANCH="test"
NEON_AUTH_BASE_URL="https://unused-in-tests.invalid"
NEON_AUTH_COOKIE_SECRET="…"              # any random 32+ characters
```

After adding a migration, run it on the test branch too with `pnpm db:migrate:test`, or reset the branch from `dev` in the Neon console.

### Preview deployments

To give every Vercel preview deployment its own copy of the database, install the **Neon** integration in Vercel (Vercel dashboard → Integrations → Neon → connect this project and turn on preview branches). Each preview then gets a Neon branch from `main` and its own `DATABASE_URL`. New migrations still need to run on that branch, for example by setting the Vercel build command to `pnpm db:migrate && pnpm build` for previews.

## Running with Docker

There are two Dockerfiles:

| File | Image | Notes |
|---|---|---|
| `Dockerfile` | `premium-ecommerce` (~1.2 GB) | Simple single-stage build. |
| `Dockerfile.prod` | `premium-ecommerce:slim` (~330 MB) | Multi-stage build using Next.js standalone output. Recommended. |

The build reads products from the database and checks the Neon Auth cookie secret, so it needs `DATABASE_URL` and `NEON_AUTH_COOKIE_SECRET` as build secrets (they are not saved in the image). The running container needs all three settings from `.env.local`:

```bash
# Build the slim image (DATABASE_URL and NEON_AUTH_COOKIE_SECRET must be set in your shell)
docker build -f Dockerfile.prod --secret id=database_url,env=DATABASE_URL --secret id=neon_auth_cookie_secret,env=NEON_AUTH_COOKIE_SECRET -t premium-ecommerce:slim .

# Run it on http://localhost:3002
docker run -d --name shop-slim --env-file .env.local -p 3002:3000 premium-ecommerce:slim
```

> **Note:** A container runs a finished build, so it does **not** show code changes. After editing, rebuild the image and replace the container:
>
> ```bash
> docker build -f Dockerfile.prod --secret id=database_url,env=DATABASE_URL --secret id=neon_auth_cookie_secret,env=NEON_AUTH_COOKIE_SECRET -t premium-ecommerce:slim .
> docker rm -f shop-slim
> docker run -d --name shop-slim --env-file .env.local -p 3002:3000 premium-ecommerce:slim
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
│   ├── bag-store.ts       Shopping bag state in the browser (bag-actions.ts saves it on the server)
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

- **Product data** (names, prices, sizes, stock, collections) comes from the database through `src/lib/catalog.ts`, cached for an hour and tagged `products`. The root layout passes it to the browser sections through `catalog-context.tsx`. `store-data.ts` and `runway-data.ts` are now only the seed for the database, plus the artwork (images, sprites) for the home page sections. To change a price or a name, change it in the database.
- **The bag** is stored in the database, found by an httpOnly `cart_id` cookie that lasts 60 days. The server actions in `bag-actions.ts` check every change and price the bag from the database (`src/lib/bag.ts`): quantities are capped at stock, and the 10% bundle price only applies while a whole runway look is in the bag. `bag-store.ts` keeps the latest copy in the browser and tells other open tabs to reload it.
- **Accounts** use Neon Auth (`src/lib/auth.ts`) through server actions in `src/app/account/actions.ts`: sign up, sign in, sign out and password reset by emailed code. `/account` shows saved addresses and redirects to sign-in when signed out. On sign-in, a guest bag joins the customer's own bag, and a signed-in customer gets their bag back on any device. Signing out leaves the bag with the account.
- **Orders** need a signed-in account: `/checkout` sends signed-out shoppers to sign-in (their bag comes with them), the order action refuses them too, and every order uses the account's email. Orders are placed by `src/app/checkout/actions.ts` and `src/lib/orders.ts` in one database transaction: it takes the stock (only if enough is left), uses up the discount code (only if it is still valid), saves the order with a copy of each item and its price, and empties the bag. If any step fails, nothing changes and the customer sees why. New orders start as `awaiting_payment`.
- **Emails and forms** (`src/lib/email.ts`, `src/lib/order-emails.ts`, `src/app/form-actions.ts`): after an order is saved, the customer gets a confirmation with payment instructions and the store inbox gets a copy. The contact form saves each message and emails it to the store with Reply-To set to the customer. Newsletter sign-ups are saved and added to the Brevo list. Both forms have a hidden field that catches spam bots. Email problems never block an order.
- **Admin** (`/admin`, `src/lib/admin.ts`, `src/lib/order-admin.ts`): orders by status with Mark paid, Mark shipped and Cancel; stock for every size; discount codes (add, change, turn on and off). Only users whose Neon Auth role is `admin` get in: signed-out visitors are sent to sign-in, other users get a 404, and every admin action checks the role again on the server. Status changes run in a transaction that only applies once, email the customer, and on cancel put the stock back and return the discount-code use. To make yourself an admin, sign up on the site, then run in the Neon SQL editor: `update neon_auth."user" set role = 'admin' where email = 'you@example.com';`
- **Protection:** sign-in, sign-up, password reset, the contact form, newsletter and placing orders are rate-limited per IP address (and per email for sign-in and resets), with counters in the `rate_limits` table (`src/lib/rate-limit.ts`; IPs and emails are stored only as hashes). Every page sends basic security headers (`next.config.ts`).
- **Images** are stored locally in `public/products/`. Some are AI-generated illustrations, not real supplier photos. The prompts are recorded in `public/products/GENERATION.md` and `BAGS-GENERATION.md`.
- **Docker builds** set `DOCKER_BUILD=1`, which turns on Next.js `standalone` output (see `next.config.ts`). Local and Vercel builds are not affected.

## Known limitations

- No card payments yet: orders are paid by cash on delivery or bank transfer, and you mark them paid in `/admin`.
- A confirmation that fails to send is not retried automatically. `/admin` flags those orders and has a "Resend confirmation" button.
- Product names, prices and photos are still changed in the database (`pnpm db:studio`), not in `/admin`.
- Account emails (password reset codes) come from Neon's shared sender, which is for development. Production needs your own email sender set up in Neon Auth.
- Old bags saved in the browser by the previous version are not carried over.
- Products, prices and stock (25 per size) are placeholders, not real inventory.
- Garments with no verified back image can't be flipped front to back on the rail.
- The mobile layout is adapted from desktop. It is not a pixel-exact copy of the reference store's mobile site.

## Further documentation

| File | What's in it |
|---|---|
| [`RESEARCH.md`](RESEARCH.md) | What was observed on the reference store, the design decisions made and what was tested. |
| [`public/products/GENERATION.md`](public/products/GENERATION.md) | How the garment images were generated. |
| [`public/products/BAGS-GENERATION.md`](public/products/BAGS-GENERATION.md) | How the bag images were generated. |
| [`AGENTS.md`](AGENTS.md) | Notes for AI coding assistants working on this repo. |
