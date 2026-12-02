# SM Foods — MERN food ordering platform

A complete food ordering system for **SM Foods** with four parts:

```
client/       React storefront (home, menu, food detail, cart, checkout, account, tracking)
admin/        React owner panel (orders, food, customers, restaurants, riders, coupons, payments, reports)
delivery/     React rider panel (available deliveries, active jobs, earnings)
server/       Express + Mongoose API, Razorpay payments, role-based auth
```

Built with MongoDB, Express, React and Node (MERN). The menu and prices come from
the SM Foods presentation: fried rice and noodles, Indian breads, north Indian
gravies, and grill / tandoori / BBQ chicken.

## Run it

```bash
npm install
cp .env.example .env     # optional, see below
npm run dev
```

| Surface | URL |
| --- | --- |
| Storefront | <http://127.0.0.1:5173> |
| Owner panel | <http://127.0.0.1:5174> |
| Rider panel | <http://127.0.0.1:5175> |
| API | <http://127.0.0.1:3000/api/menu> |

`npm run dev` starts the API plus the three Vite dev servers, all proxying `/api`
to Express. Each app has its own Vite cache directory, so they can run together.

Production:

```bash
npm run build
npm start          # :3000 serves /, /admin and /delivery from dist/
```

### Dish images

Every dish has its own picture in `client/public/images/dishes/`, with the food
name printed on it, so no two dishes share an image. After adding or renaming
dishes in `server/seed.js`, regenerate them:

```bash
npm run images:dishes
```

## Storefront pages

- **Home** — hero search + location, categories, popular dishes (recommended /
  best selling / new / special), popular restaurants, live coupons, testimonials,
  newsletter.
- **Food menu** — category, veg/non-veg, price and rating filters plus sorting.
- **Food detail** (`/food/:id`) — large image, rating, sizes, add-ons, spice
  level, quantity, special instructions, reviews and related dishes.
- **Restaurants** — outlet search, rating / fee / open-now filters, load more.
- **Offers** — copyable coupon codes and the first-order promo.
- **Cart** and **checkout** — quantity editing, coupon, saved addresses, delivery
  slots, instructions, Razorpay (UPI / card / net banking) or cash on delivery.
- **Auth** — customer signup and login with hashed passwords and 8-hour sessions.
- **Account** — profile, order history, saved addresses, wishlist, coupons and
  password change.
- **Track order** — order number lookup, 6-step timeline, rider details, cancel
  before the kitchen starts, auto-refresh every 20 seconds.
- **About, Contact, Privacy, Terms, Refund** pages.

Cart, coupon and location state survive reloads via `localStorage`.

## Accounts

| Role | Where | Credentials |
| --- | --- | --- |
| Owner / admin | `/admin` | `admin@smfoods.in` / `smfoods@2026` |
| Rider | `/delivery` | `ravi@smfoods.in` or `anil@smfoods.in` / `rider@2026` |
| Customer | `/signup` | create any account |

Override the admin login with `ADMIN_EMAIL` / `ADMIN_PASSWORD`, and the token
secret with `APP_SECRET` (falls back to `ADMIN_SECRET`) in `.env`. Tokens are
HMAC-signed and role-scoped (`admin`, `customer`, `partner`), so a customer token
cannot open `/api/admin/*` or the rider API.

## Owner panel

- **Dashboard** — total orders, revenue, average order, pending/completed,
  customers, dishes, 7-day revenue chart, top sellers, recent orders.
- **Orders** — search, status pipeline (placed → confirmed → preparing → ready →
  out for delivery → delivered / cancelled), payment status, rider assignment.
- **Food & categories** — dish CRUD with price, discount, badge, veg flag,
  availability and image; category CRUD.
- **Customers** — order counts, lifetime spend, block / unblock.
- **Restaurants** — outlet CRUD, delivery fee, open/closed toggle.
- **Delivery partners** — rider accounts, workload, availability.
- **Offers & coupons** — create percent or flat coupons with minimum order, cap,
  expiry and active toggle.
- **Payments** — collected, refunded, pending, online/COD split, transactions.
- **Reports** — 7/30/90-day revenue, tax, discounts and day-by-day table.
- **Settings** — kitchen open/closed, delivery fee, free-delivery threshold, GST,
  minimum order, outlet, contact details, About text.

## Rider panel

Rider signs in, sets available / off duty, sees the pool of confirmed and
preparing delivery orders, accepts one, marks it picked up (moves the order to
*out for delivery*), then delivered (cash on delivery is collected at that
point). History shows completed jobs and estimated earnings.

## Payment gateway (Razorpay)

Add test or live keys to `.env` and restart:

```
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxx
```

1. Checkout posts the cart to `POST /api/orders`. The server prices every line
   from the database (dish + size + add-ons), applies the coupon, delivery and
   GST, and stores the order as unpaid.
2. `POST /api/payments/razorpay/order` creates a Razorpay order for that amount.
3. Razorpay Checkout opens in the browser.
4. `POST /api/payments/razorpay/verify` checks the `razorpay_signature` HMAC on
   the server before marking the order paid. Cash on delivery is also supported.

**Demo mode:** without keys, online payment opens a clearly labelled test dialog
and `POST /api/payments/demo` marks the order paid. Once keys are set that
endpoint returns 409, so a deployment cannot be marked paid without a valid
signature.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/menu` | Categories, dishes, add-ons, coupons, outlets, testimonials, settings |
| GET | `/api/products/:id` | Dish, reviews, related dishes |
| GET | `/api/restaurants` | Outlets |
| GET | `/api/offers` | Active coupons and testimonials |
| POST | `/api/coupons/validate` | Price a coupon against a subtotal |
| POST | `/api/orders` | Price and place an order (optionally signed in) |
| GET | `/api/orders/:idOrNo` | Order status and timeline |
| POST | `/api/orders/:id/cancel` | Cancel before preparation |
| POST | `/api/payments/razorpay/order` | Create Razorpay order |
| POST | `/api/payments/razorpay/verify` | Verify signature, mark paid |
| POST | `/api/payments/demo` | Demo payment (only without keys) |
| POST | `/api/customer/register` · `/login` | Customer session |
| GET/PATCH | `/api/customer/me` · `/profile` | Profile, orders, coupons |
| POST/DELETE | `/api/customer/addresses` | Saved addresses |
| POST | `/api/customer/wishlist` | Toggle wishlist |
| POST | `/api/customer/password` | Change password |
| POST | `/api/admin/login` | Admin token |
| GET | `/api/admin/overview` | KPIs, 7-day series, top dishes |
| GET/PATCH | `/api/admin/orders` | List / update orders, assign rider |
| CRUD | `/api/admin/products` · `/categories` | Menu management |
| GET/PATCH | `/api/admin/customers` | Customer list, block/unblock |
| CRUD | `/api/admin/coupons` · `/outlets` · `/partners` | Offers, restaurants, riders |
| GET | `/api/admin/payments` · `/reports` | Payment report, revenue reports |
| GET/PATCH | `/api/admin/settings` | Restaurant settings |
| POST | `/api/partner/login` | Rider token |
| GET | `/api/partner/deliveries` | Available pool + my deliveries |
| POST | `/api/partner/orders/:id/accept` | Accept a delivery |
| PATCH | `/api/partner/orders/:id` | picked / delivered / rejected |
| GET/PATCH | `/api/partner/me` · `/status` | Earnings, availability |

## MongoDB (optional locally)

Set `MONGODB_URI` in `.env` and the API stores dishes, orders, customers,
coupons, outlets, riders and reviews in MongoDB, seeding on first run. Without a
URI (or when Mongo is unreachable) it falls back to `server/data/store.json`, so
the whole platform works with zero setup. Delete that file to reseed.

## Notes

- Seeded coupons: `WELCOME50` (50% up to ₹150, min ₹299), `SM100` (₹100 off
  ₹599+), `FEAST20` (20% up to ₹200, min ₹399), `BIRYANI10` (10% up to ₹120).
- Update phone, address, hours, About text and fees in **Admin → Settings**; the
  seed values are placeholders.
- The logo is `client/public/logo.webp`; dish art is generated into
  `client/public/images/dishes/`.
- Order totals are always recalculated on the server from stored dish prices —
  the browser never sets the price.
