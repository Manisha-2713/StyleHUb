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

**For admins** (at `/admin`, or the **Admin** link in the header)
- **Dashboard:**
  - total revenue (paid orders only) and COD still to collect
  - orders by status, recent orders and low-stock products
  - **sales analytics** for 7, 30 or 90 days or a custom range: sales by day, top products and sales by category, as charts with a "View as table" option
- **Products:** add, edit, hide and delete, including prices, badges and sizes with stock. Images can be pasted as links or **uploaded** (JPG, PNG or WebP up to 2 MB). Search by name or brand, filter by category, and **export to CSV**.
- **Categories:** add, edit and delete categories, which are stored in MongoDB.
  - Renaming a category moves its products with it.
  - A category that still has products can't be deleted.
  - Each category can be shown on the Accessories page.
  - The shop filters use these categories in your chosen order.
- **Orders:**
  - move orders through Placed → Shipped → Delivered, or cancel them (stock is put back)
  - the same controls on the order page itself
  - search by order number, customer name or email, and **export to CSV**
- **Payment status:** Pending, Paid or Refunded. An order becomes Paid automatically when it's delivered, and the admin can mark it Paid, Unpaid or Refunded.
- **Customers:** a paginated list, and a page per customer with all their orders and total spent.
  - Admins can make someone an admin, remove admin access, or block and unblock a user.
  - A blocked user is logged out straight away and can't log in.
  - The last admin can never be removed or blocked.
- **Admin profile:** change your name, password, or email (the email change needs your password). Profile and Logout are in the sidebar.

**Security**
- Passwords are hashed with bcrypt, and logins use JWT tokens
- Prices, totals and stock are always worked out on the server
- Only the server can make someone an admin; nobody can sign up as one
- Blocked accounts are refused on every request, not just at login
- Login is rate-limited, security headers are set with Helmet, and all input is checked
- Uploaded files are checked by their actual content (not just their name), stored under random names, and limited to 2 MB
- CSV exports protect against spreadsheet formula injection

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
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | The first admin account, created only when the store has no admin yet (default `admin@stylehub.com` / `Admin@123`). **Change the password**, and the email if you like, from the admin Profile page. |
| `CLIENT_URL` | Where the React app runs (default `http://localhost:5173`) |
| `AUTH_RATE_LIMIT` | Login and sign-up attempts allowed per IP address every 15 minutes (default 20) |
| `UPLOAD_DIR` | Folder for uploaded product images (default `server/uploads`). Some hosts wipe their disk on every restart; there, point this at a persistent volume. |

## Running

```bash
npm run dev     # API on http://localhost:5000 and website on http://localhost:5173
```

Open http://localhost:5173. On start the server:
- adds the default categories and any catalogue products that have never been added (it never duplicates them or brings back ones you deleted)
- creates the first admin account if there is no admin
- gives older orders a payment status

Photos for new catalogue products come from Unsplash. Run `npm run images --prefix server` with `UNSPLASH_ACCESS_KEY` set to fetch and check them.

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

The API tests cover:
- sign-up, login, blocking and roles
- product filters and search, and categories
- the cart, the wishlist, and Cash on Delivery orders (including stock checks and cancelling)
- payment status, sales analytics, image uploads and CSV exports
- the rest of the admin actions

They run on a temporary in-memory database and a temporary upload folder, so your real data is never touched. Two catalogue checks show as "todo" until the product photos have been fetched.

## Project structure

```
client/                 React app (Vite)
  src/styles/style.css    the original styleHUb stylesheet, unchanged
  src/styles/app.css      styles for the new parts (filters, product page, checkout, admin)
  src/context/            login, cart and wishlist, popups and toasts
  src/components/         header, product card, cart drawer, login popup, size picker, filters
  src/pages/              store pages
  src/hooks/              shared data hooks (categories)
  src/pages/              store pages
  src/pages/admin/        admin panel, only downloaded by admins (charts use Recharts, loaded only on the dashboard)
server/                 Express API
  src/models/             User (with cart and wishlist), Product, Category, Order
  src/routes/             auth, products, categories, cart, wishlist, orders, admin, uploads
  src/utils/              stock, cart totals, analytics, CSV
  src/seed/               categories, product catalogue and first admin
  scripts/                fetch-product-images.js (Unsplash photos for the catalogue)
  tests/                  API tests (node:test + supertest)
```

## API overview

| Method | Path | Who |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | anyone |
| GET / PUT | `/api/auth/me` (name, password, email with password confirmation) | logged in |
| GET | `/api/categories` | anyone |
| GET | `/api/products?section=&q=&gender=&category=&size=&minPrice=&maxPrice=&discount=&rating=&sort=&page=` | anyone |
| GET | `/api/products/:slug` | anyone |
| GET / POST / PATCH / DELETE | `/api/cart`, `/api/cart/:itemId`, `POST /api/cart/merge` | logged in |
| GET / POST / DELETE | `/api/wishlist`, `/api/wishlist/:productId`, `POST /api/wishlist/merge` | logged in |
| POST | `/api/orders` (Cash on Delivery) | logged in |
| GET | `/api/orders/mine`, `/api/orders/:id` | logged in |
| PATCH | `/api/orders/:id/cancel` | logged in (order owner) |
| GET | `/api/admin/stats`, `/api/admin/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD` | admin |
| GET / POST / PUT / DELETE | `/api/admin/products[/:id]` (list: `?q=&category=`), `/api/admin/categories[/:id]` | admin |
| POST | `/api/admin/uploads` (multipart field `image`) | admin |
| GET / PATCH | `/api/admin/orders?status=&q=`, `/api/admin/orders/:id/status`, `/api/admin/orders/:id/payment` | admin |
| GET / PATCH | `/api/admin/users?q=&role=&status=&page=`, `/api/admin/users/:id` (role, block) | admin |
| GET | `/api/admin/export/products.csv`, `/api/admin/export/orders.csv` (same filters as the lists) | admin |

Old page addresses such as `/men.html` or `/payment.html` redirect to their new pages.
