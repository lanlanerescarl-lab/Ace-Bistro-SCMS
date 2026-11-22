// Shared application shell: builds top bar, sidebar navigation, mobile drawer, Alerts popover, and cosmetic page-role guard.
// Imports: NAV_ITEMS, ROLE, ROLES from ./config.js; list from ./api.js; badge, clear, el, icon from ./dom.js; formatShortDate, formatUnitQty from ./format.js; alertCounts, isLowStock, nearExpiryList, statusOf, usableStock from ./rules.js.
// Exports: initShell.

import { list } from './api.js';
import { NAV_ITEMS, ROLE, ROLES } from './config.js';
import { badge, clear, el, icon } from './dom.js';
import { formatShortDate, formatUnitQty } from './format.js';
import { alertCounts, isLowStock, nearExpiryList, statusOf, usableStock } from './rules.js';

function getCurrentPageFile() {
  if (typeof location === 'undefined') return '';
  const file = location.pathname.split('/').pop() || '';
  return file || 'dashboard.html';
}

function activeNavIdForPage(pageFile) {
  const parentMap = {
    'inventory-item.html': 'inventory.html',
    'ingredient-form.html': 'inventory.html',
    'stock-movements.html': 'inventory.html',
    'supplier-detail.html': 'suppliers.html',
    'purchase-orders.html': 'procurement.html',
    'purchase-order-detail.html': 'procurement.html',
    'access-denied.html': (ROLES[ROLE] || ROLES.admin).home
  };
  if (pageFile === 'receiving.html' && ROLE !== 'inventory') {
    return 'procurement.html';
  }
  return parentMap[pageFile] || pageFile;
}

function checkCosmeticRoleAccess(pageFile) {
  if (pageFile === 'access-denied.html') return true;
  const rolesAttr = document.body?.dataset?.roles;
  if (!rolesAttr) return true;
  const allowed = rolesAttr.trim().split(/\s+/);
  if (!allowed.includes(ROLE)) {
    location.replace('access-denied.html');
    return false;
  }
  return true;
}

function renderAlertsBody(container, ingredients, inventory, roleMeta) {
  clear(container);
  const showLow = roleMeta.alerts.includes('low');
  const showNear = roleMeta.alerts.includes('near');

  if (showLow) {
    const lowItems = ingredients.filter((i) => isLowStock(i, inventory));
    const lowSection = el(
      'div',
      { class: 'p-3 border-b border-slate-100' },
      el(
        'div',
        { class: 'mb-2 flex items-center justify-between' },
        el('p', { class: 'text-xs font-semibold uppercase tracking-wide text-slate-600', text: `Low-Stock (${lowItems.length})` }),
        el('a', { href: 'inventory.html?status=low', class: 'text-xs font-semibold text-brand hover:underline', text: 'View all' })
      )
    );
    if (lowItems.length === 0) {
      lowSection.appendChild(el('p', { class: 'py-2 text-xs text-slate-600', text: 'No low-stock ingredients.' }));
    } else {
      const ul = el('ul', { class: 'space-y-1' });
      for (const ing of lowItems) {
        const usable = usableStock(ing.ingredient_id, inventory);
        const st = statusOf(ing, inventory);
        ul.appendChild(
          el(
            'li',
            null,
            el(
              'a',
              {
                href: `inventory-item.html?id=${encodeURIComponent(String(ing.ingredient_id))}`,
                class: 'flex items-center justify-between rounded-lg px-2 py-1.5 text-xs hover:bg-slate-50'
              },
              el('span', { class: 'font-medium text-slate-900', text: `${ing.name} · ${formatUnitQty(usable, ing.unit)}` }),
              badge(st)
            )
          )
        );
      }
      lowSection.appendChild(ul);
    }
    container.appendChild(lowSection);
  }

  if (showNear) {
    const nearItems = nearExpiryList(ingredients, inventory);
    const nearSection = el(
      'div',
      { class: 'p-3' },
      el(
        'div',
        { class: 'mb-2 flex items-center justify-between' },
        el('p', { class: 'text-xs font-semibold uppercase tracking-wide text-slate-600', text: `Near-Expiry (${nearItems.length})` }),
        el('a', { href: 'inventory.html?status=near', class: 'text-xs font-semibold text-brand hover:underline', text: 'View all' })
      )
    );
    if (nearItems.length === 0) {
      nearSection.appendChild(el('p', { class: 'py-2 text-xs text-slate-600', text: 'No near-expiry batches.' }));
    } else {
      const ul = el('ul', { class: 'space-y-1' });
      for (const b of nearItems) {
        const dayText = b.days_left === 0 ? 'Today' : formatShortDate(b.expiry_date);
        ul.appendChild(
          el(
            'li',
            null,
            el(
              'a',
              {
                href: `inventory-item.html?id=${encodeURIComponent(String(b.ingredient_id))}`,
                class: 'flex items-center justify-between rounded-lg px-2 py-1.5 text-xs hover:bg-slate-50'
              },
              el('span', { class: 'font-medium text-slate-900', text: `${b.name} · ${formatUnitQty(b.current_quantity, b.unit)}` }),
              el('span', { class: 'rounded-md bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-800', text: dayText })
            )
          )
        );
      }
      nearSection.appendChild(ul);
    }
    container.appendChild(nearSection);
  }
}

export async function initShell() {
  const shellRoot = document.querySelector('#shell');
  if (!shellRoot) return;

  const pageFile = getCurrentPageFile();
  if (!checkCosmeticRoleAccess(pageFile)) return;

  const roleMeta = ROLES[ROLE] || ROLES.admin;
  const activeHref = activeNavIdForPage(pageFile);
  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(ROLE));

  const menuBtn = el(
    'button',
    {
      id: 'mobile-menu-btn',
      type: 'button',
      class: 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden cursor-pointer',
      'aria-label': 'Open navigation menu',
      'aria-expanded': 'false',
      'aria-controls': 'sidebar-nav'
    },
    icon('menu', 'size-5')
  );

  const brandLink = el(
    'a',
    { href: roleMeta.home, class: 'flex items-center gap-3 rounded-lg py-1 pr-2' },
    el('span', { class: 'flex size-9 items-center justify-center rounded-xl bg-brand text-sm font-bold text-white', 'aria-hidden': 'true', text: 'ab' }),
    el(
      'span',
      { class: 'block' },
      el('span', { class: 'block text-base font-bold leading-tight text-green-800', text: 'Ace Bistro' }),
      el('span', { class: 'hidden text-xs text-slate-600 sm:block', text: 'Supply Chain Management System' })
    )
  );

  const alertCountEl = el('span', {
    id: 'alerts-badge-count',
    class: 'inline-flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-bold text-white',
    text: '0'
  });

  const alertsBtn = el(
    'button',
    {
      id: 'alerts-toggle-btn',
      type: 'button',
      class: 'inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer sm:px-3.5',
      'aria-expanded': 'false',
      'aria-controls': 'alerts-popover'
    },
    icon('bell', 'size-4 text-slate-700'),
    // Label is visually hidden below 640 px so the top bar fits at 390 px; it stays in the accessibility tree.
    el('span', { class: 'sr-only sm:not-sr-only', text: 'Alerts' }),
    alertCountEl
  );

  const alertsCloseBtn = el(
    'button',
    {
      type: 'button',
      class: 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer',
      'aria-label': 'Close alerts panel'
    },
    icon('x', 'size-4')
  );

  const alertsBody = el('div', { id: 'alerts-popover-body', class: 'max-h-80 overflow-y-auto' });

  const alertsPopover = el(
    'div',
    {
      id: 'alerts-popover',
      role: 'dialog',
      'aria-label': 'Inventory alerts',
      class: 'hidden absolute right-0 top-14 z-50 w-80 rounded-xl border border-slate-200 bg-white shadow-lg'
    },
    el(
      'div',
      { class: 'flex items-center justify-between border-b border-slate-200 px-3 py-1' },
      el('p', { class: 'text-xs font-bold text-slate-900', text: 'Active Alerts' }),
      alertsCloseBtn
    ),
    alertsBody
  );

  const showAlerts = roleMeta.alerts.length > 0;
  const alertsWrapper = showAlerts
    ? el('div', { class: 'relative' }, alertsBtn, alertsPopover)
    : null;

  const userChip = el(
    'div',
    { class: 'flex items-center gap-2.5' },
    el('span', {
      id: 'user-chip-initials',
      class: 'flex size-8 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-800',
      'aria-hidden': 'true',
      text: roleMeta.initials
    }),
    el('span', {
      id: 'user-chip-label',
      class: 'hidden text-xs font-medium text-slate-800 sm:inline',
      text: roleMeta.label
    })
  );

  const logoutLink = el(
    'a',
    {
      href: 'login.html',
      class: 'inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-2 text-xs font-semibold text-brand hover:bg-slate-100 hover:text-green-900'
    },
    'Log out'
  );

  const header = el(
    'header',
    { class: 'fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-3 sm:px-4 lg:px-6' },
    el('div', { class: 'flex items-center gap-1.5 sm:gap-2' }, menuBtn, brandLink),
    el('div', { class: 'flex items-center gap-2 sm:gap-5' }, alertsWrapper, userChip, logoutLink)
  );

  const drawerCloseBtn = el(
    'button',
    {
      id: 'mobile-drawer-close',
      type: 'button',
      class: 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden cursor-pointer',
      'aria-label': 'Close navigation menu'
    },
    icon('x', 'size-5')
  );

  const navList = el('ul', { id: 'sidebar-nav-list', class: 'space-y-1 px-3 py-4' });
  for (const item of visibleNav) {
    const isCurrent = item.href === activeHref;
    const linkAttrs = {
      href: item.href,
      class: isCurrent
        ? 'flex min-h-11 items-center gap-3 rounded-lg bg-green-100 px-3 py-2.5 text-sm font-semibold text-brand'
        : 'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    };
    if (isCurrent) {
      linkAttrs['aria-current'] = 'page';
    }
    navList.appendChild(
      el('li', null, el('a', linkAttrs, icon(item.icon, 'size-5'), el('span', { text: item.label })))
    );
  }

  const backdrop = el('div', {
    id: 'sidebar-backdrop',
    class: 'fixed inset-0 z-30 hidden bg-slate-900/40 lg:hidden',
    'aria-hidden': 'true'
  });

  const nav = el(
    'nav',
    {
      id: 'sidebar-nav',
      'aria-label': 'Main navigation',
      class: 'fixed bottom-0 left-0 top-16 z-40 hidden w-64 overflow-y-auto border-r border-slate-200 bg-white lg:z-20 lg:block'
    },
    el(
      'div',
      { class: 'flex items-center justify-between border-b border-slate-100 px-4 py-2 lg:hidden' },
      el('span', { class: 'text-xs font-semibold uppercase tracking-wide text-slate-600', text: 'Navigation' }),
      drawerCloseBtn
    ),
    navList
  );

  clear(shellRoot);
  shellRoot.append(header, backdrop, nav);

  function openDrawer() {
    nav.classList.remove('hidden');
    backdrop.classList.remove('hidden');
    menuBtn.setAttribute('aria-expanded', 'true');
    drawerCloseBtn.focus();
  }

  function closeDrawer(returnFocus = true) {
    if (nav.classList.contains('hidden')) return;
    nav.classList.add('hidden');
    backdrop.classList.add('hidden');
    menuBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) menuBtn.focus();
  }

  menuBtn.addEventListener('click', () => {
    const expanded = menuBtn.getAttribute('aria-expanded') === 'true';
    if (expanded) closeDrawer(true);
    else openDrawer();
  });
  drawerCloseBtn.addEventListener('click', () => closeDrawer(true));
  backdrop.addEventListener('click', () => closeDrawer(false));

  function closeAlerts(returnFocus = true) {
    if (!alertsPopover || alertsPopover.classList.contains('hidden')) return;
    alertsPopover.classList.add('hidden');
    alertsBtn.setAttribute('aria-expanded', 'false');
    if (returnFocus) alertsBtn.focus();
  }

  if (showAlerts) {
    alertsBtn.addEventListener('click', () => {
      const open = !alertsPopover.classList.contains('hidden');
      if (open) {
        closeAlerts(true);
      } else {
        alertsPopover.classList.remove('hidden');
        alertsBtn.setAttribute('aria-expanded', 'true');
        alertsCloseBtn.focus();
      }
    });
    alertsCloseBtn.addEventListener('click', () => closeAlerts(true));
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (showAlerts && !alertsPopover.classList.contains('hidden')) {
        e.preventDefault();
        closeAlerts(true);
      } else if (!nav.classList.contains('hidden') && window.innerWidth < 1024) {
        e.preventDefault();
        closeDrawer(true);
      }
    }
  });

  if (showAlerts) {
    try {
      const [ingredients, inventory] = await Promise.all([list('ingredients'), list('inventory')]);
      const counts = alertCounts(ingredients, inventory, ROLE);
      alertCountEl.textContent = String(counts.total);
      renderAlertsBody(alertsBody, ingredients, inventory, roleMeta);
    } catch {
      alertCountEl.textContent = '0';
      clear(alertsBody);
      alertsBody.appendChild(el('p', { class: 'p-3 text-xs text-slate-600', text: 'Alerts unavailable.' }));
    }
  }
}

initShell();
