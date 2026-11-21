# Ace Bistro SCMS — Rebuild plan (front end only)

Planning document, 21 Nov 2026. Goal: a clean rebuild in a NEW, empty repository with **HTML, Tailwind CSS and vanilla JavaScript only**, opening in Phoenix Code Live Preview. UI/UX first. This file is read by Google Antigravity during the build; the matching build prompt is `ANTIGRAVITY-BUILD-PROMPT.md`.

## Before the build starts (your steps, 2 minutes)
Make a new empty folder `ace-bistro-scm`, run `git init`, and put in it, before Antigravity starts: `docs/REBUILD-PLAN.md` (this file), `docs/dashboard-design.jpg`, and `assets/fonts/` with the four Inter `.woff2` files and `OFL.txt`. A ready-made starter folder with exactly these files was prepared with this plan (`ace-bistro-scm-starter.zip`). Do not add anything else.

## 0. Decisions already made (do not reopen)

| # | Decision | Choice |
|---|---|---|
| 1 | Source of field names | The ERD **inside the proposal (Figure 4)**: `user_account`, `customer_order`, `item_id`, `inventory` (batches with `expiry_date`), `inventory_transaction`, `supplier_item`, `purchase_order_item`. The separate PDF ERD (`stock_movement`, `kitchen_ticket`, …) is NOT used. |
| 2 | How pages are built | One `shell.js` builds the sidebar and top bar from one nav list. Sample data sits in `assets/mock/`, read only by `api.js`. Tables, charts and calendars are drawn from what `api.js` returns, with DOM building (never `innerHTML`). |
| 3 | Dataset | Built around the dashboard image (Today's Sales ₱12,480, 32 ingredients, PO-1042…). Status badges follow the stock rules, so 3 badges differ from the picture (see Appendix 2). |
| 4 | Tailwind | v4 CLI installed as a **dev dependency** (`tailwindcss` + `@tailwindcss/cli`, exact `4.3.5`; `package.json` + `package-lock.json` committed, `node_modules/` ignored). One command: `npm run css`. The compiled CSS is committed. Tested: `npx` without an install does NOT work (section C1). |
| 5 | Icons | One SVG sprite (approved). |
| 6 | Calendars | Windows-style month grid: always 6 rows × 7 columns, days of the neighbouring months dimmed, today highlighted (section C6). |
| 7 | Tree | Flat `pages/` folder, nothing deeper than two levels, every page reachable by links (section B). |
| 8 | Mock data | ALL sample data lives in one folder, `assets/mock/`. No page imports it; pages ask `api.js`, which has three states: `sample`, `empty` (everything cleared: every page shows an empty state) and `live` (the same calls go to the backend). Section C8. |
| 9 | Throttling and 429 | Front-end throttling (a courtesy, **not** security) plus a full "Too many requests" page and an inline panel. The real limits belong to the server. Section C9. |
| 10 | Web-app security | Strict CSP, validated query values, safe links, one place for 401 / 403 / 429 / CSRF handling (`api.js`), and the headers the server must send. Section C10. |
| 11 | Size budget | Your limit: **1,500 lines is the hard stop for any hand-written file.** Below it, usual sizes are guidance only (a note in the stage report, never a forced split). Section D1. |
| 12 | Report access by role | Administrator: all 10. Inventory Staff: 4. Procurement Officer: 6. Table in section A. |

Open points that still have a default are in section H.

---

## A. Page inventory

● = named by the proposal (§6 modules, §10 features, §13 reports, §14 scope). ○ = supporting screen, not named by the proposal itself.
Old list: 34 pages + index = 35. **New list: 19 pages** (18 + the new 429 screen).

| Old page | Decision | Req. | Reason |
|---|---|---|---|
| index | **drop** | ○ | Only forwarded to login. Open `pages/login.html` instead. |
| login | **keep** | ● | User & Access module. Placeholder only; does not authenticate. |
| dashboard | **keep** | ● | §13, Figure 6, and your design image. |
| orders | **keep** (read-only) | ● | Order Management, reduced to Order Records as you decided. |
| menu | **keep** | ● | §6.2 Menu & Recipes. One page: list, recipe dialog, add/edit dish dialog with picture preview. |
| inventory | **keep** | ● | §6.4. One "Record movement" dialog replaces the old five (stock in / out / wastage / adjust / count). |
| inventory-item | **keep** | ○ | Batches and expiry per ingredient; the target of links from alerts and the dashboard. |
| ingredient-new + ingredient-edit | **merge** → `ingredient-form` | ● | One form: new when there is no `?id=`, edit when there is. §14 "ingredient management". |
| stock-movements | **keep** | ● | §12 Inventory Transactions (audit list with filters). |
| suppliers | **keep** | ● | §6.5. |
| supplier-detail | **keep** | ○ | Items supplied, prices, lead time, PO history for one supplier. |
| supplier-price-comparison | **merge** → Reports | ● | Duplicate of the §13 "Supplier Price Comparison" report. |
| procurement | **keep** | ● | §10.8 Purchase list (suggested quantities, create PO). |
| purchase-orders | **keep** | ● | PO list with status filter. |
| purchase-order-detail | **keep** | ● | One PO with print layout (§14: POs are printed or shared manually). |
| receiving | **keep** | ● | §10.9 Goods Receiving. |
| demand | **keep** | ● | §6.7 Demand Estimation. |
| reports + 10 report pages | **merge** → one `reports.html` | ● | The ten §13 reports stay; they become ten views of one page (list on the left, chosen report on the right, `?r=low-stock`). Ten near-identical pages would repeat the same print layout ten times. |
| user-accounts | **keep** → `users.html` | ● | §6.1. Named after the sidebar item. |
| role-permissions | **merge** into `users.html` | ○ | A 5 × 9 table under the accounts table. |
| settings | **drop** | ○ | Not in the proposal and not in the 9-item sidebar. The only real setting (green bar at 2× reorder level) becomes a constant in `config.js`. |
| profile | **drop** | ○ | The design's user chip shows name and role only. Can be added later. |
| access-denied | **keep** | ○ | Shows what a blocked role sees. Cosmetic, documented as such. |
| not-found | **drop** | ○ | A static preview cannot route to it; the real server will. (Open point H11.) |
| (new) too-many-requests | **add** | ○ | The 429 screen: what a server redirects to (`?wait=30`). Added at your request; not in the old list. |

Final page files (19): `login`, `dashboard`, `orders`, `menu`, `inventory`, `inventory-item`, `ingredient-form`, `stock-movements`, `suppliers`, `supplier-detail`, `procurement`, `purchase-orders`, `purchase-order-detail`, `receiving`, `demand`, `reports`, `users`, `access-denied`, `too-many-requests`.

### Sidebar and first page by role

Sidebar order follows the design: Dashboard, Orders, Menu & Recipes, Inventory, Suppliers, Procurement, Demand Estimation, Reports, User Management. `Receiving` is a tenth item shown **only** to Inventory Staff (Administrator and Procurement reach it from Procurement).

| Role (label in the chip) | First page | Sidebar items (count) | Alerts button shows |
|---|---|---|---|
| Administrator / Owner (`admin`) | dashboard | the 9 modules (9) | low-stock + near-expiry |
| Cashier / Service Staff (`cashier`) | orders | Orders, Menu & Recipes (2) | hidden |
| Kitchen Staff / Cook (`kitchen`) | inventory | Menu & Recipes, Inventory (2) | near-expiry |
| Inventory Staff (`inventory`) | inventory | Inventory, Receiving, Reports (3) | low-stock + near-expiry |
| Procurement Officer (`procurement`) | procurement | Inventory, Suppliers, Procurement, Demand Estimation, Reports (5) | low-stock |

**Page access** (written in each page's `data-roles` and header comment; cosmetic, see C10):

| Page | Roles |
|---|---|
| `login`, `too-many-requests` | everyone (no sidebar) |
| `access-denied` | everyone (with sidebar) |
| `dashboard`, `users` | `admin` |
| `orders` | `admin cashier` |
| `menu` | `admin cashier kitchen` |
| `inventory`, `inventory-item` | `admin kitchen inventory procurement` |
| `ingredient-form`, `stock-movements` | `admin inventory` |
| `suppliers`, `supplier-detail`, `demand` | `admin procurement` |
| `procurement`, `purchase-orders`, `purchase-order-detail` | `admin procurement` |
| `receiving` | `admin procurement inventory` |
| `reports` | `admin inventory procurement` (which reports: next table) |

Links to a page a role may not open are not drawn (for example "Add ingredient" and "Stock movements" appear only for `admin` and `inventory`).

**Reports by role** (`reports-config.js` holds a `roles` list per report; a report the role may not see is not listed, and `?r=` for it shows the access-denied state):

| Report (`?r=`) | admin | inventory | procurement |
|---|---|---|---|
| `inventory-status` | ✓ | ✓ | |
| `low-stock` | ✓ | ✓ | ✓ |
| `expiry-wastage` | ✓ | ✓ | |
| `ingredient-usage` | ✓ | ✓ | ✓ |
| `pending-orders` | ✓ | | ✓ |
| `purchase-history` | ✓ | | ✓ |
| `suggested-purchases` | ✓ | | ✓ |
| `supplier-prices` (includes the old price comparison page) | ✓ | | ✓ |
| `sales-trend` | ✓ | | |
| `dish-ranking` | ✓ | | |

Counts: Administrator 10, Inventory Staff 4, Procurement Officer 6.

Edit controls: Menu add/edit and Users add/edit are shown only to `admin`; Kitchen can only record **wastage** in the movement dialog; Procurement sees stock read-only.

---

## B. Folder tree and naming

Two levels deep at most (`assets/js/` is the deepest). Every file, with its one-line reason:

```
ace-bistro-scm/
├── .gitignore                    keeps junk out of git: `node_modules/`, `*.zip`, `.DS_Store`, `Thumbs.db`, `*.log`, `.env*`, editor and tool folders
├── README.md                     what it is, how to open it, rebuild the CSS, "Removing the mock data", "Connecting a backend", roles are cosmetic, "Beyond the proposal"
├── package.json                  dev tooling only: two exact-version devDependencies and the `css` script; nothing in it reaches the browser
├── package-lock.json             generated by npm, committed so the build is reproducible (exempt from size budgets)
├── docs/
│   ├── REBUILD-PLAN.md           this plan, read during the build
│   └── dashboard-design.jpg      the visual reference for every stage
├── tools/
│   └── input.css                 the ONLY CSS source: Tailwind import, theme, fonts, ≤8 @apply classes (each spells out its utilities), print rules
├── assets/
│   ├── tailwind.css              compiled output of input.css, committed (generated, exempt from the size budget)
│   ├── icons.svg                 the one icon sprite (about 30 symbols)
│   ├── favicon.svg               tab icon
│   ├── fonts/
│   │   ├── inter-400.woff2       Inter Regular, self-hosted (copy from the Phase 9 ZIP, latin files)
│   │   ├── inter-500.woff2       Inter Medium
│   │   ├── inter-600.woff2       Inter SemiBold
│   │   ├── inter-700.woff2       Inter Bold
│   │   └── OFL.txt               Inter's licence text (required when shipping the font)
│   ├── mock/                     ALL sample data and nothing else. Only api.js reads it, and only in `sample` mode. Delete the folder = mock data gone.
│   │   ├── stock.js              ingredient, inventory (batches)
│   │   ├── moves.js              inventory_transaction (stock in/out, wastage, adjustments)
│   │   ├── menu.js               menu_item, recipe
│   │   ├── orders.js             customer_order, order_item, payment
│   │   ├── buying.js             supplier, supplier_item, purchase_order, purchase_order_item
│   │   ├── people.js             user_account
│   │   └── daily.js              daily rows, monthly totals, portions today
│   └── js/                       flat; the prefix tells the kind of file
│       ├── config.js             DATA_MODE, demo role, frozen "now", API_BASE, LIMITS, nav list, rule constants
│       ├── api.js                the ONLY place data comes from: list/get/send/me; sample, empty and live; 401/403/404/429/5xx handling
│       ├── throttle.js           debounce, submit guard, request limiter, login lock, Retry-After parsing
│       ├── states.js             load(), loading / empty / error / "too many requests" panels
│       ├── dom.js                el(), icon(), badge(), bar(), clear(): the only way markup is built from data
│       ├── format.js             peso, quantity, date formats
│       ├── rules.js              usable stock, stock status, suggested quantity, alert counts: ONE place
│       ├── table.js              renderRows(): fills a <tbody> from rows and column functions, with an empty-state row
│       ├── charts.js             line chart, bar chart, tooltip, sr-only table
│       ├── calendar.js           the Windows-style month calendar
│       ├── dialog.js             open/close of native <dialog>
│       ├── form.js               submit handling: validity, submit guard, calls api.send(), shows the result message
│       ├── upload.js             picture preview, JPEG/PNG/WebP up to 2 MB (menu only)
│       ├── shell.js              builds sidebar, top bar, Alerts panel, drawer; page-role guard
│       ├── reports-config.js     the ten report definitions (title, columns, rows, chart, calendar field)
│       └── page-<name>.js        one per dynamic page, same name as the page (18 files, list below)
└── pages/                        the 19 pages, flat
```

`page-*.js` files (18): `login`, `dashboard`, `orders`, `menu`, `inventory`, `inventory-item`, `ingredient-form`, `stock-movements`, `suppliers`, `supplier-detail`, `procurement`, `purchase-orders`, `purchase-order-detail`, `receiving`, `demand`, `reports`, `users`, `too-many-requests`. (`access-denied.html` needs no page script, only the shell script tag.)

Total: **74 files** (19 pages, 33 JS in `assets/js/`, 7 mock data files, 15 other). Sizes follow the budget in D1, not a flat ceiling. A listed file may be split under the rules in D1; nothing else is added without asking.

### Naming rules (one rule per context)

| Context | Rule | Example |
|---|---|---|
| Files, folders, ids, `@apply` classes | kebab-case, lower case | `inventory-item.html`, `btn-primary` |
| Page ↔ script | same name | `pages/menu.html` ↔ `assets/js/page-menu.js` |
| JS script groups | prefix | `page-*` for page scripts; shared helpers have no prefix; sample data is not in `assets/js/` at all (`assets/mock/`) |
| JS variables and functions | camelCase | `usableStock()` |
| Data keys and form `name=` | exactly the ERD field (snake_case) | `reorder_level`, `quantity_used` |
| Data array names | plural camelCase of the ERD table | `inventoryTransactions` |

### How the pages are connected (so nothing is an orphan)

- **One nav list** in `config.js` feeds the sidebar. The page files never write a nav link by hand.
- **Detail pages** have a "← Back to …" link as the first thing inside `<main>`: inventory-item, ingredient-form, stock-movements → `inventory.html`; supplier-detail → `suppliers.html`; purchase-order-detail → `purchase-orders.html`.
- **Query-string keys** (none sensitive, all validated, see C10): `id` (a record), `status` (list filter), `r` (report name), `month` (`2026-11`), `reason` (`expired` or `locked`, shown on login), `wait` (seconds, on the 429 page). No others without asking.
- **Link map** (a source → target must exist as a real link, not text):

| From | To |
|---|---|
| Dashboard KPI cards | Today's Sales → `reports.html?r=sales-trend`; Low-Stock → `inventory.html?status=low`; Pending POs → `purchase-orders.html?status=pending`; Near-Expiry → `inventory.html?status=near` |
| Dashboard panels | table rows → `inventory-item.html?id=`; "Create Purchase Order" → `procurement.html`; PO rows → `purchase-order-detail.html?id=`; "View all reports" → `reports.html` |
| Alerts panel | low-stock and near-expiry groups → `inventory.html?status=…`; each row → `inventory-item.html?id=` |
| Inventory | row → `inventory-item.html`; "Add ingredient" → `ingredient-form.html`; "Stock movements" → `stock-movements.html` |
| Inventory item | "Edit" → `ingredient-form.html?id=`; supplier names → `supplier-detail.html?id=` |
| Suppliers | row → `supplier-detail.html?id=`; "Compare prices" → `reports.html?r=supplier-prices` |
| Procurement | "Create purchase order" opens the dialog, then → `purchase-order-detail.html?id=`; "Purchase orders" → `purchase-orders.html`; "Receiving" → `receiving.html` |
| Purchase orders | row → `purchase-order-detail.html?id=`; detail → "Record delivery" → `receiving.html?id=` |
| Reports | each report's rows link to the page that owns the record (ingredient → inventory-item, PO → purchase-order-detail, supplier → supplier-detail) |
| Users | role access table links each page name to its page |
| Top bar | "Log out" → `login.html`; logo → the role's first page |
| Errors | 401 → `login.html?reason=expired`; 403 → `access-denied.html`; 429 from a redirect → `too-many-requests.html?wait=N` (in-page 429 uses the inline panel) |

A stage-10 check lists every `href` and confirms the target file exists and that every page has at least one inbound link (command in section E).

---

## C. Tech choices

For each: the simplest option chosen, the rejected ones in one line.

### C1. Tailwind delivery (explained plainly)
Tailwind is a set of tiny classes (`p-4`, `text-green-700`) written in the HTML. A browser cannot use Tailwind directly: a tool must read the HTML and JS, find the classes used, and write an ordinary CSS file with only those rules. That is "compiling".
- **Chosen:** Tailwind **v4 CLI as a dev dependency.** `package.json` has exactly two `devDependencies`, pinned to the exact version (`tailwindcss` and `@tailwindcss/cli`, both `4.3.5`) and one script, `"css": "tailwindcss -i tools/input.css -o assets/tailwind.css --minify"`. `package-lock.json` is committed; `node_modules/` is git-ignored. One time: `npm install`. Every time a new Tailwind class was added: **`npm run css`**. The output `assets/tailwind.css` is committed, so Live Preview needs nothing at run time and nothing from npm reaches the browser.
- Needs Node.js on the machine that runs the command (Antigravity runs it at the end of each stage). Nothing else is installed: no second package, no config file, no `npm init` with extras.
- `input.css` starts with `@import "tailwindcss" source(none);` then `@source "../pages";` and `@source "../assets/js";` (so only these folders are scanned), then `@theme { … }` with the font, then `@font-face` for the four Inter files (`url("fonts/inter-400.woff2")`, relative to `assets/tailwind.css`; tested: the CLI keeps it as written).
- **Rule for JS:** a class written in JS must appear as a complete string (`'bg-green-700'`), never built with `'bg-' + colour`, or the scan cannot see it (tested: complete strings are found).
- **`@apply` rule (tested):** in Tailwind v4 a custom class cannot `@apply` another custom class, so every `@apply` class spells out its own utilities (`.btn-primary` repeats the button base utilities).
- Brand colour `#15803D` is exactly Tailwind's `green-700`, so no custom colour is needed.
- Rejected: `npx @tailwindcss/cli …` with no install (**tested, fails** with `Can't resolve 'tailwindcss'`); the Tailwind CDN script (third-party host, compiler in the browser, clashes with the CSP); CSS written by hand next to Tailwind (what mixed the old repo); the standalone binary (large, per-OS download, untested here).
- Check in stage 0: `npm install` then `npm run css` produce the file; Inter loads from `assets/fonts/`; `git status` shows no `node_modules`.

### C2. Sharing the sidebar and top bar
- **Chosen:** `shell.js` builds them from the nav list in `config.js`, into `<div id="shell">` that every page has right after the skip link. Every page except `login` and `too-many-requests` loads it with its own `<script type="module" src="../assets/js/shell.js">` tag, so page scripts never import it. The active item gets `aria-current="page"`. The sidebar is `fixed` and `<main>` has fixed padding for it, so when the script runs nothing moves (no layout shift); the only "flash" is the nav appearing. The Alerts counts come from `rules.js`, so the badge (10) can never disagree with the dashboard (6 + 4).
- Needs Live Preview (http). Opening a file by double-click will not run ES modules. The README says so.
- Rejected: copying a 60-line block into 18 pages (every nav change = 18 edits, role filtering and the Alerts count would still need JS); a fetch-and-inject partial (async, so a visible flash, and breaks on file://).

### C3. Icons
One `assets/icons.svg` sprite, used as `<svg class="size-5" aria-hidden="true"><use href="../assets/icons.svg#i-package"/></svg>`; JS uses `icon('package')` from `dom.js`. Symbols are Lucide (ISC licence), with the attribution as a comment at the top of the sprite.
- Fallback if Phoenix Code Live Preview refuses the external `<use>` (test in stage 0): one `icons.js` that builds the same SVGs with `createElementNS`. Report it; do not mix both.
- Rejected: inline SVG per use (the old 2,073); one file per icon (30 files).

### C4. Data: one folder of mock data, one seam
- **Chosen:** all sample data lives in `assets/mock/` (7 files, one record per line, keys = ERD fields). **No page and no other script imports it.** Everything asks `api.js` (C8). "Now" comes from `config.js`: frozen at Friday 6 November 2026, 11:30 AM in `sample` mode, the real clock in `empty` and `live`.
- Every number on screen is **computed from the rows** (counts, totals, statuses, suggested quantities, alert badge). A number typed twice is a bug. **No sample value (peso amount, name, PO number, date) may appear in `pages/`, `assets/js/` or `tools/`**: only labels and layout (audit 4 proves it). That is what makes the mock data removable.
- Nothing is saved by the front end: no `localStorage`, no cookies. The only storage is one `sessionStorage` timestamp for the login lock (C9). In `sample`/`empty` mode a form shows "Prototype: nothing was saved"; in `live` mode `api.send()` goes to the server.
- Rejected: literal rows in every page (cannot stay inside the page size budget and the pages would disagree); pages importing the data arrays directly (removing the mock would mean editing every page); a `localStorage` "database" (the old over-build).
- The dataset itself is defined in Appendix 2; the field names in Appendix 1.

### C5. Charts
`charts.js` draws **line** and **bar** charts as SVG with DOM building from the same arrays the page already has; the same call writes an `sr-only` `<table>` and `aria-describedby`. One shared tooltip `<div>` appears on hover, on tap **and** on keyboard (one tab stop per chart, arrow keys move between points). It is positioned with `el.style.left/top` in `charts.js`: the CSP blocks a `style=` attribute and `setAttribute('style', …)` but allows CSSOM assignment (tested), and this is the ONLY place JavaScript may set a style. The Best-Selling list and the stock bar are not charts: they use `bar(pct)` from `dom.js` = a small SVG `<rect width=…>` (no `style=`, so the CSP holds). Data comment: a one-line comment above each chart call saying which array feeds it.
Rejected: a chart library (npm package); hand-written inline SVG (old build).

### C6. Calendars
**Windows-style month calendar** (`calendar.js`, one function `mountCalendar(root, { field, label, format })`), as in your screenshot:
- Header: "November 2026" as a button (opens a 12-month picker, like Windows' year view) and ▲ ▼ buttons for previous/next month.
- Grid: always **6 rows × 7 columns = 42 cells**, Sunday first. The first cell is the Sunday on or before the 1st; each next cell is +1 day (dates are built and read with `Date.UTC` / `getUTC…`, see D3 "Dates"). Days of the previous/next month are dimmed; clicking one moves to that month. This is why 28/30/31-day months need no special code: no literal day numbers anywhere.
- Today (6 Nov 2026 from `config.js`) is a filled brand-green circle; the selected day has a ring.
- Each day button has a shade from 4 steps (from the report's `daily` field) and an `aria-label` like "Fri 6 Nov 2026, ₱12,480". Days with no data (before 1 Oct 2026, after 6 Nov 2026) are disabled.
- Below the grid, a **Day detail** line for the selected day (value, and orders/average for sales).
- Keyboard: arrows move ±1 day / ±7 days, PageUp / PageDown change month, Enter selects (one tab stop for the grid).
- **Where it appears:** only on the five *flow* reports — Sales Trend (`sales`), Best-Selling Dishes (`portions`), Purchase History (`purchases`), Near-Expiry and Wastage (`wastage`), Ingredient Usage (`usage`). The five *snapshot* reports (Inventory Status, Low Stock, Pending POs, Suggested Purchases, Supplier Prices) show an "As of Friday, 6 November 2026, 11:30 AM" label instead. No Year heat-map: the picker is the year navigation and the Monthly chart (dashboard and Sales Trend) shows monthly totals. (Open point H1.)
- Rejected: 365 literal values per calendar and three bespoke views (the old heaviest part); a date-picker library.

### C7. Other choices
| Topic | Chosen | Rejected |
|---|---|---|
| Dialogs | native `<dialog>` + `dialog.js` (focus trap and Escape come with the element) | custom modal markup and focus code |
| Forms | real `<form>` with validation attributes; `form.js` stops the submit, runs `checkValidity()`, shows "Prototype: nothing was saved" | fake saving, `localStorage`; `fetch` only inside `api.js` in `live` mode |
| Lists | search box + one status `<select>`; **no pagination** (the dataset keeps every list at or under about 35 rows) | pager component, sorting by column |
| Responsive | mobile-first; sidebar is a drawer below 1024 px; tables sit in a scrolling region at 390 px | separate mobile pages |
| Print | `print:` utilities + 10 lines in `input.css` (hide sidebar, top bar, buttons) | print stylesheet file |
| Role switching | one word in `config.js` (`export const ROLE = 'admin'`) | login/fake session, role switcher widget |
| Fonts | 4 self-hosted Inter weights | Google Fonts, variable font |

### C8. The data seam (`api.js`) and the three states
`DATA_MODE` in `config.js` is the only switch: `'sample'` | `'empty'` | `'live'`.

| Mode | What `list('ingredients')` returns | When |
|---|---|---|
| `sample` | the rows of `assets/mock/` (loaded by dynamic `import()`, only in this mode) | demos, design review |
| `empty` | `[]` for every resource; `me()` = `{ role: ROLE }` | the cleared state: every page must show its empty state, zero counts, no errors |
| `live` | `fetch(API_BASE + 'ingredients', { credentials: 'same-origin' })`, JSON array | after the backend exists |

- Functions, all returning Promises (pages use top-level `await`): `list(name)`, `get(name, id)`, `send(name, method, body)`, `me()` (role only), `refresh()`. One request per resource per page load (a small cache), cleared by `refresh()`.
- `name` = the data array names of Appendix 1 (`ingredients`, `inventory`, `purchaseOrders`, …), so a backend route is `GET {API_BASE}ingredients` returning an array of objects with the ERD fields. `daily` and `monthly` are EXTRA stand-ins; the server may compute them. **This contract is a proposal, not decided**: if the backend developer changes it, only `api.js` (and the error mapping in `form.js`) change.
- `send()`: in `sample`/`empty` it resolves `{ saved: false }` and `form.js` shows "Prototype: nothing was saved"; in `live` it sends JSON and, if `<meta name="csrf-token" content="…">` exists and is not empty, the header `X-CSRF-Token`. Server field errors, if returned as `{ field: message }`, are shown next to the fields.
- **Status handling lives in one function:** 401 → `login.html?reason=expired`; 403 → `access-denied.html`; 404 → the card's "not found" state; **429 → the "Too many requests" panel (C9)**; 5xx or network → an error panel with one Retry button (no automatic retry loops). Server text is never shown raw.
- **Empty states (every page, from `states.js`, no bespoke designs):** a list shows one row ("No ingredients yet.") plus the next action for roles that may do it; KPI cards show 0 or "—", never `NaN` or `undefined`; charts show "No data yet"; a `<select>` with no options is disabled with a hint ("Add a supplier first"); the calendar opens on the current month with every day disabled and "No data yet" under it.
- **Removing the mock data = two steps:** set `DATA_MODE = 'empty'` (or `'live'`), delete `assets/mock/`. Nothing else, because only `api.js` reads that folder and only in `sample` mode. Stage 10 proves it by doing it.
- **Business rules in `live` mode:** stock status, usable stock, suggested quantity and alert counts are computed by `rules.js` from the rows `api.js` returns. `rules.js` is the **reference implementation**. The README ("Connecting a backend") says which numbers the front end computes; if the backend later returns computed fields instead, only `rules.js` changes, and the two must never disagree.
- Rejected: `fetch` of JSON files (a second source of truth); a generic ORM-like client; a service worker.

### C9. Throttling and the "Too many requests" screens
**Honest scope:** front-end throttling is **UX protection, not security**. It stops accidental floods (double-clicks, key repeat, refresh spamming) and gives a clear screen. Anyone can bypass it in devtools. Real rate limiting, account lockout, authentication and CSRF belong to the server, which answers **429 + `Retry-After`**; this front end shows the screens for it.

| Mechanism (in `throttle.js`) | Where | Proposed default (**not decided**, all in `config.js` `LIMITS`) |
|---|---|---|
| Debounce | search boxes | 300 ms |
| Submit guard | every form: the submit button is disabled while sending, and a second submit within the gap is ignored | 1000 ms |
| Request limiter | `api.js`: past the limit no request is made and the panel is shown | 30 requests per 10 s, then wait 10 s |
| Login lock | `page-login.js`: attempts counted per window, then a lock; kept as ONE timestamp in `sessionStorage['ace-login-lock']` so a reload does not reset it | 5 attempts per 60 s, lock 30 s |
| Server 429 | `api.js`: reads `Retry-After` (seconds or an HTTP date), clamps to 1–3600 s | no automatic retry |

All timing uses the real clock (`Date.now()`), never the frozen "now".

**Screens**
- `pages/too-many-requests.html`: full page without sidebar (like login), for a server redirect (`?wait=30`, default 30). Heading "Too many requests", one plain sentence, a visible countdown, a "Try again" button that stays disabled until the countdown ends (then `history.back()`), and a link to the role's start page. No automatic redirect.
- Inline panel (`states.js`, `rateLimitPanel()`): the same content inside a card, used when `api.js` is limited or the server answers 429; it replaces only that card.
- Login: an inline `role="alert"` notice "Too many attempts. Try again in 30 seconds." and the submit disabled for the duration; after a reload the lock is still shown until it ends.
- Accessibility: the visible countdown is `aria-hidden` and updates silently; one `role="status"` line says "Too many requests. You can try again in N seconds." once and "You can try again now." at the end (no per-second announcements); no animation; AA contrast; the Retry button gets focus when it becomes available.
- **Testing without a backend:** the list pages (inventory, orders, purchase-orders, stock-movements, suppliers, users) get a **Refresh** button that re-requests the data (also useful with a live backend). Pressing it 31 times within 10 s must show the panel; when the countdown ends, Retry works. The pure functions (Retry-After parsing, limiter) are also checked by a one-off `node` command.

### C10. Security for a web application (front-end side)
- **CSP:** the meta tag from D2, plus (README "Connecting a backend") the same policy as a header, because a meta tag cannot set `frame-ancestors`. Headers the server must also send: `Content-Security-Policy` with `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, `Permissions-Policy` (camera, microphone, geolocation off), `Strict-Transport-Security` (HTTPS only), `Cache-Control: no-store` for pages after login.
- **Session:** cookie-based, set by the server with `HttpOnly; Secure; SameSite=Lax`, so JavaScript never sees a token. No token, password or role is stored in browser storage. CSRF protection is the server's; the front end only forwards the token from the meta tag (C8).
- **All API data is untrusted:** shown only with `textContent`; links built from data are only a fixed page name plus `?id=` + `encodeURIComponent(id)` where `id` is digits; never an `href`/`src` taken from a data string; never `javascript:` or `data:` URLs.
- **Query values are validated, never echoed:** `id` digits only; `status`, `r`, `reason` from fixed lists; `month` as `YYYY-MM` inside the data range; `wait` an integer clamped to 1–3600. Anything else is treated as missing and shows the normal empty or not-found state. Messages for `reason` come from a fixed map, never from the URL text.
- **Errors never leak:** generic wording only; no stack, no server text, no ids from the server.
- **Forms:** validation attributes plus the "server validates again" comment; the login form is a placeholder that does not read the password; when a backend exists, `login.html` can submit natively to the server's route (`form-action 'self'`) and `page-login.js` then only shows the lock/expired notices.
- **Role hiding** stays cosmetic (documented); in `live` mode the role comes from `me()`, and the server still decides.
- **No third-party code** reaches the browser (no CDN, no npm package); the Tailwind CLI is pinned at build time.

---

## D. Conventions

### D1. Size budget
**Your rule: 1,500 lines is the hard stop for any hand-written file** (HTML, JS, `input.css`, mock data). The old Phase 9 build used the same 1,500 for pages; the difference now is that the shell, icons and sample rows no longer sit inside the pages, so normal files are far smaller.

**Principle:** a file has one nameable job. Line counts are a signal, not the goal. A limit that is too strict makes the coding tool split files, squeeze code or invent helper files, which is the problem this rebuild is meant to avoid. So the usual sizes below are only for noticing when something grew.

Evidence from the Phase 9 files in the same areas: `shell.js` 141 lines (behaviour only), `calendar.js` 251 (three views), `charts.js` + `line-chart.js` 167, `forms.js` 112, `rows.js` 141. A 300-line page limit or a 150-line script limit would be unrealistic for the shell, charts and calendar, which is why they are not used.

| File kind | Usual size (no note needed) | Above usual: keep the file, one-line note in the stage report | Hard stop: ask me |
|---|---|---|---|
| Page HTML | up to 300 | 301 – 1,500 | over 1,500 |
| Page script `page-*.js` | up to 250 | 251 – 1,500 | over 1,500 |
| Shared library JS | up to 300 | 301 – 1,500 | over 1,500 |
| `tools/input.css` | up to 250 | 251 – 1,500 | over 1,500 |
| Mock data files | up to 500 | 501 – 1,500 | over 1,500 (one topic per file) |
| Generated (`tailwind.css`, `package-lock.json`) | none | none | none |

**Expected sizes** (estimates from the Phase 9 equivalents, not measured): `shell.js` ~200, `charts.js` ~220, `calendar.js` ~190, `states.js` ~140, `api.js` ~140, `throttle.js` ~110, `rules.js` ~110, `reports-config.js` ~170, `page-dashboard.js` ~190, `page-menu.js` ~170, `page-reports.js` ~150, `dashboard.html` ~200. Most other files should be well under 150. A file well above its expected size is worth one line in the report ("why").

**Rules**
1. **Above usual size:** keep the file, add one line to the stage report: file, lines, why it is still one job. No asking needed.
2. **Hard stop (1,500):** stop at the end of the stage and ask, offering: (a) accept as is, (b) a split along a real seam (name, what moves, who imports it, new file total), (c) cut scope.
3. **A split is allowed only when** the new file has a name that states one job **and** at least two other files import it, **or** the remaining file mixes two unrelated jobs. Splitting to get under a number is not a reason.
4. **At most 3 extra files in total** may be added by splitting (74 → 77). Anything that is not a split of a listed file (a new feature, helper or document) needs asking first. Every split is reported with the running total.
5. **Forbidden file names and habits:** `utils.js`, `helpers.js`, `common.js`, `misc.js` (junk drawers); one-line-per-statement squeezing, removed comments or removed blank lines to fit; minified-style code. Readability is the purpose of the budget.
6. Before adding a file, first ask whether the feature can be simpler.

### D2. Page layout (every page)
Header comment (≤6 lines: purpose, roles, script, query keys), then:
```html
<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'">
<title>Inventory · Ace Bistro SCM</title>
<link rel="icon" href="../assets/favicon.svg"><link rel="stylesheet" href="../assets/tailwind.css"></head>
<body class="bg-slate-50 text-slate-900" data-roles="admin kitchen inventory procurement">
<a href="#main" class="sr-only focus:not-sr-only">Skip to main content</a><div id="shell"></div>
<main id="main" class="lg:pl-64 pt-16"><noscript>This app needs JavaScript.</noscript> <h1>…</h1> <section aria-labelledby="…"><h2 id="…">…</h2></section></main>
<script type="module" src="../assets/js/shell.js"></script><script type="module" src="../assets/js/page-inventory.js"></script></body></html>
```
- `login.html` and `too-many-requests.html` have no `#shell`, no `data-roles` and no shell script tag; `access-denied.html` has the shell tag and no page script.
- One `<h1>`; each card is a `<section>` with an `<h2>`; sub-parts use `<h3>`; no skipped levels.
- Tables: `<caption class="sr-only">`, `<th scope="col">`; wrapped in a scrolling region (`overflow-x-auto`, `tabindex="0"`, `role="region"`, `aria-label`).
- Forms: every field has a visible `<label for>`; help and error text linked with `aria-describedby`; `type`, `autocomplete`, `maxlength`, `pattern`, `required` where they apply, plus the comment `<!-- Client-side checks are for convenience only; the real validation will be on the server. -->`.
- Dynamic parts are empty containers with an `id` (`<tbody id="stock-rows">`); the script fills them.

### D3. JavaScript
**ES modules, not classic scripts.** Reason: `import` lets the helpers and `api.js` be shared without globals (the old `window.Ace` object), and each page script states what it uses on its first lines. Cost: they run over http only (Live Preview is http) and use top-level `await` (all current browsers). A page script always has this shape, one `load()` per card, so one card can fail without the others:
```js
import { list } from './api.js';
import { load } from './states.js';
import { statusOf } from './rules.js';
import { renderRows } from './table.js';
await load('#stock-card', async () => {           // shows "loading", then the right panel if it fails
  const [ingredients, inventory] = await Promise.all([list('ingredients'), list('inventory')]);
  renderRows(document.querySelector('#stock-rows'), ingredients.map(i => ({ ...i, status: statusOf(i, inventory) })), columns, 'No ingredients yet.');
});
```
- No globals, no `window.*`, no inline handlers; events are attached in the page script. Data comes **only** from `api.js`; no import from `assets/mock/` outside `api.js`.
- Markup is built only through `el()` / `icon()` / `badge()` / `bar()` in `dom.js`, which use `createElement` and `textContent`. **Forbidden anywhere:** `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, `setAttribute('style', …)`.
- No abstraction until something repeats three times. Allowed helpers are the ones in the tree; any other file follows the rules in D1 (no `utils.js`-style drawers).
- **Dates** are `YYYY-MM-DD` strings, compared as strings. Date arithmetic and weekdays use `Date.UTC` and `getUTC…`. Never `new Date('2026-11-01')` with a local getter: tested, in a US time zone it returns Saturday for Sunday 1 Nov 2026 and the calendar would be off by a day.
- **Node-testable modules:** `config.js`, `rules.js`, `api.js`, `throttle.js` and the mock files must not touch `window`, `document`, `location` or `sessionStorage` when they are imported; browser access happens only inside functions. This lets the stage-1 checks run as one-off `node` commands.
- **Styles from JS:** only the tooltip in `charts.js` may set `el.style.left/top`. No `setAttribute('style', …)`, no `cssText`, no `style=` in any markup. Bar widths are SVG `<rect width>`.
- Mock-only values outside `assets/mock/`: the frozen "now" in `config.js` is the single allowed one, marked `// MOCK` (it is unused in `empty` and `live` mode).
- Comments: every JS file starts with 2–4 lines (purpose, what it imports, what it exports). A comment above each chart/table call names its data array.

### D4. `@apply` classes (maximum 8, each justified)
`btn`, `btn-primary`, `btn-secondary` (buttons are on every page and built from JS); `card` (every panel); `input` (every form field); `badge` (every status); `data-table` (every table's head and cell spacing). That is 7. Each class lists its own utilities in full (no class applies another class: tested, v4 rejects it). Anything else is a Tailwind utility in the markup.

### D5. Status labels and colours (one ladder)
Out of Stock (red-900 on red-100, the darkest) → Critical (red-700 on red-50) → Low Stock (amber-800 on amber-50) → Near-Expiry (orange-800 on orange-50) → In Stock (green-800 on green-50). Always a dot **and** the text, never colour alone. The design image uses some pale-on-pale text that likely fails AA; where the image fails, darken the text and report it.

---

## E. Security and accessibility checklist (checkable)

**Security**
- [ ] Every page has the CSP meta tag from D2. The browser console shows no CSP violation on any page.
- [ ] No inline `<script>` (also not `<script type="module">` without `src`); no `on…=` attributes; no `style=` attribute in any HTML; no `setAttribute('style', …)` or `cssText`; the only style set from JS is the tooltip's `left/top` in `charts.js` (`audit 2` and `audit 6`).
- [ ] No `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval` in `assets/js` (`audit 1`).
- [ ] No third-party host anywhere: no CDN, no Google Fonts, no external image. Network panel shows only same-origin requests.
- [ ] Any `target="_blank"` has `rel="noopener noreferrer"` (expected: none).
- [ ] No secret, key, token, or real password in any file. Sample users have no password field in the data.
- [ ] Nothing is stored except one `sessionStorage` timestamp for the login lock (below). No `localStorage`, no cookies written by JS. Query strings carry only `id`, `status`, `r`, `month`, `reason`, `wait`.
- [ ] `login.html` does not authenticate: submit is stopped, the password is never read, stored or sent, the page says "Prototype: sign-in is not connected" and offers a link to the role's first page.
- [ ] Every form: `type`, `autocomplete`, `maxlength`, `pattern`, `required` where they apply, and the comment that the real validation will be on the server.
- [ ] Role hiding is cosmetic: stated in `config.js`, the README, `users.html` and `access-denied.html` ("a real server must enforce this").
- [ ] Picture upload accepts only JPEG, PNG, WebP, up to 2 MB, checked by `file.type` and `file.size`; the error is shown as text; the preview object URL is revoked.
- [ ] Throttling: debounce on search, submit guard on every form, request limiter in `api.js`, login lock; values come from `config.js` `LIMITS`. The README says plainly that this is UX only and the server must rate-limit.
- [ ] `too-many-requests.html` and the inline panel work: countdown, Retry disabled until the end, no automatic retry, one status announcement at start and one at the end.
- [ ] Login lock survives a reload and ends on time; the only `sessionStorage` key is `ace-login-lock` (a timestamp). No other storage of any kind.
- [ ] 401 → login with the "expired" notice; 403 → access-denied; 404, 5xx and network errors → a generic panel with Retry. No server text is shown raw.
- [ ] Query values are validated as in C10; an invalid `id`, `r`, `status`, `month`, `reason` or `wait` never reaches the page text.
- [ ] Links built from data use only a fixed page name + `encodeURIComponent(id)`; no `href`/`src` comes straight from data.
- [ ] README has "Connecting a backend" (headers, cookie flags, CSRF, 429 + `Retry-After`, the `api.js` contract, which numbers `rules.js` computes and that it is the reference, the EXTRA fields the pages expect) and "Removing the mock data".
- [ ] Only the two pinned devDependencies exist; `package-lock.json` is committed; `npm audit` is run at stage 10 and the result is reported.

**Accessibility**
- [ ] Landmarks on every page: `header`, `nav` (labelled), `main`, one skip link; `<html lang="en">`.
- [ ] One `h1`; no skipped heading levels.
- [ ] Every control has a visible label or an `aria-label`; icon-only buttons have `aria-label`.
- [ ] The active sidebar item has `aria-current="page"`; the result count of a filtered list ("Showing 7 of 32") is in an `aria-live="polite"` region; each page has a `<noscript>` message.
- [ ] Visible focus ring on every interactive element (set once in `input.css`); full keyboard use: sidebar, Alerts panel (Escape closes and returns focus), dialogs, tabs/filters, charts (arrows), calendar (arrows, PageUp/PageDown).
- [ ] WCAG AA contrast (4.5:1 text, 3:1 large text and icons) for text, badges, chart marks, dimmed calendar days and disabled states. Checked with a contrast tool, not by eye.
- [ ] `prefers-reduced-motion: reduce` switches off all transitions and animations (one rule in `input.css`).
- [ ] Every chart has an `sr-only` table; every status has text, not colour only.
- [ ] Checked at **1440, 1024 and 390 px**: no horizontal page scroll, tap targets ≥44 px at 390, sidebar drawer works.
- [ ] Empty states (every page in `empty` mode): readable text, a next action where the role may act, no `NaN`/`undefined`, focus order still sensible.

**Audit commands (run at the end of every stage; paste the result)**
```
grep -rnE "innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function" pages assets/js        # audit 1: expect nothing
grep -rnE ' style=| on[a-z]+=' pages; grep -rnP '<script(?![^>]*\bsrc=)' pages                              # audit 2: expect nothing
grep -rnE "https?://|localStorage|sessionStorage" pages assets/js                                            # audit 3: only the login-lock key in throttle.js and strings you can explain
grep -rnE "₱ ?[0-9]|PO-[0-9]|FreshMart|Santos|Riverside|Adobo|Chicken" pages assets/js tools | grep -v MOCK  # audit 4: no sample value outside assets/mock (update the names from the approved data after stage 1)
grep -rn "assets/mock\|/mock/" pages assets/js | grep -v "^assets/js/api.js"                                # audit 5: only api.js may touch the mock folder: expect nothing
grep -rnE "setAttribute\('style'|cssText|\.style\." assets/js                                              # audit 6: expect only the tooltip lines in charts.js
wc -l pages/*.html assets/js/*.js tools/input.css | sort -n | tail                                           # size budget (D1): note files above usual size; stop at 1,500
git status --short                                                                                           # only project files
```
Link check (stage 10): list every `href="….html` in `pages/` and every `href` string in `config.js` and `page-*.js`; each target must exist in `pages/`; each page must be the target of at least one link.

---

## F. Build order

Each stage ends with: audits run, the three widths checked, `npm run css` run if classes were added, files above their usual size (D1) listed with a reason, `git status` read, one commit. Each is previewable in Phoenix Code Live Preview. **Every stage's acceptance also includes:** (a) each page of the stage opened with `DATA_MODE = 'empty'` shows its empty states with no console error and no `NaN`/`undefined`; (b) where the page has a Refresh button, 31 quick presses show the "Too many requests" panel and Retry works afterwards.

| Stage | Builds | Acceptance checks |
|---|---|---|
| **0 Foundation proof** | Repo, `.gitignore`, README stub, `package.json` + lockfile, `tools/input.css`, compiled `tailwind.css`, check that the starter files are in place (fonts, `OFL.txt`, `docs/`), `icons.svg`, `favicon.svg`, `config.js`, `dom.js`, `format.js`, and a first `pages/login.html` (layout only) | `npm install` then `npm run css` work; Opens in Live Preview from `pages/login.html`; Inter loads from `assets/fonts` (Network panel); sprite icons show; module script runs; **CSP meta does not break Live Preview** (if it does, report exactly what broke, do not drop the CSP silently); no console errors; `git status` shows no `node_modules` and no junk |
| **1 Data gate + data seam** | `assets/mock/*` (7 files), `rules.js`, `api.js`, `throttle.js`. No pages. | One-off `node` commands (not committed) print the Appendix 2 checks and all pass: 32 ingredients, low-stock 6, near-expiry 4, alerts 10, open POs 3 (2 awaiting delivery), suggested quantities equal the image, Nov purchases ₱46,850, daily 6 Nov = ₱12,480. `api.js` with a stub `fetch`: 200 returns rows; 401, 403, 404 map to the right action; 429 with `Retry-After: 30` and with an HTTP date both give the right wait (clamped 1–3600); 31 calls inside 10 s trip the limiter; `empty` mode returns `[]` for every resource and `rules.js` gives zero counts without errors. The report ends with the audit-4 pattern built from the approved names. **Stop and show me the dataset table; wait for approval** (the rows marked "not decided" are proposed by you, approved by me). |
| **2 Shell + login + 429** | `shell.js`, `states.js`, `form.js`, final `login.html` + `page-login.js`, `access-denied.html`, `too-many-requests.html` + `page-too-many-requests.js` | All 5 roles by changing `ROLE`: sidebar counts 9 / 2 / 2 / 3 / 5; first pages correct; `aria-current` on the active item; Alerts badge 10 for admin (0 in `empty` mode); Escape and focus return; drawer at 390 px; no layout shift on load; a blocked role lands on access-denied. Login: the 6th attempt inside 60 s shows the lock notice, the button stays disabled, a reload keeps the lock, it ends on time; `login.html?reason=expired` shows the fixed notice. `too-many-requests.html?wait=5` counts down, enables Retry at 0; `?wait=abc` and `?wait=99999` fall back / clamp. |
| **3 Dashboard** | `dashboard.html`, `page-dashboard.js`, `table.js`, `charts.js` | Side by side with `dashboard-design.jpg` at 1440; every number equals the image (except the three badges in Appendix 2, listed); the Daily/Monthly toggle; chart tooltip by mouse and keyboard; sr-only tables; all KPI/row links work; page and script sizes reported against D1 |
| **4 Inventory module** | `inventory`, `inventory-item`, `ingredient-form`, `stock-movements` + their scripts, `dialog.js` | Filters by `?status=`; the movement dialog (type select; Kitchen sees wastage only); status badge and the 2× green bar follow `rules.js`; form validation messages; "nothing saved" message; `ingredient-form` and `stock-movements` blocked for Kitchen and Procurement |
| **5 Menu + Orders** | `menu`, `orders` + scripts, `upload.js` | Recipe dialog; admin-only add/edit; upload accepts JPEG/PNG/WebP ≤2 MB and rejects others with text; Orders is read-only with an order dialog (items + payment) |
| **6 Suppliers + Procurement** | `suppliers`, `supplier-detail`, `procurement`, `purchase-orders`, `purchase-order-detail`, `receiving` + scripts | Purchase list equals the dashboard's Suggested Purchase Quantities; create-PO dialog; PO print layout; receiving updates the on-screen "incoming" figure only (nothing stored); Procurement role is read-only on stock |
| **7 Demand Estimation** | `demand` + script | 7-day forecast table; the same suggested quantities as Procurement and the dashboard (one function); chart with sr-only table |
| **8 Calendar + Reports** | `calendar.js`, `reports.html`, `reports-config.js`, `page-reports.js` | Ten reports reachable by `?r=`; the list follows the role table in section A (Administrator 10, Inventory 4, Procurement 6); calendar on the 5 flow reports; month always 42 cells, dimmed neighbours, today circle; Sunday 1 Nov 2026 is in the first row under "Sun" whatever the computer's time zone (test with a US time zone); keyboard; print shows only the chosen report |
| **9 User Management** | `users.html`, `page-users.js` | Accounts table, add/edit dialog (admin), role access table with page links, cosmetic-only note |
| **10 Final pass** | README ("Beyond the proposal", "Removing the mock data", "Connecting a backend"), sweeps | All audits (1–5) clean; link check passes (no orphans); 1440/1024/390 on every page; contrast check; **remove-mock drill:** delete `assets/mock/`, set `DATA_MODE = 'empty'`, open all 19 pages, all load without errors (then restore the folder from git); `npm audit` result reported; every checklist item in E ticked or listed as not done; file list equals section B (extra files = none) |

---

## G. Risks and what could still over-complicate the build

1. **Live Preview vs strict CSP.** Phoenix Code injects its own helper into previewed pages; a strict `script-src 'self'` might block it. Test in stage 0. Do not weaken the CSP without telling me.
2. **Sprite `<use>`** may be refused by Live Preview; fallback in C3.
3. **Image numbers are not all consistent with each other.** The five dishes alone sold 128 portions "today", yet today's sales are ₱12,480, so the average dish price must be below about ₱97 for those five. Suggested quantities (12 kg, 10 L, …) do not show their inputs. Calibration is done in the data gate and shown to me; nothing is invented silently (Appendix 2).
4. **A dashboard that grows.** The 1,000-line page returns if markup is written by hand again. Keep panels as empty containers filled from data.
5. **`reports.js` becoming a mini-framework.** It must stay a plain renderer of `reports-config.js`. If a report needs special markup, ask me before adding a special case.
6. **Tailwind classes built in JS** are invisible to the scan (C1 rule).
7. **Tailwind v4 output uses modern CSS** (`@layer`, `color-mix`). Fine in current Chromium/WebKit; stage 0 confirms Phoenix Code's preview renders it.
8. **File creep.** 74 files is the plan; at most 3 more, and only as splits under D1. Any other new file needs asking. The risk in the other direction (a strict limit forcing splits and squeezing) is handled by the 1,500-line stop and the D1 usual sizes.
9. **Role guard and print.** Role hiding is only cosmetic; if it starts to look like real security, the README wording is wrong.
10. **Nothing is saved.** Users may think forms are broken. The message "Prototype: nothing was saved" must be on every form result.
11. **Throttling mistaken for security.** It is a courtesy. If the README or the UI ever implies the system is protected from abuse by it, the wording is wrong.
12. **The login lock is clearable** (devtools, a private window). Acceptable because it only stores a timestamp and the server must enforce the real lock.
13. **The `live` branch cannot be tested without a backend.** Only a stub `fetch` in a one-off `node` command exercises it. The contract is a proposal; keep `api.js` inside its size budget (about 140 lines expected) so changing it stays one file.
14. **Empty states multiply screens.** Every list, KPI, chart, select and calendar needs one. They must all come from `states.js`/`table.js`; a bespoke empty design on a page is a signal to stop and ask.
15. **Top-level `await` and dynamic `import()`** need http and a current browser; confirmed in stage 0 and 1 on Phoenix Code's preview.
16. **Squeezing code to fit a number.** If a file above its usual size looks dense or comment-free, that is a defect even if the line count passes.
17. **`npm install` needs internet** once, and `package-lock.json` must stay in git or the build is no longer reproducible.

---

## H. Open points (a default is applied; tell me if it is wrong)

1. **Calendars:** month calendar on the 5 flow reports only; no Year heat-map; snapshot reports get an "as of" date. (This drops part of the Phase 7 request.)
2. **Reports:** one `reports.html` with ten views instead of ten files.
3. **Tree:** flat `pages/` (so every link is just `inventory.html`) instead of one folder per module (`../../` paths and a path prefix on every page).
4. **Dish pictures:** none in the sample data; a neutral tile with a utensils icon; the upload preview shows pictures. (The 15 old SVG pictures do not match the image's dishes.)
5. **Suggested-quantity rounding:** not decided. Default: no rounding in `rules.js`; the dataset is calibrated so the image's six quantities come out whole; other rows show one decimal.
6. **PO statuses:** from the image: Awaiting Delivery, Ordered. Proposed additions: Draft, Received, Cancelled. Not decided: "Partially received".
7. **Forecast horizon:** 7 days (carried from Phase 9).
8. **Order statuses:** proposed Pending, Completed, Cancelled.
9. **Throttle numbers:** debounce 300 ms, submit gap 1000 ms, 30 requests per 10 s, login 5 per 60 s with a 30 s lock. Proposed, not decided; they live in one object in `config.js`.
10. **Storage exception:** the login lock is kept in `sessionStorage` as one timestamp (otherwise a reload resets it). Default: yes. Say so if you want zero browser storage; the lock then resets on reload.
11. **`not-found` and `server-error` pages:** default none (404 and 5xx are inline panels; a real server serves its own). Say if you want standalone pages.
12. **Refresh button** on six list pages: needed to test the limiter without a backend; also useful with one.
13. **API contract** (`GET {API_BASE}<name>` returning ERD-field rows, `send`, `{ field: message }` errors, `X-CSRF-Token`): a proposal for the backend developer to confirm or change.
14. **Size budget (D1):** the hard stop is your 1,500 lines; the usual sizes below it (300 / 250 / 300 / 250 / 500) are my proposal from the Phase 9 file sizes; adjust after stage 3 if the real files show something different.

---

## Appendix 1 — ERD field names (proposal Figure 4)

Data keys and form `name=` use these exactly.

| Entity (data array) | Fields |
|---|---|
| `menu_item` (`menuItems`) | `item_id`, `name`, `category`, `price`, `availability` |
| `recipe` (`recipes`) | `recipe_id`, `item_id`, `ingredient_id`, `quantity_used`, `unit` |
| `ingredient` (`ingredients`) | `ingredient_id`, `name`, `unit`, `reorder_level` |
| `inventory` (`inventory`) | `inventory_id`, `ingredient_id`, `current_quantity`, `expiry_date` (one row per batch; the stock of an ingredient is the sum of its batches) |
| `inventory_transaction` (`inventoryTransactions`) | `transaction_id`, `ingredient_id`, `user_id`, `transaction_type`, `quantity`, `transaction_date` |
| `supplier` (`suppliers`) | `supplier_id`, `name`, `contact`, `lead_time_days` |
| `supplier_item` (`supplierItems`) | `supplier_item_id`, `supplier_id`, `ingredient_id`, `unit_price`, `price_recorded_at` |
| `purchase_order` (`purchaseOrders`) | `po_id` (shown as `PO-` + number, e.g. 1042), `supplier_id`, `created_by`, `order_date`, `status`, `received_date` |
| `purchase_order_item` (`purchaseOrderItems`) | `po_item_id`, `po_id`, `ingredient_id`, `quantity`, `unit_cost` |
| `customer_order` (`customerOrders`) | `order_id`, `user_id`, `order_type`, `total`, `status`, `order_datetime` |
| `order_item` (`orderItems`) | `order_item_id`, `order_id`, `item_id`, `quantity`, `unit_price` |
| `payment` (`payments`) | `payment_id`, `order_id`, `amount`, `payment_method`, `payment_date` |
| `user_account` (`userAccounts`) | `user_id`, `name`, `role`, `username`, `password_hash` (never filled in the front end), `created_at` |

**EXTRA fields (not in the proposal ERD).** Each is marked `EXTRA (not in the proposal ERD)` in a comment where it is used and listed once in the README under "Beyond the proposal":
- `ingredient.daily_use`: stand-in for the 7-day average of stock-out transactions (Demand Estimation).
- `inventory_transaction.reason`: wastage reason (Spoilage, Expired, Preparation waste, Damaged).
- `purchase_order.expected_delivery` (the image says "Deliveries expected 7–8 Nov"); `purchase_order_item.quantity_received` and `unit_cost_received` (receiving records the actual quantity and price paid, §3).
- `user_account.is_active` (deactivate instead of delete).
- Tables `daily` (`date`, `sales`, `orders`, `portions`, `purchases`, `wastage`, `usage`) and `monthly` (`month`, `sales`): stand-ins for report queries that a real database would compute.
- Not in the ERD and not built: `kitchen_ticket`, receipt, `customer`.

## Appendix 2 — The one mock dataset (lives only in `assets/mock/`; in `empty` and `live` modes none of it exists)

**Rule:** a value comes from (1) the dashboard image, else (2) the Phase 9 pages where it does not conflict with the image, else (3) "not decided", which the coding tool proposes in stage 1 and I approve. Nothing else is typed.

**Important:** the Phase 9 data and the image are different datasets (different ingredient, dish and supplier names, PO numbers). The image wins. Phase 9 names may be reused only to fill rows the image does not define.

**Fixed by the image**
- Frozen now (`sample` mode only; `empty` and `live` use the real clock; the one constant in `config.js`, marked `// MOCK`): Friday 6 November 2026, 11:30 AM. Header date "Friday, 6 November 2026". Dates in tables as `07 Nov 2026`.
- Chip: "AO · Administrator / Owner" (initials of the role label for every role). Alerts: 10.
- KPIs: Today's Sales ₱12,480 ("+8% vs yesterday"); Low-Stock Ingredients 6; Pending Purchase Orders 3 ("2 awaiting delivery"); Near-Expiry Items 4 ("Use within the next 3 days").
- 32 ingredients in total; "7 of 32" shown, "6 ingredients need restocking".
- The seven table rows:

| Ingredient | Unit | Stock | Reorder | Expiry | Label in image | Label by the rules |
|---|---|---|---|---|---|---|
| Chicken Thigh | kg | 4.0 | 6.0 | 07 Nov 2026 | Low Stock | Low Stock |
| Rice | kg | 18.0 | 10.0 | 30 Jan 2027 | In Stock | In Stock |
| Cooking Oil | L | 2.0 | 5.0 | 15 Feb 2027 | Low Stock | **Critical** (2 < 2.5) |
| Eggs | tray | 1 | 3 | 08 Nov 2026 | Low Stock | **Critical** (1 < 1.5) |
| Pork Belly | kg | 0.0 | 4.0 | — | Critical | **Out of Stock** (0) |
| Tomatoes | kg | 3.0 | 2.0 | 06 Nov 2026 | Near-Expiry | Near-Expiry |
| Soft Drinks | pcs | 48 | 24 | 12 Mar 2027 | In Stock | In Stock |

- Near-expiry panel: Tomatoes 3 kg (Today), Chicken Thigh 4 kg (7 Nov), Eggs 1 tray (8 Nov), Milk 2 L (9 Nov). "Wastage this week ₱380."
- Suggested Purchase Quantities: Chicken Thigh 12 kg, Cooking Oil 10 L, Eggs 8 trays, Pork Belly 8 kg, Onions 5 kg, Garlic 3 kg.
- Open POs: PO-1042 FreshMart Meat Supply (Awaiting Delivery), PO-1043 Santos Dry Goods (Ordered), PO-1044 Riverside Produce (Awaiting Delivery); "3 open orders • Deliveries expected 7–8 Nov".
- Best-selling (portions today): Chicken Adobo 42, Sinigang na Baboy 31, Pork Sisig 26, Garlic Rice 24; slow-moving: Fish Escabeche 5. Bars are relative to the highest.
- Sales trend: 31 Oct – 6 Nov, y-axis ₱0 to ₱15k, last point ₱12,480. Only 6 Nov is exact; 5 Nov is about ₱11,556 (from "+8%"); the other days are read from the line and are "not decided".
- Purchase History: ₱46,850 "November to date"; daily bars for 1–6 Nov (6 highlighted as today); "Latest · Santos Dry Goods ₱8,800".

**Rules (all in `rules.js`, nowhere else)**
- A batch with `expiry_date` before today is expired; a batch expiring **today** still counts (Tomatoes 3 kg, 06 Nov). Usable stock = sum of non-expired batches.
- Status, first match wins: **Out of Stock** (usable = 0) → **Critical** (usable < 50% of `reorder_level`) → **Low Stock** (usable ≤ `reorder_level`) → **Near-Expiry** (a batch with quantity > 0 expires within 3 days: today to 9 Nov) → **In Stock**.
- Well stocked (green bar): usable ≥ 2 × `reorder_level` (constant in `config.js`).
- Low-Stock count = ingredients that are Out of Stock, Critical or Low (usable ≤ reorder). Near-Expiry count = ingredients with a batch expiring within 3 days, whatever their status. **Alerts badge = Low-Stock count + Near-Expiry count** (6 + 4 = 10; an ingredient that is both counts in both; this is my reading of the image).
- Pending POs = status Ordered or Awaiting Delivery. Incoming stock = open-PO lines not yet received.
- Suggested quantity = max(0, forecast demand + safety stock − usable stock − incoming stock); forecast demand = `daily_use` × 7; safety stock = one day = `daily_use`.
- Purchase spending "November to date" = sum of PO totals (quantity × unit_cost) for non-draft, non-cancelled POs dated 1–6 Nov.

**Constraints on the rows that are "not decided" (checked in stage 1)**
- 32 ingredients: the 7 in the table, Milk, Onions, Garlic (named by the image), plus 22 more. Phase 9 names may be reused (Shrimp, Chicken breast, Bangus, Cabbage, Ground beef, Flour, Bottled water, Butter, Cheese, Coffee beans, Pancit noodles, Potato, Salt…); their values are proposed to me.
- Exactly 6 ingredients are at or below reorder: the 4 above (Chicken Thigh, Cooking Oil, Eggs, Pork Belly) + 2 more; exactly 4 have a batch expiring 6–9 Nov (Tomatoes, Chicken Thigh, Eggs, Milk) and no other.
- `daily_use` and incoming stock are chosen so the formula returns the image's six quantities.
- Dish prices are chosen so that today's orders total ₱12,480 and the five dishes keep their portions; flagged in G3 if impossible.
- Suppliers: the 3 named in the image + 2 proposed. Users: Phase 9's 7 sample users may be reused (Carl John `carljohn` as Administrator, 2 cashiers, 1 kitchen, 1 inventory, 1 procurement, 1 inactive).
- `daily`: 1 Oct – 6 Nov 2026 (37 rows). `monthly`: 6 months, with Oct = the sum of `daily` for October and Nov = the sum to date.
- Orders: the 20 most recent orders (with items and payment); the sales total comes from `daily`, not from adding the 20.
- Not decided and proposed at stage 1: PO history below PO-1042, supplier prices, stock movements (about 25 rows, including wastage that adds to ₱380 for the week ending 6 Nov).
