// Page script for orders.html: renders read-only customer order records, filters, Refresh button, and Order Detail dialog.
// Imports: list, refresh from ./api.js; openDialog, wireDialog from ./dialog.js; badge, clear, el, icon from ./dom.js; formatDate, formatPeso from ./format.js; load, validateEnumParam from ./states.js; renderRows from ./table.js; debounce from ./throttle.js.
// Exports: none.

import { list, refresh } from './api.js';
import { openDialog, wireDialog } from './dialog.js';
import { badge, clear, el, icon } from './dom.js';
import { formatDate, formatPeso } from './format.js';
import { load, validateEnumParam } from './states.js';
import { renderRows } from './table.js';
import { debounce } from './throttle.js';

const initialStatus = validateEnumParam('status', ['all', 'completed', 'pending', 'cancelled']) || 'all';
let currentStatusFilter = initialStatus;
let currentSearch = '';

const orderDlg = wireDialog('#order-detail-dialog');
const dlgTitle = document.querySelector('#order-dialog-title');
const dlgSubtitle = document.querySelector('#order-dialog-subtitle');
const dlgItemsTbody = document.querySelector('#order-dialog-items');
const dlgPaymentBox = document.querySelector('#order-dialog-payment');

function formatDateTime(dtStr) {
  if (!dtStr) return '—';
  const [ymd, time] = String(dtStr).split(' ');
  const dateLabel = formatDate(ymd);
  return time ? `${dateLabel} · ${time}` : dateLabel;
}

function openOrderDialog(order, items, dishMap, payment, openerEl) {
  if (dlgTitle) dlgTitle.textContent = `Order #${order.order_id}`;
  if (dlgSubtitle) {
    dlgSubtitle.textContent = `${formatDateTime(order.order_datetime)} • ${order.order_type} • Cashier: ${order.cashierName}`;
  }

  // Data array feeding table: orderItems (filtered by order_id)
  const itemRows = items.map((it) => {
    const dish = dishMap.get(it.item_id);
    const qty = Number(it.quantity) || 0;
    const price = Number(it.unit_price) || 0;
    return {
      ...it,
      dishName: dish ? dish.name : `Item #${it.item_id}`,
      subtotal: qty * price
    };
  });

  renderRows(
    dlgItemsTbody,
    itemRows,
    [
      { class: 'font-semibold text-slate-900', cell: (r) => r.dishName },
      { class: 'text-slate-700', cell: (r) => String(r.quantity) },
      { class: 'text-slate-600', cell: (r) => formatPeso(r.unit_price) },
      { class: 'font-semibold text-slate-900', cell: (r) => formatPeso(r.subtotal) }
    ],
    'No items recorded for this order.'
  );

  if (dlgPaymentBox) {
    clear(dlgPaymentBox);
    dlgPaymentBox.appendChild(
      el(
        'div',
        { class: 'grid grid-cols-1 gap-3 sm:grid-cols-3' },
        el(
          'div',
          null,
          el('p', { class: 'text-slate-600', text: 'Order Status' }),
          el('div', { class: 'mt-1' }, badge(order.status))
        ),
        el(
          'div',
          null,
          el('p', { class: 'text-slate-600', text: 'Payment Method & Date' }),
          el('p', {
            class: 'mt-1 font-semibold text-slate-900',
            text: payment
              ? `${payment.payment_method} (${formatDate(payment.payment_date)})`
              : 'No payment recorded'
          })
        ),
        el(
          'div',
          null,
          el('p', { class: 'text-slate-600', text: 'Order Total' }),
          el('p', { class: 'mt-1 text-base font-bold text-slate-900', text: formatPeso(order.total) })
        )
      )
    );
  }

  openDialog(orderDlg, openerEl);
}

const STATUS_MAP = {
  completed: 'Completed',
  pending: 'Pending',
  cancelled: 'Cancelled'
};

async function loadOrdersCard() {
  await load('#orders-list-card', async () => {
    const [orders, orderItems, payments, menuItems, users] = await Promise.all([
      list('customerOrders'),
      list('orderItems'),
      list('payments'),
      list('menuItems'),
      list('userAccounts')
    ]);

    const searchInput = document.querySelector('#orders-search');
    const statusSelect = document.querySelector('#orders-status-filter');
    const refreshBtn = document.querySelector('#orders-refresh-btn');
    const countEl = document.querySelector('#orders-result-count');
    const tbody = document.querySelector('#orders-rows');

    if (statusSelect) statusSelect.value = currentStatusFilter;
    if (searchInput) searchInput.value = currentSearch;

    const userMap = new Map(users.map((u) => [u.user_id, u.name]));
    const dishMap = new Map(menuItems.map((m) => [m.item_id, m]));
    const paymentByOrder = new Map(payments.map((p) => [p.order_id, p]));
    const itemsByOrder = new Map();
    for (const it of orderItems) {
      if (!itemsByOrder.has(it.order_id)) itemsByOrder.set(it.order_id, []);
      itemsByOrder.get(it.order_id).push(it);
    }

    const enriched = orders
      .map((o) => {
        const pay = paymentByOrder.get(o.order_id) || null;
        return {
          ...o,
          cashierName: userMap.get(o.user_id) || 'Staff',
          paymentMethod: pay ? pay.payment_method : '—',
          payment: pay,
          items: itemsByOrder.get(o.order_id) || []
        };
      })
      .sort((a, b) => b.order_id - a.order_id);

    // Data array feeding table: customerOrders (joined with userAccounts, payments, and orderItems)
    const columns = [
      { class: 'font-bold text-slate-900', cell: (r) => `#${r.order_id}` },
      { class: 'text-slate-600', cell: (r) => formatDateTime(r.order_datetime) },
      { class: 'text-slate-800', cell: (r) => r.order_type },
      { class: 'text-slate-600', cell: (r) => r.cashierName },
      { class: 'text-slate-600', cell: (r) => r.paymentMethod },
      { class: 'font-semibold text-slate-900', cell: (r) => formatPeso(r.total) },
      { cell: (r) => badge(r.status) },
      {
        cell: (r) => {
          const btn = el(
            'button',
            {
              type: 'button',
              class: 'btn-secondary text-xs',
              dataset: { viewOrderId: r.order_id }
            },
            icon('receipt', 'size-3.5'),
            el('span', { text: 'View order' })
          );
          btn.addEventListener('click', () =>
            openOrderDialog(r, r.items, dishMap, r.payment, btn)
          );
          return btn;
        }
      }
    ];

    function applyFilters() {
      const q = currentSearch.trim().toLowerCase();
      const targetStatus = STATUS_MAP[currentStatusFilter] || null;
      const filtered = enriched.filter((r) => {
        if (targetStatus && r.status !== targetStatus) return false;
        if (!q) return true;
        return (
          String(r.order_id).includes(q) ||
          r.cashierName.toLowerCase().includes(q) ||
          r.order_type.toLowerCase().includes(q) ||
          r.paymentMethod.toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q)
        );
      });

      if (countEl) {
        countEl.textContent = `Showing ${filtered.length} of ${enriched.length} orders`;
      }

      const emptyMsg = enriched.length === 0
        ? 'No customer orders recorded yet.'
        : 'No orders match the current filter.';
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
        loadOrdersCard();
      });
    }

    applyFilters();
  });
}

await loadOrdersCard();
