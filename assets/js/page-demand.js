// Page script for demand.html: renders 7-day forecast summary, bar chart with sr-only table, and forecast table using rules.js.
// Imports: list from ./api.js; renderBarChart from ./charts.js; FORECAST_DAYS, SAFETY_STOCK_DAYS, getToday from ./config.js; badge, clear, el from ./dom.js; formatUnitQty from ./format.js; forecastDemand, incomingStock, safetyStock, statusOf, suggestedPurchaseList, suggestedQuantity, usableStock from ./rules.js; load, validateEnumParam from ./states.js; renderRows from ./table.js; debounce from ./throttle.js.
// Exports: none.

import { list } from './api.js';
import { renderBarChart } from './charts.js';
import { FORECAST_DAYS, SAFETY_STOCK_DAYS, getToday } from './config.js';
import { badge, clear, el } from './dom.js';
import { formatUnitQty } from './format.js';
import {
  forecastDemand,
  incomingStock,
  safetyStock,
  statusOf,
  suggestedPurchaseList,
  suggestedQuantity,
  usableStock
} from './rules.js';
import { load, validateEnumParam } from './states.js';
import { renderRows } from './table.js';
import { debounce } from './throttle.js';

const today = getToday();
const initialFilter = validateEnumParam('status', ['all', 'restock']) || 'all';
let currentFilter = initialFilter;
let currentSearch = '';

await load('#demand-summary-card', async () => {
  const [ingredients, inventory, purchaseOrders, purchaseOrderItems] = await Promise.all([
    list('ingredients'),
    list('inventory'),
    list('purchaseOrders'),
    list('purchaseOrderItems')
  ]);

  const kpiBox = document.querySelector('#demand-kpis');
  if (!kpiBox) return;
  clear(kpiBox);

  const suggested = suggestedPurchaseList(
    ingredients,
    inventory,
    purchaseOrders,
    purchaseOrderItems,
    today
  );
  const incomingCount = ingredients.filter(
    (ing) => incomingStock(ing.ingredient_id, purchaseOrders, purchaseOrderItems) > 0
  ).length;

  kpiBox.append(
    el(
      'div',
      { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3' },
      el('p', { class: 'text-xs text-slate-600', text: 'Forecast Horizon' }),
      el('p', { class: 'mt-1 text-lg font-bold text-slate-900', text: `${FORECAST_DAYS} days` }),
      el('p', { class: 'text-[11px] text-slate-600', text: `+ ${SAFETY_STOCK_DAYS} day safety stock` })
    ),
    el(
      'div',
      { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3' },
      el('p', { class: 'text-xs text-slate-600', text: 'Monitored Ingredients' }),
      el('p', { class: 'mt-1 text-lg font-bold text-slate-900', text: String(ingredients.length) }),
      el('p', { class: 'text-[11px] text-slate-600', text: 'Active recipe inputs' })
    ),
    el(
      'div',
      { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3' },
      el('p', { class: 'text-xs text-slate-600', text: 'Need Purchase Now' }),
      el('p', { class: 'mt-1 text-lg font-bold text-green-800', text: String(suggested.length) }),
      el('p', { class: 'text-[11px] text-slate-600', text: 'Suggested Qty > 0' })
    ),
    el(
      'div',
      { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3' },
      el('p', { class: 'text-xs text-slate-600', text: 'With Incoming POs' }),
      el('p', { class: 'mt-1 text-lg font-bold text-slate-900', text: String(incomingCount) }),
      el('p', { class: 'text-[11px] text-slate-600', text: 'Awaiting delivery' })
    )
  );
});

await load('#demand-chart-card', async () => {
  const [ingredients, inventory, purchaseOrders, purchaseOrderItems] = await Promise.all([
    list('ingredients'),
    list('inventory'),
    list('purchaseOrders'),
    list('purchaseOrderItems')
  ]);

  const suggested = suggestedPurchaseList(
    ingredients,
    inventory,
    purchaseOrders,
    purchaseOrderItems,
    today
  );

  // Data array feeding chart: suggestedPurchaseList(ingredients, inventory, purchaseOrders, purchaseOrderItems)
  renderBarChart(
    '#demand-chart-box',
    suggested.map((item, idx) => ({
      label: item.name,
      tooltipLabel: `${item.name} (${item.unit})`,
      value: item.suggested_quantity,
      unit: item.unit,
      highlight: idx === 0
    })),
    {
      ariaLabel: 'Suggested purchase quantities for restock ingredients over a 7-day forecast',
      labelHeader: 'Ingredient',
      valueHeader: 'Suggested Quantity',
      formatValue: (v) => `${v} units`,
      heightClass: 'h-44'
    }
  );
});

await load('#demand-table-card', async () => {
  const [ingredients, inventory, purchaseOrders, purchaseOrderItems] = await Promise.all([
    list('ingredients'),
    list('inventory'),
    list('purchaseOrders'),
    list('purchaseOrderItems')
  ]);

  const searchInput = document.querySelector('#demand-search');
  const filterSelect = document.querySelector('#demand-filter');
  const countEl = document.querySelector('#demand-result-count');
  const tbody = document.querySelector('#demand-rows');

  if (filterSelect) filterSelect.value = currentFilter;
  if (searchInput) searchInput.value = currentSearch;

  const rows = ingredients.map((ing) => ({
    ...ing,
    // EXTRA (not in the proposal ERD): ingredient.daily_use
    daily_use: Number(ing.daily_use) || 0,
    forecast: forecastDemand(ing),
    safety: safetyStock(ing),
    usable: usableStock(ing.ingredient_id, inventory, today),
    incoming: incomingStock(ing.ingredient_id, purchaseOrders, purchaseOrderItems),
    suggested: suggestedQuantity(ing, inventory, purchaseOrders, purchaseOrderItems, today),
    status: statusOf(ing, inventory, today)
  }));

  const restockCount = rows.filter((r) => r.suggested > 0).length;

  // Data array feeding table: ingredients (with forecastDemand, safetyStock, usableStock, incomingStock, suggestedQuantity)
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
    { class: 'text-slate-600', cell: (r) => `${formatUnitQty(r.daily_use, r.unit)}/day` },
    { class: 'font-medium text-slate-800', cell: (r) => formatUnitQty(r.forecast, r.unit) },
    { class: 'text-slate-600', cell: (r) => formatUnitQty(r.safety, r.unit) },
    { class: 'text-slate-700', cell: (r) => formatUnitQty(r.usable, r.unit) },
    { class: 'text-slate-600', cell: (r) => formatUnitQty(r.incoming, r.unit) },
    {
      cell: (r) =>
        r.suggested > 0
          ? el('span', {
              class: 'font-bold text-green-800',
              text: formatUnitQty(r.suggested, r.unit)
            })
          : el('span', { class: 'text-xs text-slate-600', text: '0 (Sufficient)' })
    },
    { cell: (r) => badge(r.status) }
  ];

  function applyFilters() {
    const q = currentSearch.trim().toLowerCase();
    const filtered = rows.filter((r) => {
      if (currentFilter === 'restock' && r.suggested <= 0) return false;
      if (!q) return true;
      return r.name.toLowerCase().includes(q) || r.status.toLowerCase().includes(q);
    });

    if (countEl) {
      countEl.textContent = `Showing ${filtered.length} of ${rows.length} ingredients • ${restockCount} need purchase`;
    }

    const emptyMsg = rows.length === 0
      ? 'No ingredients available for demand estimation.'
      : 'No ingredients match the current filter.';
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
      currentFilter = filterSelect.value;
      applyFilters();
    });
  }

  applyFilters();
});
