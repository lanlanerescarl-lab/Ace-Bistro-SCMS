// Page script for stock-movements.html: renders inventory_transaction audit log with filters, Refresh button, and movement dialog.
// Imports: list, refresh from ./api.js; getToday from ./config.js; openDialog, wireDialog from ./dialog.js; badge, clear, el from ./dom.js; wireForm from ./form.js; formatDate, formatUnitQty from ./format.js; load, validateEnumParam from ./states.js; renderRows from ./table.js; debounce from ./throttle.js.
// Exports: none.

import { list, refresh } from './api.js';
import { getToday } from './config.js';
import { openDialog, wireDialog } from './dialog.js';
import { badge, clear, el } from './dom.js';
import { wireForm } from './form.js';
import { formatDate, formatUnitQty } from './format.js';
import { load, validateEnumParam } from './states.js';
import { renderRows } from './table.js';
import { debounce } from './throttle.js';

const today = getToday();
const initialFilter = validateEnumParam('status', ['all', 'in', 'out', 'wastage', 'adjust']) || 'all';
let currentTypeFilter = initialFilter;
let currentSearch = '';

const dlg = wireDialog('#movements-dialog');
const openBtn = document.querySelector('#open-movements-dialog-btn');
const formEl = document.querySelector('#movements-form');
const ingSelect = document.querySelector('#mov-ingredient');
const ingHelp = document.querySelector('#mov-ingredient-help');
const typeSelect = document.querySelector('#mov-type');
const reasonGroup = document.querySelector('#mov-reason-group');
const dateInput = document.querySelector('#mov-date');
const submitBtn = document.querySelector('#mov-submit-btn');

if (dateInput) dateInput.value = today;
if (openBtn) {
  openBtn.addEventListener('click', () => openDialog(dlg, openBtn));
}

if (typeSelect && reasonGroup) {
  typeSelect.addEventListener('change', () => {
    if (typeSelect.value === 'Wastage') reasonGroup.classList.remove('hidden');
    else reasonGroup.classList.add('hidden');
  });
}

wireForm(formEl, {
  resource: 'inventoryTransactions',
  method: 'POST'
});

function populateIngredientOptions(ingredients) {
  if (!ingSelect) return;
  clear(ingSelect);
  if (ingredients.length === 0) {
    ingSelect.disabled = true;
    ingSelect.appendChild(el('option', { value: '', text: 'Add an ingredient first' }));
    if (ingHelp) ingHelp.textContent = 'No ingredients available yet. Add an ingredient first.';
    if (submitBtn) submitBtn.disabled = true;
    return;
  }
  ingSelect.disabled = false;
  if (submitBtn) submitBtn.disabled = false;
  if (ingHelp) ingHelp.textContent = 'Select the ingredient for this transaction.';
  for (const ing of ingredients) {
    ingSelect.appendChild(
      el('option', { value: String(ing.ingredient_id), text: `${ing.name} (${ing.unit})` })
    );
  }
}

const FILTER_TO_TYPE = {
  in: 'Stock In',
  out: 'Stock Out',
  wastage: 'Wastage',
  adjust: 'Adjustment'
};

async function loadMovementsCard() {
  await load('#movements-list-card', async () => {
    const [moves, ingredients, users] = await Promise.all([
      list('inventoryTransactions'),
      list('ingredients'),
      list('userAccounts')
    ]);

    populateIngredientOptions(ingredients);

    const searchInput = document.querySelector('#movements-search');
    const filterSelect = document.querySelector('#movements-type-filter');
    const refreshBtn = document.querySelector('#movements-refresh-btn');
    const countEl = document.querySelector('#movements-result-count');
    const tbody = document.querySelector('#movements-rows');

    if (filterSelect) filterSelect.value = currentTypeFilter;
    if (searchInput) searchInput.value = currentSearch;

    const ingMap = new Map(ingredients.map((i) => [i.ingredient_id, i]));
    const userMap = new Map(users.map((u) => [u.user_id, u.name]));

    const enriched = moves
      .map((m) => {
        const ing = ingMap.get(m.ingredient_id);
        return {
          ...m,
          ingredientName: ing ? ing.name : 'Unknown ingredient',
          unit: ing ? ing.unit : '',
          userName: userMap.get(m.user_id) || 'Staff'
        };
      })
      .sort(
        (a, b) =>
          String(b.transaction_date).localeCompare(String(a.transaction_date)) ||
          b.transaction_id - a.transaction_id
      );

    // Data array feeding table: inventoryTransactions (joined with ingredients and userAccounts)
    const columns = [
      { class: 'text-slate-600 font-medium', cell: (r) => `#${r.transaction_id}` },
      { class: 'text-slate-600', cell: (r) => formatDate(r.transaction_date) },
      {
        cell: (r) =>
          el(
            'a',
            {
              href: `inventory-item.html?id=${encodeURIComponent(String(r.ingredient_id))}`,
              class: 'font-semibold text-slate-900 hover:text-green-800 hover:underline'
            },
            r.ingredientName
          )
      },
      {
        cell: (r) => {
          const map = {
            'Stock In': 'In Stock',
            'Stock Out': 'Low Stock',
            'Wastage': 'Critical',
            'Adjustment': 'Draft'
          };
          return badge(map[r.transaction_type] || 'Draft', r.transaction_type);
        }
      },
      { class: 'font-medium text-slate-900', cell: (r) => formatUnitQty(r.quantity, r.unit) },
      { class: 'text-slate-600', cell: (r) => r.reason || '—' },
      { class: 'text-slate-600', cell: (r) => r.userName }
    ];

    function applyFilters() {
      const q = currentSearch.trim().toLowerCase();
      const targetType = FILTER_TO_TYPE[currentTypeFilter] || null;
      const filtered = enriched.filter((r) => {
        if (targetType && r.transaction_type !== targetType) return false;
        if (!q) return true;
        return (
          r.ingredientName.toLowerCase().includes(q) ||
          r.userName.toLowerCase().includes(q) ||
          String(r.reason || '').toLowerCase().includes(q) ||
          r.transaction_type.toLowerCase().includes(q)
        );
      });

      if (countEl) {
        countEl.textContent = `Showing ${filtered.length} of ${enriched.length} transactions`;
      }

      const emptyMsg = enriched.length === 0
        ? 'No stock movements recorded yet.'
        : 'No stock movements match the current filter.';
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

    if (filterSelect && !filterSelect.dataset.wired) {
      filterSelect.dataset.wired = 'true';
      filterSelect.addEventListener('change', () => {
        currentTypeFilter = filterSelect.value;
        applyFilters();
      });
    }

    if (refreshBtn && !refreshBtn.dataset.wired) {
      refreshBtn.dataset.wired = 'true';
      refreshBtn.addEventListener('click', () => {
        refresh();
        loadMovementsCard();
      });
    }

    applyFilters();
  });
}

await loadMovementsCard();
