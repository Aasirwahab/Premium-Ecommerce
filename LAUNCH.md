# Launch checklist

What is done, and what is left to put the store online. No secret values are written here: secrets go straight into Vercel.

## Done

- **Production database** — Neon project `premium-ecommerce`, branch `main` (`br-morning-tree-bi5ckino`, database `store`): all migrations applied, 31 products, 151 sizes, 3 collections and the `RUNWAY10` code loaded. No test data.
- **Production accounts** — Neon Auth is on for `main` (email and password, emails named "The Runway").
  Auth URL: `https://ep-proud-truth-biro0ccv.neonauth.c-5.ap-southeast-1.aws.neon.tech/store/auth`
- **Email** — Brevo works (order confirmations, store copies, contact form, status emails, newsletter list 5), tested on `dev`.
- **Other branches** — `dev` for local work, `test` for `pnpm test`.

## 1. Replace the borrowed branding (before any public URL)

The site still shows the Nike name and logo, and many product photos load from the reference store's Shopify CDN (`nike-makknzjs.myshopify.com`). You can't sell under another company's brand or use its photos, so this comes first:

- [ ] Choose your store's name and get a logo (SVG or PNG).
- [ ] Get your own product photos, then replace the images and update the products in the database.
- [ ] Then the code changes (logo, "NIKE" labels, "Nike Orbit" page name, image links) can be made.

## 2. Put the code on GitHub

- [ ] Commit all the work so far and push it to `github.com/Aasirwahab/Premium-Ecommerce` (Vercel deploys from GitHub).

## 3. Create the Vercel project

- [ ] Vercel → **Add New… → Project** → import `Aasirwahab/Premium-Ecommerce`. Framework: Next.js (pnpm is detected).
- [ ] Before the first deploy, add the environment variables below (Project → Settings → Environment Variables).

### Production environment variables

| Name | Value | Secret |
|---|---|---|
| `DATABASE_URL` | Neon console → `premium-ecommerce` → branch **main** → Connect → pooled connection string | Yes |
| `NEON_AUTH_BASE_URL` | `https://ep-proud-truth-biro0ccv.neonauth.c-5.ap-southeast-1.aws.neon.tech/store/auth` | No |
| `NEON_AUTH_COOKIE_SECRET` | A **new** random value, not the one in `.env.local`. Generate one in PowerShell: `[Convert]::ToBase64String((1..32 \| % { Get-Random -Max 256 }))` | Yes |
| `BREVO_API_KEY` | Your Brevo key (the same one as in `.env.local` is fine) | Yes |
| `MAIL_FROM_EMAIL` | Your verified Brevo sender | No |
| `MAIL_FROM_NAME` | Your store's name | No |
| `STORE_INBOX_EMAIL` | Where new orders and contact messages go | No |
| `BREVO_NEWSLETTER_LIST_ID` | `5` | No |
| `BANK_TRANSFER_DETAILS` | Optional; your bank details on separate lines. Without it, checkout offers cash on delivery only | No |

`NEON_AUTH_COOKIE_SECRET` and `DATABASE_URL` are needed at build time too; Vercel provides them to the build automatically.

### Preview environment variables

Use the `dev` branch values from `.env.local` for Preview, or install the Neon integration in Vercel to give every preview its own database branch (see README → Preview deployments).

## 4. After the first deploy

- [ ] Tell Claude the site's address (for example `your-store.vercel.app` or your own domain), to add it to Neon Auth's trusted domains for `main`.
- [ ] Sign up on the live site, then make that account an admin on `main` (Neon SQL editor, branch **main**):
  `update neon_auth."user" set role = 'admin' where email = 'you@example.com';`
- [ ] Place one test order with your email, check the emails arrive, then cancel it in `/admin`.

## 5. Email for real customers

- [ ] Brevo → Senders, domains → **Domains**: add your own domain and the DNS records Brevo shows, then send from an address on it (for example `orders@your-domain`). Sending "from" Gmail works for testing but is less reliable.
- [ ] Neon console → branch **main** → Auth → Email: switch from Neon's shared sender to your own SMTP (Brevo → SMTP & API → SMTP gives the server, login and key). The shared sender is for development only and handles password-reset codes.

## 6. Nice to have

- [ ] Delete or change the `RUNWAY10` demo code in `/admin` → Discount codes.
- [ ] Set real stock levels in `/admin` → Stock (everything starts at 25).
