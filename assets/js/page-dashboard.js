// Page script for dashboard.html: computes KPIs, charts, inventory status, suggested purchases, open POs, and wastage from api.js data.
// Imports: list from ./api.js; renderBarChart, renderLineChart from ./charts.js; getToday from ./config.js; badge, bar, clear, el, icon from ./dom.js; formatDate, formatDayAria, formatLongDate, formatPeso, formatShortDate, formatStock, formatUnitQty, parseUtcYmd from ./format.js; alertCounts, earliestExpiry, isOpenPo, monthPurchasesTotal, nearExpiryList, poTotal, statusOf, suggestedPurchaseList, usableStock from ./rules.js; emptyPanel, load from ./states.js; renderRows from ./table.js.
// Exports: none.

import { list } from './api.js';
import { renderBarChart, renderLineChart } from './charts.js';
import { getToday } from './config.js';
import { badge, bar, clear, el, icon } from './dom.js';
import {
  formatDate,
  formatDayAria,
  formatLongDate,
  formatPeso,
  formatShortDate,
  formatStock,
  formatUnitQty,
  parseUtcYmd
} from './format.js';
import {
  alertCounts,
  earliestExpiry,
  isOpenPo,
  monthPurchasesTotal,
  nearExpiryList,
  poTotal,
  statusOf,
  suggestedPurchaseList,
  usableStock
} from './rules.js';
import { emptyPanel, load } from './states.js';
import { renderRows } from './table.js';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonthLabel(ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || '';
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS_SHORT[m - 1] || ''} ${y}`;
}

function formatMonthShort(ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || '';
  const [, m] = ym.split('-').map(Number);
  return MONTHS_SHORT[m - 1] || '';
}

const today = getToday();
const dateEl = document.querySelector('#dashboard-date');
if (dateEl) dateEl.textContent = formatLongDate(today);

// Load 1: KPI summary cards
await load('#kpi-card-group', async () => {
  const [daily, ingredients, inventory, purchaseOrders] = await Promise.all([
    list('daily'),
    list('ingredients'),
    list('inventory'),
    list('purchaseOrders')
  ]);

  const salesValEl = document.querySelector('#kpi-sales-value');
  const salesSubEl = document.querySelector('#kpi-sales-sub');
  const lowValEl = document.querySelector('#kpi-low-stock-value');
  const poValEl = document.querySelector('#kpi-pending-po-value');
  const poSubEl = document.querySelector('#kpi-pending-po-sub');
  const nearValEl = document.querySelector('#kpi-near-expiry-value');

  const todayRow = daily.find((d) => d.date === today) || daily[daily.length - 1] || null;
  const prevRow = daily.length >= 2 ? daily[daily.length - 2] : null;
  if (salesValEl) salesValEl.textContent = formatPeso(todayRow ? todayRow.sales : 0);
  if (salesSubEl) {
    clear(salesSubEl);
    if (todayRow && prevRow && prevRow.sales > 0) {
      const pct = Math.round(((todayRow.sales - prevRow.sales) / prevRow.sales) * 100);
      const sign = pct >= 0 ? '+' : '';
      salesSubEl.append(icon('arrow-up-right', 'size-3.5'), el('span', { text: `${sign}${pct}% vs yesterday` }));
    } else {
      salesSubEl.textContent = 'No comparison data yet';
    }
  }

  const counts = alertCounts(ingredients, inventory, 'admin', today);
  if (lowValEl) lowValEl.textContent = String(counts.lowStockCount);
  if (nearValEl) nearValEl.textContent = String(counts.nearExpiryCount);

  const openPos = purchaseOrders.filter(isOpenPo);
  const awaitingCount = openPos.filter((po) => po.status === 'Awaiting Delivery').length;
  if (poValEl) poValEl.textContent = String(openPos.length);
  if (poSubEl) poSubEl.textContent = `${awaitingCount} awaiting delivery`;
});

// Load 2: Daily and Monthly Sales Trend line chart
await load('#sales-trend-card', async () => {
  const [daily, monthly] = await Promise.all([list('daily'), list('monthly')]);
  const rangeEl = document.querySelector('#sales-trend-range');
  const chartBox = document.querySelector('#sales-trend-chart');
  const btnDaily = document.querySelector('#trend-btn-daily');
  const btnMonthly = document.querySelector('#trend-btn-monthly');

  const recent7 = daily.slice(-7);

  function setToggleStyle(isDaily) {
    if (!btnDaily || !btnMonthly) return;
    btnDaily.setAttribute('aria-pressed', isDaily ? 'true' : 'false');
    btnMonthly.setAttribute('aria-pressed', isDaily ? 'false' : 'true');
    btnDaily.className = isDaily
      ? 'min-h-11 rounded-md bg-white px-3.5 py-1 text-xs font-semibold text-slate-900 shadow-2xs cursor-pointer'
      : 'min-h-11 rounded-md px-3.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer';
    btnMonthly.className = !isDaily
      ? 'min-h-11 rounded-md bg-white px-3.5 py-1 text-xs font-semibold text-slate-900 shadow-2xs cursor-pointer'
      : 'min-h-11 rounded-md px-3.5 py-1 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer';
  }

  function drawDaily() {
    setToggleStyle(true);
    if (rangeEl) {
      if (recent7.length > 0) {
        const start = formatShortDate(recent7[0].date);
        const end = `${formatShortDate(recent7[recent7.length - 1].date)} ${recent7[recent7.length - 1].date.slice(0, 4)}`;
        rangeEl.textContent = `${start} – ${end} • Sales in Philippine pesos`;
      } else {
        rangeEl.textContent = 'Sales in Philippine pesos';
      }
    }
    // Data array feeding chart: daily (last 7 rows)
    renderLineChart(
      chartBox,
      recent7.map((d) => ({
        label: formatShortDate(d.date),
        tooltipLabel: formatDayAria(d.date),
        value: d.sales
      })),
      {
        ariaLabel: 'Daily sales trend over the last 7 days in Philippine pesos',
        labelHeader: 'Date',
        valueHeader: 'Sales',
        yMaxOverride: 15000
      }
    );
  }

  function drawMonthly() {
    setToggleStyle(false);
    if (rangeEl) {
      if (monthly.length > 0) {
        const start = formatMonthShort(monthly[0].month);
        const end = formatMonthLabel(monthly[monthly.length - 1].month);
        rangeEl.textContent = `${start} – ${end} • Sales in Philippine pesos`;
      } else {
        rangeEl.textContent = 'Sales in Philippine pesos';
      }
    }
    // Data array feeding chart: monthly (6 rows)
    renderLineChart(
      chartBox,
      monthly.map((m) => ({
        label: formatMonthShort(m.month),
        tooltipLabel: formatMonthLabel(m.month),
        value: m.sales
      })),
      {
        ariaLabel: 'Monthly sales trend over the last 6 months in Philippine pesos',
        labelHeader: 'Month',
        valueHeader: 'Sales',
        yMaxOverride: 360000
      }
    );
  }

  if (btnDaily) btnDaily.addEventListener('click', drawDaily);
  if (btnMonthly) btnMonthly.addEventListener('click', drawMonthly);
  drawDaily();
});

// Load 3: Best-Selling and Slow-Moving Dishes
await load('#best-selling-card', async () => {
  const [menuItems, portionsToday] = await Promise.all([list('menuItems'), list('portionsToday')]);
  const listEl = document.querySelector('#best-selling-list');
  if (!listEl) return;
  clear(listEl);

  const byId = new Map(menuItems.map((m) => [m.item_id, m]));
  const ranked = portionsToday
    .filter((p) => Number(p.portions) > 0 && byId.has(p.item_id))
    .map((p) => ({
      name: byId.get(p.item_id).name,
      portions: Number(p.portions)
    }))
    .sort((a, b) => b.portions - a.portions);

  if (ranked.length === 0) {
    listEl.appendChild(emptyPanel('No dish portions recorded today.'));
    return;
  }

  const maxPortions = ranked[0].portions || 1;
  const topFour = ranked.slice(0, 4);
  const slowest = ranked.length > 4 ? ranked[ranked.length - 1] : null;
  // Every bar is at least 3:1 against its track and the white card (WCAG 1.4.11); the number beside it carries the value.
  const barColors = ['fill-brand', 'fill-brand', 'fill-brand', 'fill-brand'];

  topFour.forEach((dish, idx) => {
    const pct = Math.round((dish.portions / maxPortions) * 100);
    listEl.appendChild(
      el(
        'div',
        { class: 'space-y-1.5' },
        el(
          'div',
          { class: 'flex items-center justify-between text-xs' },
          el('span', { class: 'font-semibold text-slate-900', text: dish.name }),
          el('span', { class: 'font-medium text-slate-700', text: String(dish.portions) })
        ),
        bar(pct, barColors[idx] || 'fill-brand')
      )
    );
  });

  if (slowest) {
    const pct = Math.round((slowest.portions / maxPortions) * 100);
    listEl.appendChild(
      el(
        'div',
        { class: 'space-y-1.5 pt-1' },
        el(
          'div',
          { class: 'flex items-center justify-between text-xs' },
          el('span', { class: 'font-semibold text-amber-800', text: `${slowest.name} · Slow-moving` }),
          el('span', { class: 'font-medium text-slate-700', text: String(slowest.portions) })
        ),
        bar(pct, 'fill-amber-700')
      )
    );
  }
});

// Load 4: Current Ingredient Inventory Status table (first 7 of 32 ingredients)
await load('#inventory-status-card', async () => {
  const [ingredients, inventory] = await Promise.all([list('ingredients'), list('inventory')]);
  const countEl = document.querySelector('#inventory-status-count');
  const tbody = document.querySelector('#inventory-status-rows');

  const counts = alertCounts(ingredients, inventory, 'admin', today);
  const shownRows = ingredients.slice(0, 7).map((ing) => ({
    ...ing,
    usable: usableStock(ing.ingredient_id, inventory, today),
    expiry: earliestExpiry(ing.ingredient_id, inventory, today),
    status: statusOf(ing, inventory, today)
  }));

  if (countEl) {
    countEl.textContent = `Showing ${shownRows.length} of ${ingredients.length} ingredients • ${counts.lowStockCount} ingredients need restocking`;
  }

  // Data array feeding table: ingredients (first 7 joined with inventory batches)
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
    { class: 'text-slate-800', cell: (r) => formatStock(r.usable, r.unit) },
    { class: 'text-slate-600', cell: (r) => formatStock(r.reorder_level, r.unit) },
    { class: 'text-slate-600', cell: (r) => (r.expiry ? formatDate(r.expiry) : '—') },
    { cell: (r) => badge(r.status) }
  ];

  renderRows(tbody, shownRows, columns, 'No ingredients yet.', {
    label: 'Add ingredient',
    href: 'ingredient-form.html',
    roles: ['admin', 'inventory']
  });
});

// Load 5: Suggested Purchase Quantities
await load('#suggested-purchases-card', async () => {
  const [ingredients, inventory, purchaseOrders, purchaseOrderItems] = await Promise.all([
    list('ingredients'),
    list('inventory'),
    list('purchaseOrders'),
    list('purchaseOrderItems')
  ]);
  const listEl = document.querySelector('#suggested-purchases-list');
  if (!listEl) return;
  clear(listEl);

  const items = suggestedPurchaseList(ingredients, inventory, purchaseOrders, purchaseOrderItems, today);
  if (items.length === 0) {
    listEl.appendChild(emptyPanel('No suggested purchases right now.'));
    return;
  }

  const ul = el('ul', { class: 'divide-y divide-slate-100' });
  for (const item of items) {
    ul.appendChild(
      el(
        'li',
        { class: 'flex items-center justify-between py-2.5 text-sm' },
        el(
          'a',
          {
            href: `inventory-item.html?id=${encodeURIComponent(String(item.ingredient_id))}`,
            class: 'font-semibold text-slate-900 hover:text-green-800 hover:underline'
          },
          item.name
        ),
        el('span', {
          class: 'font-bold text-green-800',
          text: formatUnitQty(item.suggested_quantity, item.unit)
        })
      )
    );
  }
  listEl.appendChild(ul);
});

// Load 6: Pending Purchase Orders
await load('#pending-po-card', async () => {
  const [purchaseOrders, suppliers] = await Promise.all([list('purchaseOrders'), list('suppliers')]);
  const listEl = document.querySelector('#pending-po-list');
  const footerEl = document.querySelector('#pending-po-footer');
  if (!listEl) return;
  clear(listEl);

  const supMap = new Map(suppliers.map((s) => [s.supplier_id, s.name]));
  const openPos = purchaseOrders.filter(isOpenPo);

  if (openPos.length === 0) {
    listEl.appendChild(emptyPanel('No pending purchase orders.'));
    if (footerEl) footerEl.textContent = '0 open orders';
    return;
  }

  const ul = el('ul', { class: 'divide-y divide-slate-100' });
  for (const po of openPos) {
    ul.appendChild(
      el(
        'li',
        { class: 'py-2.5' },
        el(
          'a',
          {
            href: `purchase-order-detail.html?id=${encodeURIComponent(String(po.po_id))}`,
            class: 'block rounded-lg hover:bg-slate-50 -mx-2 px-2 py-1'
          },
          el(
            'div',
            { class: 'flex items-center justify-between' },
            el('span', { class: 'text-sm font-bold text-slate-900', text: `PO-${po.po_id}` }),
            badge(po.status)
          ),
          el('p', {
            class: 'mt-0.5 text-xs text-slate-600',
            text: supMap.get(po.supplier_id) || 'Unknown supplier'
          })
        )
      )
    );
  }
  listEl.appendChild(ul);

  if (footerEl) {
    const expDates = openPos.map((p) => p.expected_delivery).filter(Boolean).sort();
    if (expDates.length > 0) {
      const firstDt = parseUtcYmd(expDates[0]);
      const lastDt = parseUtcYmd(expDates[expDates.length - 1]);
      if (firstDt && lastDt) {
        const d1 = firstDt.getUTCDate();
        const d2 = lastDt.getUTCDate();
        const mon = MONTHS_SHORT[lastDt.getUTCMonth()];
        const rangeStr = d1 === d2 ? `${d1} ${mon}` : `${d1}–${d2} ${mon}`;
        footerEl.textContent = `${openPos.length} open orders • Deliveries expected ${rangeStr}`;
      } else {
        footerEl.textContent = `${openPos.length} open orders`;
      }
    } else {
      footerEl.textContent = `${openPos.length} open orders`;
    }
  }
});

// Load 7: Near-Expiry and Wastage
await load('#near-expiry-card', async () => {
  const [ingredients, inventory, daily] = await Promise.all([
    list('ingredients'),
    list('inventory'),
    list('daily')
  ]);
  const listEl = document.querySelector('#near-expiry-list');
  const wastageEl = document.querySelector('#wastage-week-total');
  if (!listEl) return;
  clear(listEl);

  const items = nearExpiryList(ingredients, inventory, today);
  const weekWastage = daily.slice(-7).reduce((sum, d) => sum + (Number(d.wastage) || 0), 0);
  if (wastageEl) wastageEl.textContent = formatPeso(weekWastage);

  if (items.length === 0) {
    listEl.appendChild(emptyPanel('No items expiring within 3 days.'));
    return;
  }

  const ul = el('ul', { class: 'space-y-2.5' });
  for (const item of items) {
    const pillText = item.days_left === 0 ? 'Today' : formatShortDate(item.expiry_date);
    ul.appendChild(
      el(
        'li',
        { class: 'flex items-center justify-between text-xs' },
        el(
          'a',
          {
            href: `inventory-item.html?id=${encodeURIComponent(String(item.ingredient_id))}`,
            class: 'font-semibold text-slate-900 hover:text-green-800 hover:underline'
          },
          `${item.name} · ${formatUnitQty(item.current_quantity, item.unit)}`
        ),
        el('span', {
          class: 'rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-800',
          text: pillText
        })
      )
    );
  }
  listEl.appendChild(ul);
});

// Load 8: Purchase History and Spending Summary
await load('#purchase-history-card', async () => {
  const [purchaseOrders, purchaseOrderItems, suppliers, daily] = await Promise.all([
    list('purchaseOrders'),
    list('purchaseOrderItems'),
    list('suppliers'),
    list('daily')
  ]);
  const totalEl = document.querySelector('#purchase-month-total');
  const chartEl = document.querySelector('#purchase-history-chart');
  const rangeEl = document.querySelector('#purchase-history-range');
  const latestEl = document.querySelector('#purchase-history-latest');

  const currentMonth = today.slice(0, 7);
  const monthTotal = monthPurchasesTotal(purchaseOrders, purchaseOrderItems, currentMonth);
  if (totalEl) totalEl.textContent = formatPeso(monthTotal);

  const monthDaily = daily.filter((d) => String(d.date).startsWith(currentMonth));
  // Data array feeding chart: daily (current month rows)
  renderBarChart(
    chartEl,
    monthDaily.map((d) => {
      const dt = parseUtcYmd(d.date);
      return {
        label: dt ? String(dt.getUTCDate()) : d.date,
        tooltipLabel: formatDayAria(d.date),
        value: d.purchases,
        highlight: d.date === today
      };
    }),
    {
      ariaLabel: 'November daily purchase spending in Philippine pesos',
      labelHeader: 'Day of Month',
      valueHeader: 'Purchases'
    }
  );

  if (rangeEl) {
    if (monthDaily.length > 0) {
      const firstDt = parseUtcYmd(monthDaily[0].date);
      const lastDt = parseUtcYmd(monthDaily[monthDaily.length - 1].date);
      if (firstDt && lastDt) {
        const mon = MONTHS_SHORT[lastDt.getUTCMonth()];
        rangeEl.textContent = `${firstDt.getUTCDate()}–${lastDt.getUTCDate()} ${mon} ${lastDt.getUTCFullYear()} • Daily purchases`;
      }
    } else {
      rangeEl.textContent = 'No purchases recorded yet';
    }
  }

  if (latestEl) {
    clear(latestEl);
    const supMap = new Map(suppliers.map((s) => [s.supplier_id, s.name]));
    const activePos = purchaseOrders
      .filter((po) => po.status !== 'Draft' && po.status !== 'Cancelled')
      .sort((a, b) => String(b.order_date).localeCompare(String(a.order_date)) || b.po_id - a.po_id);

    if (activePos.length > 0) {
      const latest = activePos[0];
      const supName = supMap.get(latest.supplier_id) || 'Supplier';
      const amt = poTotal(latest.po_id, purchaseOrderItems);
      latestEl.append(
        el(
          'a',
          {
            href: `purchase-order-detail.html?id=${encodeURIComponent(String(latest.po_id))}`,
            class: 'hover:text-green-800 hover:underline'
          },
          `Latest · ${supName}`
        ),
        el('span', { class: 'font-bold text-slate-900', text: formatPeso(amt) })
      );
    } else {
      latestEl.appendChild(el('span', { text: 'No completed purchase orders yet' }));
    }
  }
});
