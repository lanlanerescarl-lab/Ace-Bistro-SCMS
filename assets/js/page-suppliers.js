// Page script for suppliers.html: renders vendor directory, debounced search, Refresh button, and Add supplier dialog.
// Imports: list, refresh from ./api.js; openDialog, wireDialog from ./dialog.js; badge, el from ./dom.js; wireForm from ./form.js; isOpenPo from ./rules.js; load from ./states.js; renderRows from ./table.js; debounce from ./throttle.js.
// Exports: none.

import { list, refresh } from './api.js';
import { openDialog, wireDialog } from './dialog.js';
import { badge, el } from './dom.js';
import { wireForm } from './form.js';
import { isOpenPo } from './rules.js';
import { load } from './states.js';
import { renderRows } from './table.js';
import { debounce } from './throttle.js';

let currentSearch = '';

const dlg = wireDialog('#supplier-dialog');
const openBtn = document.querySelector('#open-add-supplier-btn');
const formEl = document.querySelector('#supplier-form');

if (openBtn) {
  openBtn.addEventListener('click', () => openDialog(dlg, openBtn));
}

wireForm(formEl, {
  resource: 'suppliers',
  method: 'POST'
});

async function loadSuppliersCard() {
  await load('#suppliers-list-card', async () => {
    const [suppliers, supplierItems, purchaseOrders] = await Promise.all([
      list('suppliers'),
      list('supplierItems'),
      list('purchaseOrders')
    ]);

    const searchInput = document.querySelector('#suppliers-search');
    const refreshBtn = document.querySelector('#suppliers-refresh-btn');
    const countEl = document.querySelector('#suppliers-result-count');
    const tbody = document.querySelector('#suppliers-rows');

    if (searchInput) searchInput.value = currentSearch;

    const itemCountBySup = new Map();
    for (const si of supplierItems) {
      itemCountBySup.set(si.supplier_id, (itemCountBySup.get(si.supplier_id) || 0) + 1);
    }

    const openPoCountBySup = new Map();
    for (const po of purchaseOrders) {
      if (isOpenPo(po)) {
        openPoCountBySup.set(po.supplier_id, (openPoCountBySup.get(po.supplier_id) || 0) + 1);
      }
    }

    const enriched = suppliers.map((s) => ({
      ...s,
      itemCount: itemCountBySup.get(s.supplier_id) || 0,
      openPoCount: openPoCountBySup.get(s.supplier_id) || 0
    }));

    // Data array feeding table: suppliers (joined with supplierItems count and open purchaseOrders count)
    const columns = [
      {
        cell: (r) =>
          el(
            'a',
            {
              href: `supplier-detail.html?id=${encodeURIComponent(String(r.supplier_id))}`,
              class: 'font-semibold text-slate-900 hover:text-green-800 hover:underline'
            },
            r.name
          )
      },
      { class: 'text-slate-600', cell: (r) => r.contact },
      {
        class: 'text-slate-800 font-medium',
        cell: (r) => `${r.lead_time_days} ${Number(r.lead_time_days) === 1 ? 'day' : 'days'}`
      },
      { class: 'text-slate-600', cell: (r) => `${r.itemCount} items` },
      {
        cell: (r) =>
          r.openPoCount > 0
            ? badge('Awaiting Delivery', `${r.openPoCount} open`)
            : el('span', { class: 'text-xs text-slate-600', text: 'None' })
      }
    ];

    function applyFilters() {
      const q = currentSearch.trim().toLowerCase();
      const filtered = enriched.filter((r) => {
        if (!q) return true;
        return (
          r.name.toLowerCase().includes(q) ||
          String(r.contact || '').toLowerCase().includes(q)
        );
      });

      if (countEl) {
        countEl.textContent = `Showing ${filtered.length} of ${enriched.length} suppliers`;
      }

      const emptyMsg = enriched.length === 0
        ? 'No suppliers registered yet.'
        : 'No suppliers match the current search.';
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

    if (refreshBtn && !refreshBtn.dataset.wired) {
      refreshBtn.dataset.wired = 'true';
      refreshBtn.addEventListener('click', () => {
        refresh();
        loadSuppliersCard();
      });
    }

    applyFilters();
  });
}

await loadSuppliersCard();
