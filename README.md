# Ace Bistro Supply Chain Management System (Front End)

Front-end prototype for the **Ace Bistro SCMS** BSIS course project (Filipino restaurant supply chain management). Built with HTML, Tailwind CSS v4, and vanilla JavaScript (ES modules) with self-hosted Inter fonts and an SVG icon sprite.

## Opening the project

1. Open this folder in **Phoenix Code** (or any local static HTTP server) and start **Live Preview**.
2. Entry page: `pages/login.html` (or `pages/dashboard.html`).
3. Because the project uses ES modules (`<script type="module">`), it must be opened over `http://` (Live Preview), not via `file://` double-click.

## Rebuilding the CSS

Tailwind CSS v4 CLI is the only build-time dependency. Nothing from `npm` reaches the browser, and the compiled `assets/tailwind.css` is committed to git.

```bash
npm install
npm run css
```

## Role switching and security scope

- **Demo role:** Change `export const ROLE = 'admin'` in `assets/js/config.js` (`'admin'`, `'cashier'`, `'kitchen'`, `'inventory'`, `'procurement'`).
- **Role hiding is cosmetic only:** Hiding sidebar items, buttons, and pages on the client is for UI demonstration only. A real backend server must enforce authentication and role-based access control on every route.
- **Throttling is UX protection only:** Client-side debounce, submit guards, request limiting, and the login lock prevent accidental floods. Real rate limiting (`429 Too Many Requests` + `Retry-After`) belongs on the server.

## Removing the mock data

1. In `assets/js/config.js`, set `DATA_MODE = 'empty'` (or `'live'`).
2. Delete the `assets/mock/` folder.

Only `assets/js/api.js` reads `assets/mock/`, and only when `DATA_MODE === 'sample'`.

## Connecting a backend

Full backend integration details (HTTP security headers, cookie flags, CSRF forwarding, `api.js` route contract, `rules.js` reference calculations, and `429` handling) are documented here and finalized in Stage 10.

## Beyond the proposal

Fields and stand-in tables added beyond Figure 4 of the proposal ERD (`daily_use`, `reason`, `expected_delivery`, `quantity_received`, `unit_cost_received`, `is_active`, `daily`, `monthly`) are marked `EXTRA (not in the proposal ERD)` in code and summarized here in Stage 10.
