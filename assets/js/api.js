// Single data seam: list, get, send, me, and refresh across sample, empty, and live modes.
// Imports: API_BASE, DATA_MODE, ROLE from ./config.js; parseRetryAfter, requestLimiter, resetRequestLimiter from ./throttle.js.
// Exports: list, get, send, me, refresh, configureApi.

import { API_BASE, DATA_MODE, ROLE } from './config.js';
import { parseRetryAfter, requestLimiter, resetRequestLimiter } from './throttle.js';

const RESOURCE_MAP = {
  ingredients: { file: 'stock.js', key: 'ingredient_id' },
  inventory: { file: 'stock.js', key: 'inventory_id' },
  inventoryTransactions: { file: 'moves.js', key: 'transaction_id' },
  menuItems: { file: 'menu.js', key: 'item_id' },
  recipes: { file: 'menu.js', key: 'recipe_id' },
  customerOrders: { file: 'orders.js', key: 'order_id' },
  orderItems: { file: 'orders.js', key: 'order_item_id' },
  payments: { file: 'orders.js', key: 'payment_id' },
  suppliers: { file: 'buying.js', key: 'supplier_id' },
  supplierItems: { file: 'buying.js', key: 'supplier_item_id' },
  purchaseOrders: { file: 'buying.js', key: 'po_id' },
  purchaseOrderItems: { file: 'buying.js', key: 'po_item_id' },
  userAccounts: { file: 'people.js', key: 'user_id' },
  daily: { file: 'daily.js', key: 'date' },
  monthly: { file: 'daily.js', key: 'month' },
  portionsToday: { file: 'daily.js', key: 'item_id' }
};

let activeMode = DATA_MODE;
let customFetch = null;
const cache = new Map();

export function configureApi({ mode = DATA_MODE, fetchImpl = null, resetLimit = false } = {}) {
  activeMode = mode;
  customFetch = fetchImpl;
  cache.clear();
  if (resetLimit) resetRequestLimiter();
}

export function refresh() {
  cache.clear();
}

function checkRateLimit() {
  const check = requestLimiter.check();
  if (!check.allowed) {
    const err = new Error('Too many requests');
    err.status = 429;
    err.code = 'RATE_LIMITED';
    err.waitSeconds = check.waitSeconds;
    throw err;
  }
}

function getCsrfToken() {
  if (typeof document === 'undefined') return '';
  const meta = document.querySelector('meta[name="csrf-token"]');
  return meta ? String(meta.getAttribute('content') || '').trim() : '';
}

function navigateOnAuthError(target) {
  if (typeof location !== 'undefined' && typeof location.assign === 'function') {
    location.assign(target);
  }
}

async function handleLiveResponse(res) {
  if (res.status >= 200 && res.status < 300) {
    return await res.json();
  }
  if (res.status === 401) {
    const redirect = 'login.html?reason=expired';
    navigateOnAuthError(redirect);
    const err = new Error('Session expired');
    err.status = 401;
    err.code = 'UNAUTHORIZED';
    err.redirect = redirect;
    throw err;
  }
  if (res.status === 403) {
    const redirect = 'access-denied.html';
    navigateOnAuthError(redirect);
    const err = new Error('Access denied');
    err.status = 403;
    err.code = 'FORBIDDEN';
    err.redirect = redirect;
    throw err;
  }
  if (res.status === 404) {
    const err = new Error('Record not found');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (res.status === 429) {
    const retryHeader = res.headers && typeof res.headers.get === 'function'
      ? res.headers.get('Retry-After')
      : null;
    const waitSeconds = parseRetryAfter(retryHeader);
    const err = new Error('Too many requests');
    err.status = 429;
    err.code = 'RATE_LIMITED';
    err.waitSeconds = waitSeconds;
    throw err;
  }
  let fields = null;
  if (res.status === 400 || res.status === 422) {
    try {
      const body = await res.json();
      if (body && typeof body === 'object' && !Array.isArray(body)) fields = body;
    } catch {
      fields = null;
    }
  }
  const err = new Error('Request could not be completed');
  err.status = res.status || 500;
  err.code = fields ? 'VALIDATION_ERROR' : 'SERVER_ERROR';
  err.fields = fields;
  throw err;
}

async function fetchLive(path, options = {}) {
  const fn = customFetch || (typeof fetch === 'function' ? fetch : null);
  if (!fn) {
    const err = new Error('Network unavailable');
    err.status = 503;
    err.code = 'SERVER_ERROR';
    throw err;
  }
  let res;
  try {
    res = await fn(`${API_BASE}${path}`, { credentials: 'same-origin', ...options });
  } catch {
    const err = new Error('Network unavailable');
    err.status = 503;
    err.code = 'SERVER_ERROR';
    throw err;
  }
  return await handleLiveResponse(res);
}

export async function list(name) {
  const meta = RESOURCE_MAP[name];
  if (!meta) {
    const err = new Error('Unknown resource');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (cache.has(name)) {
    return cache.get(name);
  }
  checkRateLimit();
  const promise = (async () => {
    if (activeMode === 'empty') {
      return [];
    }
    if (activeMode === 'sample') {
      const mod = await import(`../mock/${meta.file}`);
      const rows = mod[name];
      return Array.isArray(rows) ? rows.map((r) => ({ ...r })) : [];
    }
    return await fetchLive(name);
  })();
  cache.set(name, promise);
  try {
    return await promise;
  } catch (err) {
    cache.delete(name);
    throw err;
  }
}

export async function get(name, id) {
  const meta = RESOURCE_MAP[name];
  if (!meta) {
    const err = new Error('Unknown resource');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  if (activeMode === 'live') {
    checkRateLimit();
    return await fetchLive(`${name}/${encodeURIComponent(String(id))}`);
  }
  const rows = await list(name);
  const match = rows.find((r) => String(r[meta.key]) === String(id));
  if (!match) {
    const err = new Error('Record not found');
    err.status = 404;
    err.code = 'NOT_FOUND';
    throw err;
  }
  return { ...match };
}

export async function send(name, method = 'POST', body = {}) {
  checkRateLimit();
  if (activeMode === 'sample' || activeMode === 'empty') {
    return { saved: false, mode: activeMode };
  }
  const headers = { 'Content-Type': 'application/json' };
  const csrf = getCsrfToken();
  if (csrf) headers['X-CSRF-Token'] = csrf;
  const data = await fetchLive(name, {
    method,
    headers,
    body: JSON.stringify(body)
  });
  cache.clear();
  return { saved: true, data };
}

export async function me() {
  checkRateLimit();
  if (activeMode === 'sample' || activeMode === 'empty') {
    return { role: ROLE };
  }
  return await fetchLive('me');
}
