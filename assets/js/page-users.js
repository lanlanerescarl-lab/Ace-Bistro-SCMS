// Page script for users.html: renders user_account table with Refresh button, Add/Edit dialog, and role access matrix from config.js.
// Imports: list, refresh from ./api.js; NAV_ITEMS, ROLES from ./config.js; openDialog, wireDialog from ./dialog.js; badge, clear, el, icon from ./dom.js; clearFieldErrors, wireForm from ./form.js; formatDate from ./format.js; load, validateEnumParam from ./states.js; renderRows from ./table.js; debounce from ./throttle.js.
// Exports: none.

import { list, refresh } from './api.js';
import { NAV_ITEMS, ROLES } from './config.js';
import { openDialog, wireDialog } from './dialog.js';
import { badge, clear, el, icon } from './dom.js';
import { clearFieldErrors, wireForm } from './form.js';
import { formatDate } from './format.js';
import { load, validateEnumParam } from './states.js';
import { renderRows } from './table.js';
import { debounce } from './throttle.js';

const initialStatus = validateEnumParam('status', ['all', 'active', 'inactive']) || 'all';
let currentStatusFilter = initialStatus;
let currentSearch = '';

const dlg = wireDialog('#user-dialog');
const dlgTitle = document.querySelector('#user-dialog-title');
const openAddBtn = document.querySelector('#open-add-user-btn');
const formEl = document.querySelector('#user-form');
const userIdInput = document.querySelector('#user-id-input');
const nameInput = document.querySelector('#user-name-input');
const usernameInput = document.querySelector('#user-username-input');
const roleSelect = document.querySelector('#user-role-select');
const activeSelect = document.querySelector('#user-active-select');
const resultBox = formEl ? formEl.querySelector('[data-form-result]') : null;

if (roleSelect) {
  clear(roleSelect);
  for (const [roleKey, meta] of Object.entries(ROLES)) {
    roleSelect.appendChild(el('option', { value: roleKey, text: meta.label }));
  }
}

function openUserDialog(account = null, openerEl = null) {
  clearFieldErrors(formEl);
  if (resultBox) resultBox.classList.add('hidden');

  if (account) {
    if (dlgTitle) dlgTitle.textContent = `Edit Account · ${account.name}`;
    if (userIdInput) userIdInput.value = String(account.user_id);
    if (nameInput) nameInput.value = account.name || '';
    if (usernameInput) usernameInput.value = account.username || '';
    if (roleSelect) roleSelect.value = account.role || 'cashier';
    if (activeSelect) activeSelect.value = account.is_active === false ? 'false' : 'true';
  } else {
    if (dlgTitle) dlgTitle.textContent = 'Add Staff Account';
    if (userIdInput) userIdInput.value = '';
    if (nameInput) nameInput.value = '';
    if (usernameInput) usernameInput.value = '';
    if (roleSelect) roleSelect.value = 'cashier';
    if (activeSelect) activeSelect.value = 'true';
  }
  openDialog(dlg, openerEl);
}

if (openAddBtn) {
  openAddBtn.addEventListener('click', () => openUserDialog(null, openAddBtn));
}

wireForm(formEl, {
  resource: 'userAccounts',
  method: 'POST'
});

function renderRoleAccessMatrix() {
  const headRow = document.querySelector('#role-matrix-head');
  const tbody = document.querySelector('#role-matrix-rows');
  if (!headRow || !tbody) return;

  const roleEntries = Object.entries(ROLES);
  clear(headRow);
  headRow.appendChild(el('th', { scope: 'col', text: 'Module / Page' }));
  for (const [, meta] of roleEntries) {
    headRow.appendChild(el('th', { scope: 'col', text: meta.label }));
  }

  // Data array feeding table: NAV_ITEMS and ROLES from config.js
  const columns = [
    {
      cell: (navItem) =>
        el(
          'a',
          {
            href: navItem.href,
            class: 'inline-flex min-h-11 items-center gap-2 py-1 font-semibold text-brand hover:text-green-800 hover:underline'
          },
          icon(navItem.icon, 'size-4'),
          el('span', { text: navItem.label })
        )
    },
    ...roleEntries.map(([roleKey]) => ({
      cell: (navItem) => {
        const pageAllowed = (navItem.pageRoles || navItem.roles).includes(roleKey);
        const inSidebar = navItem.roles.includes(roleKey);
        if (!pageAllowed) {
          return el('span', { class: 'text-xs text-slate-500', text: '—' });
        }
        if (inSidebar) {
          return badge('In Stock', 'Sidebar & Page');
        }
        return badge('Ordered', 'Via Procurement');
      }
    }))
  ];

  renderRows(tbody, NAV_ITEMS, columns, 'No navigation items configured.');
}

renderRoleAccessMatrix();

async function loadUsersCard() {
  await load('#users-list-card', async () => {
    const users = await list('userAccounts');

    const searchInput = document.querySelector('#users-search');
    const statusSelect = document.querySelector('#users-status-filter');
    const refreshBtn = document.querySelector('#users-refresh-btn');
    const countEl = document.querySelector('#users-result-count');
    const tbody = document.querySelector('#users-rows');

    if (statusSelect) statusSelect.value = currentStatusFilter;
    if (searchInput) searchInput.value = currentSearch;

    const enriched = users.map((u) => ({
      ...u,
      roleLabel: ROLES[u.role]?.label || u.role,
      // EXTRA (not in the proposal ERD): user_account.is_active
      isActive: u.is_active !== false
    }));

    const activeTotal = enriched.filter((u) => u.isActive).length;

    // Data array feeding table: userAccounts
    const columns = [
      { class: 'font-semibold text-slate-900', cell: (r) => r.name },
      { class: 'font-mono text-xs text-slate-700', cell: (r) => r.username },
      { class: 'text-slate-800', cell: (r) => r.roleLabel },
      { class: 'text-slate-600', cell: (r) => formatDate(r.created_at) },
      { cell: (r) => badge(r.isActive ? 'Active' : 'Inactive') },
      {
        cell: (r) => {
          const btn = el(
            'button',
            {
              type: 'button',
              class: 'btn-secondary text-xs',
              dataset: { editUserId: r.user_id }
            },
            icon('edit', 'size-3.5'),
            el('span', { text: 'Edit' })
          );
          btn.addEventListener('click', () => openUserDialog(r, btn));
          return btn;
        }
      }
    ];

    function applyFilters() {
      const q = currentSearch.trim().toLowerCase();
      const filtered = enriched.filter((r) => {
        if (currentStatusFilter === 'active' && !r.isActive) return false;
        if (currentStatusFilter === 'inactive' && r.isActive) return false;
        if (!q) return true;
        return (
          r.name.toLowerCase().includes(q) ||
          r.username.toLowerCase().includes(q) ||
          r.roleLabel.toLowerCase().includes(q)
        );
      });

      if (countEl) {
        countEl.textContent = `Showing ${filtered.length} of ${enriched.length} staff accounts • ${activeTotal} active`;
      }

      const emptyMsg = enriched.length === 0
        ? 'No staff accounts registered yet.'
        : 'No staff accounts match the current filter.';
      renderRows(tbody, filtered, columns, emptyMsg);
    }

    if (searchInput && !searchInput.dataset.wired) {
      searchInput.dataset.wired = 'true';
      const onSearch = debounce(() => {
        currentSearch = searchInput.value;
        applyFilters();
      });
      searchInput.addEventListener('input', onSearch);
    }

    if (statusSelect && !statusSelect.dataset.wired) {
      statusSelect.dataset.wired = 'true';
      statusSelect.addEventListener('change', () => {
        currentStatusFilter = statusSelect.value;
        applyFilters();
      });
    }

    if (refreshBtn && !refreshBtn.dataset.wired) {
      refreshBtn.dataset.wired = 'true';
      refreshBtn.addEventListener('click', () => {
        refresh();
        loadUsersCard();
      });
    }

    applyFilters();
  });
}

await loadUsersCard();
