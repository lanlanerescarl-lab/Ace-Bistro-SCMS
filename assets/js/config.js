// Global configuration, demo role, data mode, rate-limit constants, and navigation list.
// Imports: none (Node-testable module; never touches window, document, or storage on import).
// Exports: DATA_MODE, ROLE, API_BASE, LIMITS, ROLES, NAV_ITEMS, rule constants, and date helpers.

// NOTE: Hiding navigation items, controls, or pages by ROLE in the front end is cosmetic only.
// A real backend server must enforce authentication and role-based access control on every request.
export const DATA_MODE = 'sample'; // 'sample' | 'empty' | 'live'
export const ROLE = 'admin'; // 'admin' | 'cashier' | 'kitchen' | 'inventory' | 'procurement'
export const API_BASE = '/api/';

// Frozen clock used ONLY when DATA_MODE === 'sample'
export const FROZEN_TODAY = '2026-11-06'; // MOCK
export const FROZEN_HEADER_DATE = 'Friday, 6 November 2026'; // MOCK
export const FROZEN_AS_OF = 'Friday, 6 November 2026, 11:30 AM'; // MOCK

// Business rule thresholds (single source of constants for rules.js)
export const WELL_STOCKED_MULTIPLIER = 2;
export const CRITICAL_RATIO = 0.5;
export const NEAR_EXPIRY_DAYS = 3;
export const FORECAST_DAYS = 7;
export const SAFETY_STOCK_DAYS = 1;

// Front-end throttling and upload limits (UX courtesy only, not security; proposed defaults)
export const LIMITS = {
  debounceMs: 300,
  submitGuardMs: 1000,
  requestLimitCount: 30,
  requestLimitWindowMs: 10000,
  requestLimitWaitSec: 10,
  loginMaxAttempts: 5,
  loginWindowMs: 60000,
  loginLockSec: 30,
  retryAfterMinSec: 1,
  retryAfterMaxSec: 3600,
  uploadMaxBytes: 2 * 1024 * 1024
};

// Role definitions: label in top-bar user chip, initials, landing page, and visible alert categories
export const ROLES = {
  admin: {
    label: 'Administrator / Owner',
    initials: 'AO',
    home: 'dashboard.html',
    alerts: ['low', 'near']
  },
  cashier: {
    label: 'Cashier / Service Staff',
    initials: 'CS',
    home: 'orders.html',
    alerts: []
  },
  kitchen: {
    label: 'Kitchen Staff / Cook',
    initials: 'KS',
    home: 'inventory.html',
    alerts: ['near']
  },
  inventory: {
    label: 'Inventory Staff',
    initials: 'IS',
    home: 'inventory.html',
    alerts: ['low', 'near']
  },
  procurement: {
    label: 'Procurement Officer',
    initials: 'PO',
    home: 'procurement.html',
    alerts: ['low']
  }
};

// Single navigation list feeding the sidebar (Receiving appears in sidebar only for Inventory Staff)
export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: 'layout-grid', roles: ['admin'] },
  { id: 'orders', label: 'Orders', href: 'orders.html', icon: 'receipt', roles: ['admin', 'cashier'] },
  { id: 'menu', label: 'Menu & Recipes', href: 'menu.html', icon: 'book-open', roles: ['admin', 'cashier', 'kitchen'] },
  { id: 'inventory', label: 'Inventory', href: 'inventory.html', icon: 'package', roles: ['admin', 'kitchen', 'inventory', 'procurement'] },
  { id: 'receiving', label: 'Receiving', href: 'receiving.html', icon: 'package-check', roles: ['inventory'], pageRoles: ['admin', 'procurement', 'inventory'] },
  { id: 'suppliers', label: 'Suppliers', href: 'suppliers.html', icon: 'truck', roles: ['admin', 'procurement'] },
  { id: 'procurement', label: 'Procurement', href: 'procurement.html', icon: 'clipboard-list', roles: ['admin', 'procurement'] },
  { id: 'demand', label: 'Demand Estimation', href: 'demand.html', icon: 'trending-up', roles: ['admin', 'procurement'] },
  { id: 'reports', label: 'Reports', href: 'reports.html', icon: 'bar-chart', roles: ['admin', 'inventory', 'procurement'] },
  { id: 'users', label: 'User Management', href: 'users.html', icon: 'users', roles: ['admin'] }
];

export function getToday() {
  if (DATA_MODE === 'sample') return FROZEN_TODAY;
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getAsOfLabel() {
  if (DATA_MODE === 'sample') return FROZEN_AS_OF;
  return `${getToday()} UTC`;
}
