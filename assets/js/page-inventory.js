// Page script for inventory.html: filters ingredients by ?status= and search, wires Refresh button and Record movement dialog.
// Imports: list, refresh from ./api.js; ROLE, getToday from ./config.js; openDialog, wireDialog from ./dialog.js; badge, bar, clear, el, icon from ./dom.js; wireForm from ./form.js; formatDate, formatStock from ./format.js; earliestExpiry, hasNearExpiryBatch, isLowStock, isWellStocked, statusOf, stockBarPercent, usableStock from ./rules.js; load, validateEnumParam from ./states.js; renderRows from ./table.js; debounce from ./throttle.js.
// Exports: none.

import { list, refresh } from './api.js';
import { ROLE, getToday } from './config.js';
import { openDialog, wireDialog } from './dialog.js';
import { badge, bar, clear, el, icon } from './dom.js';
import { wireForm } from './form.js';
import { formatDate, formatStock } from './format.js';
import {
  earliestExpiry,
  hasNearExpiryBatch,
  isLowStock,
  isWellStocked,
  statusOf,
  stockBarPercent,
  usableStock
} from './rules.js';
import { load, validateEnumParam } from './states.js';
import { renderRows } from './table.js';
import { debounce } from './throttle.js';

const today = getToday();
const canManageIngredients = ROLE === 'admin' || ROLE === 'inventory';
const canRecordMovement = ROLE === 'admin' || ROLE === 'inventory' || ROLE === 'kitchen';
const isKitchenOnlyWastage = ROLE === 'kitchen';

const initialStatus = validateEnumParam('status', ['all', 'low', 'near', 'out', 'critical', 'in-stock']) || 'all';
let currentStatusFilter = initialStatus;
let currentSearch = '';

const topActions = document.querySelector('#inventory-top-actions');
const dlg = wireDialog('#movement-dialog');
const moveForm = document.querySelector('#movement-form');
const moveIngSelect = document.querySelector('#move-ingredient');
const moveIngHelp = document.querySelector('#move-ingredient-help');
const moveTypeSelect = document.querySelector('#move-type');
const moveReasonGroup = document.querySelector('#move-reason-group');
const moveDateInput = document.querySelector('#move-date');
const moveSubmitBtn = document.querySelector('#move-submit-btn');

if (moveDateInput) moveDateInput.value = today;

function setupMovementTypes() {
  if (!moveTypeSelect) return;
  clear(moveTypeSelect);
  const types = isKitchenOnlyWastage
    ? ['Wastage']
    : ['Stock In', 'Stock Out', 'Wastage', 'Adjustment'];
  for (const t of types) {
    moveTypeSelect.appendChild(el('option', { value: t, text: t }));
  }
  syncReasonVisibility();
}

function syncReasonVisibility() {
  if (!moveTypeSelect || !moveReasonGroup) return;
  const isWastage = moveTypeSelect.value === 'Wastage';
  if (isWastage) {
    moveReasonGroup.classList.remove('hidden');
  } else {
    moveReasonGroup.classList.add('hidden');
  }
}

if (moveTypeSelect) {
  moveTypeSelect.addEventListener('change', syncReasonVisibility);
}
setupMovementTypes();

if (topActions) {
  clear(topActions);
  if (canManageIngredients) {
    topActions.append(
      el(
        'a',
        { href: 'stock-movements.html', class: 'btn-secondary' },
        icon('clipboard-list', 'size-4'),
        el('span', { text: 'Stock movements' })
      ),
      el(
        'a',
        { href: 'ingredient-form.html', class: 'btn-secondary' },
        icon('plus', 'size-4'),
        el('span', { text: 'Add ingredient' })
      )
    );
  }
  if (canRecordMovement) {
    const recordBtn = el(
      'button',
      { id: 'open-movement-dialog-btn', type: 'button', class: 'btn-primary' },
      icon('edit', 'size-4'),
      el('span', { text: isKitchenOnlyWastage ? 'Record wastage' : 'Record movement' })
    );
    recordBtn.addEventListener('click', () => openDialog(dlg, recordBtn));
    topActions.appendChild(recordBtn);
  }
}

wireForm(moveForm, {
  resource: 'inventoryTransactions',
  method: 'POST'
});

function populateIngredientSelect(ingredients) {
  if (!moveIngSelect) return;
  clear(moveIngSelect);
  if (ingredients.length === 0) {
    moveIngSelect.disabled = true;
    moveIngSelect.appendChild(el('option', { value: '', text: 'Add an ingredient first' }));
    if (moveIngHelp) moveIngHelp.textContent = 'No ingredients available yet. Add an ingredient first.';
    if (moveSubmitBtn) moveSubmitBtn.disabled = true;
    return;
  }
  moveIngSelect.disabled = false;
  if (moveSubmitBtn) moveSubmitBtn.disabled = false;
  if (moveIngHelp) moveIngHelp.textContent = 'Select the ingredient affected by this transaction.';
  for (const ing of ingredients) {
    moveIngSelect.appendChild(
      el('option', { value: String(ing.ingredient_id), text: `${ing.name} (${ing.unit})` })
    );
  }
}

function matchesStatusFilter(row, filter) {
  if (filter === 'all') return true;
  if (filter === 'low') return row.isLow;
  if (filter === 'near') return row.isNear;
  if (filter === 'out') return row.status === 'Out of Stock';
  if (filter === 'critical') return row.status === 'Critical';
  if (filter === 'in-stock') return row.status === 'In Stock';
  return true;
}

async function loadInventoryCard() {
  await load('#inventory-list-card', async () => {
    const [ingredients, inventory] = await Promise.all([list('ingredients'), list('inventory')]);
    populateIngredientSelect(ingredients);

    const searchInput = document.querySelector('#inventory-search');
    const statusSelect = document.querySelector('#inventory-status-filter');
    const refreshBtn = document.querySelector('#inventory-refresh-btn');
    const countEl = document.querySelector('#inventory-result-count');
    const tbody = document.querySelector('#inventory-rows');

    if (statusSelect) statusSelect.value = currentStatusFilter;
    if (searchInput) searchInput.value = currentSearch;

    const enriched = ingredients.map((ing) => ({
      ...ing,
      usable: usableStock(ing.ingredient_id, inventory, today),
      expiry: earliestExpiry(ing.ingredient_id, inventory, today),
      status: statusOf(ing, inventory, today),
      isLow: isLowStock(ing, inventory, today),
      isNear: hasNearExpiryBatch(ing.ingredient_id, inventory, today),
      wellStocked: isWellStocked(ing, inventory, today),
      barPct: stockBarPercent(ing, inventory, today)
    }));

    const restockTotal = enriched.filter((r) => r.isLow).length;

    // Data array feeding table: ingredients (enriched with inventory batch calculations)
    const columns = [
      {
        cell: (r) =>
          el(
            'a',
            {
              href: `inventory-item.html?id=${encodeURIComponent(String(r.ingredient_id))}`,
              class: 'font-semibold text-slate-900 hover:text-green-800 hover:underline'
            },
            r.name
          )
      },
      { class: 'text-slate-600', cell: (r) => r.unit },
      { class: 'font-medium text-slate-900', cell: (r) => formatStock(r.usable, r.unit) },
      { class: 'text-slate-600', cell: (r) => formatStock(r.reorder_level, r.unit) },
      {
        class: 'w-36',
        cell: (r) => {
          // Both fills are >= 3:1 on the track; the text under the bar states the level.
          const fill = r.isLow ? 'fill-amber-700' : 'fill-brand';
          return el(
            'div',
            { class: 'space-y-1' },
            bar(r.barPct, fill),
            el('span', {
              class: 'block text-[11px] text-slate-600',
              text: r.wellStocked ? 'Well stocked (≥2×)' : `${r.barPct}% of 2× target`
            })
          );
        }
      },
      { class: 'text-slate-600', cell: (r) => (r.expiry ? formatDate(r.expiry) : '—') },
      { cell: (r) => badge(r.status) }
    ];

    function applyFilters() {
      const q = currentSearch.trim().toLowerCase();
      const filtered = enriched.filter((r) => {
        if (!matchesStatusFilter(r, currentStatusFilter)) return false;
        if (!q) return true;
        return r.name.toLowerCase().includes(q) || r.status.toLowerCase().includes(q);
      });

      if (countEl) {
        countEl.textContent = `Showing ${filtered.length} of ${enriched.length} ingredients • ${restockTotal} ingredients need restocking`;
      }

      const emptyMsg = enriched.length === 0
        ? 'No ingredients yet.'
        : 'No ingredients match the current filter.';
      renderRows(tbody, filtered, columns, emptyMsg, {
        label: 'Add ingredient',
        href: 'ingredient-form.html',
        roles: ['admin', 'inventory']
      });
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
        loadInventoryCard();
      });
    }

    applyFilters();
  });
}

await loadInventoryCard();
