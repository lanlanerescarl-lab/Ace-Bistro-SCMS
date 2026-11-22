# Ace Bistro Supply Chain Management System (front end)

Front-end prototype for the **Ace Bistro SCMS** BSIS course project (a Filipino restaurant supply chain system). Built with HTML, Tailwind CSS v4 and vanilla JavaScript (ES modules), with self-hosted Inter fonts and one SVG icon sprite. There is **no backend**: all data is sample data, and nothing is saved.

- 19 pages in `pages/`, one script per dynamic page in `assets/js/` (`page-<name>.js`).
- Field names follow the ERD in Figure 4 of the proposal (see [Beyond the proposal](#beyond-the-proposal) for what was added).
- The plan this was built from is in [docs/REBUILD-PLAN.md](docs/REBUILD-PLAN.md).

## How to open it

Use **Phoenix Code Live Preview** (or any local static `http://` server) and start at `pages/login.html`.

Do **not** double-click the HTML files. The pages load ES modules (`<script type="module">`), top-level `await` and dynamic `import()`, and browsers refuse those over `file://`. You would see a blank shell and a console error.

Demo role: change `export const ROLE = 'admin'` in `assets/js/config.js` to `'cashier'`, `'kitchen'`, `'inventory'` or `'procurement'`. There is no real sign-in.

| Role | First page | Sidebar items |
|---|---|---|
| `admin` | dashboard | 9 |
| `cashier` | orders | 2 |
| `kitchen` | inventory | 2 |
| `inventory` | inventory | 3 (includes Receiving) |
| `procurement` | procurement | 5 |

## Rebuilding the CSS

`tailwindcss` and `@tailwindcss/cli` (both pinned to `4.3.5`) are the only dependencies, and they are build tools. Nothing from npm reaches the browser. The compiled `assets/tailwind.css` is committed, so Live Preview needs no build.

```bash
npm install     # once (needs internet)
npm run css     # after adding or changing any Tailwind class in pages/ or assets/js/
```

`npx @tailwindcss/cli` without `npm install` does not work. Classes written in JavaScript must appear as complete strings (`'bg-brand'`, never `'bg-' + colour`), or the scan cannot see them. The brand colour is `--color-brand: #15803D` in `tools/input.css`.

## Roles are cosmetic

Hiding sidebar items, buttons, report entries and whole pages by role is a **demonstration only**. It runs in the browser and anyone can change it in the developer tools. **A real server must enforce authentication and role-based access on every route and every API call.** The same warning is in `config.js`, `access-denied.html` and `users.html`.

## Throttling is UX only

Debounce, the submit guard, the request limiter in `api.js` and the login lock stop accidental floods (double clicks, key repeat, refresh spamming) and show a clear screen. They are **not security**: they can be bypassed in the developer tools. **Real rate limiting and account lockout belong to the server**, which answers `429` with `Retry-After`. All the numbers are proposed defaults in `LIMITS` in `assets/js/config.js`.

The only browser storage is one `sessionStorage` key, `ace-login-lock`, holding a timestamp, so a reload does not reset the login lock. There is no `localStorage` and no cookie written by JavaScript.

## The upload check reads the file type only

The dish picture upload (Menu, admin only) accepts JPEG, PNG and WebP up to 2 MB. `assets/js/upload.js` checks `file.type` and `file.size` only, which the browser takes from the file name and the operating system. **It does not look inside the file.** A renamed file can pass. The server must validate the real content (magic bytes), enforce the size limit, and re-encode the image. The preview uses an object URL that is revoked afterwards, and nothing is uploaded.

## Removing the mock data

All sample data is in `assets/mock/` and is read only by `assets/js/api.js`, and only when `DATA_MODE` is `'sample'`. Two steps:

1. In `assets/js/config.js` set `export const DATA_MODE = 'empty'` (or `'live'`).
2. Delete the `assets/mock/` folder.

Nothing else imports that folder, so every page then loads without errors and shows its empty state. The frozen "now" (Friday 6 November 2026, 11:30 AM) is used only in `sample` mode; `empty` and `live` use the real clock. A check in Stage 10 does exactly this (delete, open all 19 pages, restore from git).

| `DATA_MODE` | What `api.js` does |
|---|---|
| `sample` | returns the rows of `assets/mock/` |
| `empty` | returns `[]` for every resource; every page shows its empty state |
| `live` | calls the backend with `fetch` (see below) |

## Connecting a backend

Everything below is a **proposal** for the backend developer to confirm or change, unless it says otherwise. If it changes, only `api.js` (and the error mapping in `form.js`) should need editing.

### Headers the server must send

A `<meta>` CSP cannot set `frame-ancestors`, so the same policy must also be sent as a header. Every page already carries the meta CSP: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'`.

| Header | Value |
|---|---|
| `Content-Security-Policy` | the policy above **plus** `frame-ancestors 'none'` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `same-origin` |
| `Permissions-Policy` | camera, microphone and geolocation off, e.g. `camera=(), microphone=(), geolocation=()` |
| `Strict-Transport-Security` | HTTPS only, e.g. `max-age=31536000; includeSubDomains` |
| `Cache-Control` | `no-store` for every page after login |

### Session cookie and CSRF

- The session is a cookie set by the server: `HttpOnly; Secure; SameSite=Lax`. JavaScript never sees a token. No token, password or role is stored in the browser.
- `api.js` sends `credentials: 'same-origin'` on every request.
- CSRF protection is the server's job. The front end only forwards a token: if the page contains `<meta name="csrf-token" content="...">` and the content is not empty, `send()` adds the header `X-CSRF-Token` with that value. The meta tag is not in the pages today; the server template adds it.
- `login.html` is a placeholder: it never reads, stores or sends the password. When a backend exists, the form can post natively to the server's route (`form-action 'self'`), and `page-login.js` then only shows the lock and expired notices.

### Rate limiting: 429 and `Retry-After`

The server answers `429 Too Many Requests` with `Retry-After`, either seconds (`30`) or an HTTP date. `api.js` reads it and clamps the wait to 1 to 3600 seconds (missing or unreadable means 10 s). The page shows the inline "Too many requests" panel with a countdown and a Retry button that stays disabled until the countdown ends. There are no automatic retries.

For a full-page redirect, send the browser to `too-many-requests.html?wait=30`. `wait` must be an integer and is clamped to 1 to 3600.

### The `api.js` contract (proposal)

| Call | Request |
|---|---|
| `list(name)` | `GET {API_BASE}<name>` returns a JSON array of objects with the ERD field names |
| `get(name, id)` | `GET {API_BASE}<name>/<id>` returns one object |
| `send(name, method, body)` | `POST` or `PUT {API_BASE}<name>` with a JSON body and `Content-Type: application/json` |
| `me()` | `GET {API_BASE}me` returns `{ "role": "admin" }` (role only) |

`API_BASE` is `/api/` in `config.js`. `<name>` is one of the data array names: `ingredients`, `inventory`, `inventoryTransactions`, `menuItems`, `recipes`, `customerOrders`, `orderItems`, `payments`, `suppliers`, `supplierItems`, `purchaseOrders`, `purchaseOrderItems`, `userAccounts`, plus the stand-ins `daily`, `monthly` and `portionsToday`.

Status handling lives in one function in `api.js`:

| Status | What happens |
|---|---|
| 2xx | the JSON body is returned |
| 401 | go to `login.html?reason=expired` |
| 403 | go to `access-denied.html` |
| 404 | the card shows its "not found" state |
| 429 | the "Too many requests" panel (see above) |
| 400 / 422 | if the body is `{ "field": "message" }`, each message is shown next to its field |
| other or network failure | a generic error panel with one Retry button |

Server text is never shown as received, and no stack, ids or server messages appear on screen. Every value from the API is untrusted and is written with `textContent` only. Links are built from a fixed page name plus `?id=` and a digits-only `encodeURIComponent(id)`; no `href` or `src` ever comes from a data string.

### Numbers the front end computes (`rules.js`)

`assets/js/rules.js` is the **reference implementation**. In `live` mode these are computed in the browser from the rows `api.js` returns, so the server may instead return them as fields; if it does, only `rules.js` changes, and the two must never disagree.

- **Usable stock**: the sum of a batch quantities that have not expired. A batch expiring today still counts.
- **Status**, first match wins: Out of Stock (usable = 0), Critical (usable below 50% of `reorder_level`), Low Stock (usable at or below `reorder_level`), Near-Expiry (a batch with stock expires within 3 days), In Stock.
- **Well stocked** (green bar): usable at or above 2 x `reorder_level`.
- **Low-Stock count** and **Near-Expiry count**, and the **Alerts badge** = low-stock count + near-expiry count (an ingredient that is both counts in both).
- **Pending POs**: status `Ordered` or `Awaiting Delivery`. **Incoming stock**: the open-PO lines not yet received.
- **Suggested quantity** = max(0, `daily_use` x 7 + `daily_use` (one day of safety stock) - usable stock - incoming stock). One function feeds the dashboard, Procurement, Demand Estimation and the Suggested Purchases report.
- **Purchase spending** for the month: the sum of quantity x `unit_cost` of non-draft, non-cancelled POs dated in that month.

### Fields the pages expect beyond the ERD

The server must provide the [extra fields below](#beyond-the-proposal), or the pages that use them show 0 or a dash.

## Beyond the proposal

The ERD in Figure 4 of the proposal is the source of every field name. These items are **not in that ERD**. Each one is marked `EXTRA (not in the proposal ERD)` in a comment where it is used.

| Item | Why it was added |
|---|---|
| `ingredient.daily_use` | Stand-in for the 7-day average of stock-out transactions. Feeds Demand Estimation and the suggested quantities. |
| `inventory_transaction.reason` | Wastage reason (Spoilage, Expired, Preparation waste, Damaged). |
| `purchase_order.expected_delivery` | The design shows "Deliveries expected 7-8 Nov". |
| `purchase_order_item.quantity_received` | Receiving records the actual quantity delivered. |
| `purchase_order_item.unit_cost_received` | Receiving records the actual price paid. |
| `user_account.is_active` | Deactivate an account instead of deleting it. |
| Table `daily` (`date`, `sales`, `orders`, `portions`, `purchases`, `wastage`, `usage`) | Stand-in for report queries a real database would compute: the calendar, trends and Reports. |
| Table `monthly` (`month`, `sales`) | Stand-in for monthly totals. |
| Table `portionsToday` (`item_id`, `portions`) | Stand-in for today's dish portions (Best-Selling Dishes). |

Not in the ERD and **not built**: `kitchen_ticket`, receipt, `customer`.
Dropped from the earlier build as not in the proposal: settings, profile, and a standalone not-found page (a real server serves its own 404).

## Query values

Only these keys are read, each validated and never echoed into the page: `id` (digits), `status` (a fixed list), `r` (a report name from a fixed list), `month` (`YYYY-MM` inside the data range), `reason` (`expired` or `locked`), `wait` (an integer clamped to 1-3600). Anything else is treated as missing and shows the normal empty or not-found state.

## Licences

Inter is self-hosted under the SIL Open Font License (`assets/fonts/OFL.txt`). The icons in `assets/icons.svg` are from Lucide (ISC licence, attribution at the top of the file).
