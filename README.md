# styleHUb

A full-stack fashion store built with the MERN stack: **MongoDB, Express, React (Vite) and Node.js**.

It sells clothes, footwear and accessories with sizes. Shoppers can search, filter, keep a wishlist, add to a cart and order with Cash on Delivery. Admins manage products, stock and orders.

## Features

**For shoppers**
- Home page with the hero slider, categories and featured products
- Men, Women, Accessories, New Arrivals, Sale and All Products pages
- Filters for gender, category, size, price, discount and rating, plus sorting and pages of results
- Search from the header
- Product page with a size picker, stock warnings and similar products
- A cart and a wishlist that work without logging in and are saved to your account when you log in
- Cash on Delivery checkout with address checks
- My Orders, with a status timeline and cancelling before an order ships
- Profile page to change your name and password

**For admins** (at `/admin`)
- Dashboard with revenue, orders by status, recent orders and low-stock products
- Add, edit, hide and delete products, including images, prices, badges and sizes with stock
- Move orders through Placed → Shipped → Delivered, or cancel them (stock is put back)
- List of customers with their order count and amount spent

**Security**
- Passwords are hashed with bcrypt, and logins use JWT tokens
- Prices, totals and stock are always worked out on the server
- Only the server can make someone an admin; nobody can sign up as one
- Login is rate-limited, security headers are set with Helmet, and all input is checked

## Requirements

- Node.js 20 or newer
- MongoDB: either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or a local MongoDB. This is optional for trying the site out (see below).

## Setup

```bash
npm run install:all                  # installs root, server and client packages
cp server/.env.example server/.env   # then edit server/.env
```

Settings in `server/.env`:

| Setting | What it is |
|---|---|
| `MONGO_URI` | Your MongoDB connection string. **Leave it empty to use a built-in temporary database** that loads the products by itself. Its data is wiped every time the server restarts. |
| `JWT_SECRET` | A long random string used to sign login tokens. **Required in production.** |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | The admin account created on first start (default `admin@stylehub.com` / `Admin@123`). **Change the password.** |
| `CLIENT_URL` | Where the React app runs (default `http://localhost:5173`) |

## Running

```bash
npm run dev     # API on http://localhost:5000 and website on http://localhost:5173
```

Open http://localhost:5173. On first start the server adds the 32 products and creates the admin account if they don't exist yet.

To reset the product catalogue in a real database (this needs `MONGO_URI`):

```bash
npm run seed
```

For production, build the React app and serve everything from Express on one port:

```bash
npm start       # needs NODE_ENV=production values in server/.env, including JWT_SECRET
```

## Tests

```bash
npm test
```

27 API tests cover sign-up and login, product filters and search, the cart, the wishlist, Cash on Delivery orders (including stock checks and cancelling) and the admin actions. They run on a temporary in-memory database, so your real data is never touched.

## Project structure

```
client/                 React app (Vite)
  src/styles/style.css    the original styleHUb stylesheet, unchanged
  src/styles/app.css      styles for the new parts (filters, product page, checkout, admin)
  src/context/            login, cart and wishlist, popups and toasts
  src/components/         header, product card, cart drawer, login popup, size picker, filters
  src/pages/              store pages
  src/pages/admin/        admin panel (only downloaded by admins)
server/                 Express API
  src/models/             User (with cart and wishlist), Product, Order
  src/routes/             auth, products, cart, wishlist, orders, admin
  src/seed/               product catalogue moved over from the old JS files
  tests/                  API tests (node:test + supertest)
```

## API overview

| Method | Path | Who |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | anyone |
| GET / PUT | `/api/auth/me` | logged in |
| GET | `/api/products?section=&q=&gender=&category=&size=&minPrice=&maxPrice=&discount=&rating=&sort=&page=` | anyone |
| GET | `/api/products/:slug` | anyone |
| GET / POST / PATCH / DELETE | `/api/cart`, `/api/cart/:itemId`, `POST /api/cart/merge` | logged in |
| GET / POST / DELETE | `/api/wishlist`, `/api/wishlist/:productId`, `POST /api/wishlist/merge` | logged in |
| POST | `/api/orders` (Cash on Delivery) | logged in |
| GET | `/api/orders/mine`, `/api/orders/:id` | logged in |
| PATCH | `/api/orders/:id/cancel` | logged in (order owner) |
| GET / POST / PUT / DELETE | `/api/admin/stats`, `/api/admin/products[/:id]`, `/api/admin/orders`, `PATCH /api/admin/orders/:id/status`, `/api/admin/users` | admin |

Old page addresses such as `/men.html` or `/payment.html` redirect to their new pages.
