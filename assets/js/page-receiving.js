// Page script for receiving.html: manages goods receiving form and updates on-screen incoming quantities (nothing stored).
// Imports: list from ./api.js; ROLE, getToday from ./config.js; badge, clear, el, icon from ./dom.js; wireForm from ./form.js; formatDate, formatUnitQty from ./format.js; isOpenPo from ./rules.js; load, validateIdParam from ./states.js; renderRows from ./table.js.
// Exports: none.

import { list } from './api.js';
import { ROLE, getToday } from './config.js';
import { badge, clear, el, icon } from './dom.js';
import { wireForm } from './form.js';
import { formatDate, formatUnitQty } from './format.js';
import { isOpenPo } from './rules.js';
import { load, validateIdParam } from './states.js';
import { renderRows } from './table.js';

const today = getToday();
const requestedPoId = validateIdParam('id');
const canViewPurchaseOrders = ROLE === 'admin' || ROLE === 'procurement';

const topActions = document.querySelector('#receiving-top-actions');
const formEl = document.querySelector('#receiving-form');
const poSelect = document.querySelector('#rec-po-select');
const poHelp = document.querySelector('#rec-po-help');
const itemSelect = document.querySelector('#rec-item-select');
const itemHelp = document.querySelector('#rec-item-help');
const qtyInput = document.querySelector('#rec-qty-input');
const costInput = document.querySelector('#rec-cost-input');
const dateInput = document.querySelector('#rec-date-input');
const submitBtn = document.querySelector('#rec-submit-btn');

if (dateInput) dateInput.value = today;

if (topActions && canViewPurchaseOrders) {
  clear(topActions);
  topActions.appendChild(
    el(
      'a',
      { href: 'purchase-orders.html?status=pending', class: 'btn-secondary' },
      icon('clipboard-list', 'size-4'),
      el('span', { text: 'Open purchase orders' })
    )
  );
}

await load('#receiving-list-card', async () => {
  const [purchaseOrders, purchaseOrderItems, suppliers, ingredients] = await Promise.all([
    list('purchaseOrders'),
    list('purchaseOrderItems'),
    list('suppliers'),
    list('ingredients')
  ]);

  const supMap = new Map(suppliers.map((s) => [s.supplier_id, s]));
  const ingMap = new Map(ingredients.map((i) => [i.ingredient_id, i]));
  const openPos = purchaseOrders.filter(isOpenPo);
  const openPoMap = new Map(openPos.map((p) => [p.po_id, p]));

  const lines = purchaseOrderItems
    .filter((item) => openPoMap.has(item.po_id))
    .map((item) => {
      const po = openPoMap.get(item.po_id);
      const sup = po ? supMap.get(po.supplier_id) : null;
      const ing = ingMap.get(item.ingredient_id);
      return {
        ...item,
        po,
        supplierName: sup ? sup.name : 'Unknown supplier',
        ingredientName: ing ? ing.name : `Ingredient #${item.ingredient_id}`,
        unit: ing ? ing.unit : '',
        receivedLocal: Number(item.quantity_received) || 0
      };
    });

  function populatePoAndLineSelects() {
    if (!poSelect || !itemSelect) return;
    clear(poSelect);
    clear(itemSelect);

    if (openPos.length === 0) {
      poSelect.disabled = true;
      poSelect.appendChild(el('option', { value: '', text: 'No open purchase orders' }));
      if (poHelp) poHelp.textContent = 'Create a purchase order first before recording a delivery.';
      itemSelect.disabled = true;
      itemSelect.appendChild(el('option', { value: '', text: 'No open PO items' }));
      if (itemHelp) itemHelp.textContent = 'No pending line items available.';
      if (submitBtn) submitBtn.disabled = true;
      return;
    }

    poSelect.disabled = false;
    itemSelect.disabled = false;
    if (submitBtn) submitBtn.disabled = false;
    if (poHelp) poHelp.textContent = 'Select an open purchase order awaiting delivery.';
    if (itemHelp) itemHelp.textContent = 'Select the ordered ingredient line being received.';

    for (const po of openPos) {
      const sup = supMap.get(po.supplier_id);
      poSelect.appendChild(
        el('option', {
          value: String(po.po_id),
          text: `PO-${po.po_id} · ${sup ? sup.name : 'Supplier'} (${po.status})`
        })
      );
    }

    if (requestedPoId && openPoMap.has(requestedPoId)) {
      poSelect.value = String(requestedPoId);
    }

    syncLineItemsForSelectedPo();
  }

  function syncLineItemsForSelectedPo() {
    if (!poSelect || !itemSelect) return;
    const selectedPoId = Number(poSelect.value);
    const poLines = lines.filter((l) => l.po_id === selectedPoId);
    clear(itemSelect);

    if (poLines.length === 0) {
      itemSelect.disabled = true;
      itemSelect.appendChild(el('option', { value: '', text: 'No items on selected PO' }));
      return;
    }

    itemSelect.disabled = false;
    for (const l of poLines) {
      const rem = Math.max(0, Number(l.quantity) - l.receivedLocal);
      itemSelect.appendChild(
        el('option', {
          value: String(l.po_item_id),
          text: `${l.ingredientName} — ${formatUnitQty(rem, l.unit)} remaining`
        })
      );
    }
    prefillInputsForLine();
  }

  function prefillInputsForLine() {
    if (!itemSelect) return;
    const lineId = Number(itemSelect.value);
    const line = lines.find((l) => l.po_item_id === lineId);
    if (!line) return;
    const rem = Math.max(0, Number(line.quantity) - line.receivedLocal);
    if (qtyInput) qtyInput.value = String(rem > 0 ? rem : line.quantity);
    if (costInput) costInput.value = String(line.unit_cost);
  }

  if (poSelect) poSelect.addEventListener('change', syncLineItemsForSelectedPo);
  if (itemSelect) itemSelect.addEventListener('change', prefillInputsForLine);

  function renderIncomingTable() {
    const countEl = document.querySelector('#receiving-result-count');
    const tbody = document.querySelector('#receiving-incoming-rows');
    const totalRemainingCount = lines.filter((l) => Number(l.quantity) - l.receivedLocal > 0).length;

    if (countEl) {
      countEl.textContent = `Showing ${lines.length} open PO line items • ${totalRemainingCount} awaiting receipt`;
    }

    // Data array feeding table: purchaseOrderItems (filtered to open purchaseOrders)
    const columns = [
      {
        cell: (r) =>
          canViewPurchaseOrders
            ? el(
                'a',
                {
                  href: `purchase-order-detail.html?id=${encodeURIComponent(String(r.po_id))}`,
                  class: 'font-bold text-slate-900 hover:text-green-800 hover:underline'
                },
                `PO-${r.po_id}`
              )
            : el('span', { class: 'font-bold text-slate-900', text: `PO-${r.po_id}` })
      },
      { class: 'text-slate-600', cell: (r) => r.supplierName },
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
      { class: 'text-slate-700', cell: (r) => formatUnitQty(r.quantity, r.unit) },
      { class: 'text-slate-700', cell: (r) => formatUnitQty(r.receivedLocal, r.unit) },
      {
        class: 'font-bold text-green-800',
        cell: (r) => {
          const rem = Math.max(0, Number(r.quantity) - r.receivedLocal);
          return formatUnitQty(rem, r.unit);
        }
      },
      { class: 'text-slate-600', cell: (r) => formatDate(r.po?.expected_delivery) },
      {
        cell: (r) => {
          const rem = Math.max(0, Number(r.quantity) - r.receivedLocal);
          return rem === 0 ? badge('Received') : badge(r.po?.status || 'Awaiting Delivery');
        }
      }
    ];

    renderRows(
      tbody,
      lines,
      columns,
      'No incoming deliveries on open purchase orders.'
    );
  }

  populatePoAndLineSelects();
  renderIncomingTable();

  wireForm(formEl, {
    resource: 'purchaseOrderItems',
    method: 'PUT',
    onSuccess: (_res, body) => {
      const targetId = Number(body.po_item_id);
      const addedQty = Number(body.quantity_received) || 0;
      const line = lines.find((l) => l.po_item_id === targetId);
      if (line && addedQty > 0) {
        line.receivedLocal = Math.min(Number(line.quantity), line.receivedLocal + addedQty);
        syncLineItemsForSelectedPo();
        renderIncomingTable();
      }
    }
  });
});
