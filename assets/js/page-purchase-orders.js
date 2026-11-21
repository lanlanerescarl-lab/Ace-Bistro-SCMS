// Page script for purchase-orders.html: renders purchase orders table with search, ?status= filter, and Refresh button.
// Imports: list, refresh from ./api.js; badge, el from ./dom.js; formatDate, formatPeso from ./format.js; isOpenPo, poTotal from ./rules.js; load, validateEnumParam from ./states.js; renderRows from ./table.js; debounce from ./throttle.js.
// Exports: none.

import { list, refresh } from './api.js';
import { badge, el } from './dom.js';
import { formatDate, formatPeso } from './format.js';
import { isOpenPo, poTotal } from './rules.js';
import { load, validateEnumParam } from './states.js';
import { renderRows } from './table.js';
import { debounce } from './throttle.js';

const initialStatus =
  validateEnumParam('status', ['all', 'pending', 'awaiting', 'ordered', 'received', 'draft', 'cancelled']) ||
  'all';
let currentStatusFilter = initialStatus;
let currentSearch = '';

function matchesPoStatus(po, filter) {
  if (filter === 'all') return true;
  if (filter === 'pending') return isOpenPo(po);
  if (filter === 'awaiting') return po.status === 'Awaiting Delivery';
  if (filter === 'ordered') return po.status === 'Ordered';
  if (filter === 'received') return po.status === 'Received';
  if (filter === 'draft') return po.status === 'Draft';
  if (filter === 'cancelled') return po.status === 'Cancelled';
  return true;
}

async function loadPoCard() {
  await load('#po-list-card', async () => {
    const [purchaseOrders, purchaseOrderItems, suppliers, users] = await Promise.all([
      list('purchaseOrders'),
      list('purchaseOrderItems'),
      list('suppliers'),
      list('userAccounts')
    ]);

    const searchInput = document.querySelector('#po-search');
    const statusSelect = document.querySelector('#po-status-filter');
    const refreshBtn = document.querySelector('#po-refresh-btn');
    const countEl = document.querySelector('#po-result-count');
    const tbody = document.querySelector('#po-rows');

    if (statusSelect) statusSelect.value = currentStatusFilter;
    if (searchInput) searchInput.value = currentSearch;

    const supMap = new Map(suppliers.map((s) => [s.supplier_id, s.name]));
    const userMap = new Map(users.map((u) => [u.user_id, u.name]));

    const enriched = purchaseOrders
      .map((po) => ({
        ...po,
        poLabel: `PO-${po.po_id}`,
        supplierName: supMap.get(po.supplier_id) || 'Unknown supplier',
        creatorName: userMap.get(po.created_by) || 'Staff',
        total: poTotal(po.po_id, purchaseOrderItems)
      }))
      .sort((a, b) => b.po_id - a.po_id);

    const openTotal = enriched.filter(isOpenPo).length;

    // Data array feeding table: purchaseOrders (joined with suppliers, userAccounts, and purchaseOrderItems totals)
    const columns = [
      {
        cell: (r) =>
          el(
            'a',
            {
              href: `purchase-order-detail.html?id=${encodeURIComponent(String(r.po_id))}`,
              class: 'font-bold text-slate-900 hover:text-green-800 hover:underline'
            },
            r.poLabel
          )
      },
      {
        cell: (r) =>
          el(
            'a',
            {
              href: `supplier-detail.html?id=${encodeURIComponent(String(r.supplier_id))}`,
              class: 'font-medium text-slate-800 hover:text-green-800 hover:underline'
            },
            r.supplierName
          )
      },
      { class: 'text-slate-600', cell: (r) => formatDate(r.order_date) },
      {
        class: 'text-slate-600',
        cell: (r) => formatDate(r.received_date || r.expected_delivery)
      },
      { class: 'text-slate-600', cell: (r) => r.creatorName },
      { class: 'font-semibold text-slate-900', cell: (r) => formatPeso(r.total) },
      { cell: (r) => badge(r.status) }
    ];

    function applyFilters() {
      const q = currentSearch.trim().toLowerCase();
      const filtered = enriched.filter((r) => {
        if (!matchesPoStatus(r, currentStatusFilter)) return false;
        if (!q) return true;
        return (
          r.poLabel.toLowerCase().includes(q) ||
          r.supplierName.toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q)
        );
      });

      if (countEl) {
        countEl.textContent = `Showing ${filtered.length} of ${enriched.length} purchase orders • ${openTotal} open`;
      }

      const emptyMsg = enriched.length === 0
        ? 'No purchase orders created yet.'
        : 'No purchase orders match the current filter.';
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
        loadPoCard();
      });
    }

    applyFilters();
  });
}

await loadPoCard();
