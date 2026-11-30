<div align="center">

# BELLO BEAUTY

**Wigs · extensions · haircare · accessories — a self-checkout storefront with order tracking and a role-based back office.**

Next.js 15 · TypeScript · Tailwind v4 · Server Actions · Vercel

</div>

---

## What this is

A working demo boutique for Bello Beauty, Nairobi, built around one requirement:
**people should be able to order in under two minutes, and track the order
afterwards without phoning anyone.**

- **No account needed to buy.** The basket lives in a cookie; checkout asks for a
  name, a phone number and an address. Three steps, one screen.
- **Every order gets a tracking code** (`BB-7F3Q2A`). Anyone with the code can
  follow the parcel from *awaiting payment* to *delivered*.
- **A back office with real roles.** Owner, manager, sales, fulfilment and rider
  each see exactly what their job needs — enforced server-side, not hidden in the UI.
- **The shop owner manages their own photos.** Upload product images from the
  console; until then, every product renders generated studio art, so the
  catalogue is never broken.

## Modules

| Module | What it covers | Where |
|---|---|---|
| Catalogue | 4 shelves (wigs, extensions, haircare, hair accessories), 19 products, 40+ variants with per-family option axes; wigs are cut three ways — headband, closure, frontal | `src/lib/repo/catalog.ts` |
| Storefront | Home, category pages, wig types, search, facets, product detail, variant picker | `src/app/(shop)` |
| Cart & self-checkout | Cookie basket, coupons, delivery zones, M-Pesa / card / pay-on-delivery | `src/lib/cart.ts`, `src/lib/actions/checkout.ts` |
| Orders & tracking | Lifecycle state machine, event timeline, public tracking page | `src/lib/repo/orders.ts` |
| Catalogue management | Add products, add or retire sizes/colours, edit details and prices, delete or archive | `src/app/admin/products` |
| Inventory | Reserve-on-order, commit-on-payment, release-on-cancel, append-only stock ledger | `src/lib/repo/admin.ts` |
| Fulfilment | Packing queue, rider assignment, rider run sheet | `src/app/admin/orders`, `src/app/admin/deliveries` |
| Media | Photo URLs on the product record, browser-direct upload to Vercel Blob (no 1MB Server Action ceiling), photos filed by colour, hero selection, generated fallback art; brand assets in `public/brand` | `src/lib/media.ts` |
| Identity & RBAC | 6 roles, 18 permissions, signed session cookie, guards that read the live account so a role change bites at once; staff added and edited, passwords set and changed, in the console | `src/lib/auth`, `src/app/admin/staff` |
| Analytics | 30-day revenue, AOV, top sellers, low stock, pipeline counts | `src/lib/repo/admin.ts` |
| Audit | Append-only log of every state change, with actor | `src/app/admin/audit` |

## Try it

```bash
npm install
npm run dev
```

### Demo accounts

Password for all of them: **`bello2026`**

| Email | Role | What they see |
|---|---|---|
| `owner@bellobeauty.co.ke` | Owner | Everything, including staff and settings |
| `manager@bellobeauty.co.ke` | Manager | Orders, catalogue, stock, discounts, reports |
| `sales@bellobeauty.co.ke` | Sales | Orders and customers, read-only catalogue |
| `store@bellobeauty.co.ke` | Fulfilment | Packing queue, stock adjustments, rider handover |
| `rider@bellobeauty.co.ke` | Rider | Only their own deliveries |

Shoppers never sign in. To see the customer side, just add something to the
basket and check out.

### A two-minute walkthrough

1. Add a frontal wig to the basket, apply coupon `KARIBU10`, check out with M-Pesa.
2. On the confirmation screen press **Simulate payment** — this stands in for the
   M-Pesa STK callback. The order flips to *Confirmed* and stock is committed.
3. Sign in as `store@bellobeauty.co.ke` → **Orders** → open the order → mark it **Packed**,
   assign a rider, mark it **Out for delivery**.
4. Go back to `/order/<code>` as the customer: the timeline has moved.
5. Sign in as `rider@bellobeauty.co.ke` — they see only that delivery, nothing else.

### Running the shop day to day

As owner or manager: **Products → Add a product** creates it with its first size and
opening stock, then the product page is where you upload photos, add the remaining
sizes or colours, reprice, receive stock (`+5`) or write off damage (`-2`).

Photos upload from the browser straight to the blob store, so you can send up a
whole set at once and each one may be up to 10MB. Where a product has a colour
(or shade, or texture), each photo can be filed under the one it shows: the
shopper then pages through the gallery colour by colour, and picking a colour
moves the photos — and the photos move the picker — to a combination that is
actually in stock.

Everyone with a login can change their own name, email and password under **Your
account**. An owner adds staff, edits anyone's name, email or role, and sets a
new password for someone who is locked out, under **Staff & roles**.

Removing is deliberately two-speed, because deleting a product that has been sold
would corrupt past orders:

| Situation | What happens |
|---|---|
| Option or product never ordered | Deleted outright |
| Option or product with sales history | Retired/archived — hidden from the shop, kept in the console and in past orders |
| Last remaining option of a product | Refused — hide the whole product instead |
| Stock held for an unpaid order | Refused until that order is paid or cancelled |

## Documentation

| Document | Contents |
|---|---|
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | System design, request flow, persistence seam, payments, media, scaling path |
| [`docs/DATA-MODEL.md`](docs/DATA-MODEL.md) | Entity relationships, invariants, stock semantics |
| [`docs/RBAC.md`](docs/RBAC.md) | Roles, the permission matrix, how guards are enforced |
| [`db/schema.sql`](db/schema.sql) | Production PostgreSQL DDL — the target for the data-layer swap |
| [`docs/PHOTO-CREDITS.md`](docs/PHOTO-CREDITS.md) | Where the demo photography comes from and how photos reach a product |

## Environment

Every variable is optional; the app boots without any of them. See `.env.example`.

| Variable | Effect when set |
|---|---|
| `AUTH_SECRET` | Signs staff session cookies (set this in production) |
| `BLOB_READ_WRITE_TOKEN` | Turns on durable storage + product image uploads (added automatically by Vercel when you connect a Blob store) |

## CI/CD

- **CI** — `.github/workflows/ci.yml` runs typecheck, production build and an HTTP
  smoke test of the main routes on every push and pull request.
- **CD** — the Vercel project is connected to this repository: every push to the
  development branch gets a preview URL, and `main` deploys to production.
