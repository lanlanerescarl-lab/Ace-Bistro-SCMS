// Page script for procurement.html: renders suggested purchase list from rules.js and wires Create PO dialog.
// Imports: list from ./api.js; getToday from ./config.js; openDialog, wireDialog from ./dialog.js; badge, clear, el, icon from ./dom.js; clearFieldErrors, wireForm from ./form.js; addDays, formatPeso, formatUnitQty from ./format.js; statusOf, suggestedPurchaseList from ./rules.js; load from ./states.js; renderRows from ./table.js.
// Exports: none.

import { list } from './api.js';
import { getToday } from './config.js';
import { openDialog, wireDialog } from './dialog.js';
import { badge, clear, el, icon } from './dom.js';
import { clearFieldErrors, wireForm } from './form.js';
import { addDays, formatPeso, formatUnitQty } from './format.js';
import { statusOf, suggestedPurchaseList } from './rules.js';
import { load } from './states.js';
import { renderRows } from './table.js';

const today = getToday();
const dlg = wireDialog('#create-po-dialog');
const openBtn = document.querySelector('#open-create-po-btn');
const formEl = document.querySelector('#create-po-form');
const supSelect = document.querySelector('#po-supplier');
const supHelp = document.querySelector('#po-supplier-help');
const ingSelect = document.querySelector('#po-ingredient');
const ingHelp = document.querySelector('#po-ingredient-help');
const qtyInput = document.querySelector('#po-quantity');
const costInput = document.querySelector('#po-unit-cost');
const orderDateInput = document.querySelector('#po-order-date');
const expDateInput = document.querySelector('#po-expected-date');
const submitBtn = document.querySelector('#po-submit-btn');
const createdLinkWrap = document.querySelector('#po-created-link-wrap');
const formResultBox = formEl ? formEl.querySelector('[data-form-result]') : null;

if (orderDateInput) orderDateInput.value = today;
if (expDateInput) expDateInput.value = addDays(today, 2);

let latestPoId = null;

function openCreatePoDialog(prefill = null, openerEl = null) {
  clearFieldErrors(formEl);
  if (formResultBox) formResultBox.classList.add('hidden');
  if (createdLinkWrap) createdLinkWrap.classList.add('hidden');

  if (prefill) {
    if (supSelect && prefill.supplier_id) supSelect.value = String(prefill.supplier_id);
    if (ingSelect && prefill.ingredient_id) ingSelect.value = String(prefill.ingredient_id);
    if (qtyInput && prefill.quantity) qtyInput.value = String(prefill.quantity);
    if (costInput && prefill.unit_cost) costInput.value = String(prefill.unit_cost);
  }
  openDialog(dlg, openerEl);
}

if (openBtn) {
  openBtn.addEventListener('click', () => openCreatePoDialog(null, openBtn));
}

wireForm(formEl, {
  resource: 'purchaseOrders',
  method: 'POST',
  onSuccess: () => {
    if (createdLinkWrap && latestPoId) {
      clear(createdLinkWrap);
      createdLinkWrap.classList.remove('hidden');
      createdLinkWrap.appendChild(
        el(
          'p',
          { class: 'text-xs text-slate-700' },
          'View sample purchase order: ',
          el(
            'a',
            {
              href: `purchase-order-detail.html?id=${encodeURIComponent(String(latestPoId))}`,
              class: 'font-semibold text-brand underline hover:text-green-800'
            },
            `Open PO-${latestPoId} Detail →`
          )
        )
      );
    }
  }
});

function populateDialogSelects(suppliers, ingredients) {
  let canSubmit = true;

  if (supSelect) {
    clear(supSelect);
    if (suppliers.length === 0) {
      supSelect.disabled = true;
      supSelect.appendChild(el('option', { value: '', text: 'Add a supplier first' }));
      if (supHelp) supHelp.textContent = 'No suppliers available yet. Add a supplier first.';
      canSubmit = false;
    } else {
      supSelect.disabled = false;
      if (supHelp) supHelp.textContent = 'Select the approved supplier for this order.';
      for (const s of suppliers) {
        supSelect.appendChild(el('option', { value: String(s.supplier_id), text: s.name }));
      }
    }
  }

  if (ingSelect) {
    clear(ingSelect);
    if (ingredients.length === 0) {
      ingSelect.disabled = true;
      ingSelect.appendChild(el('option', { value: '', text: 'Add an ingredient first' }));
      if (ingHelp) ingHelp.textContent = 'No ingredients available yet. Add an ingredient first.';
      canSubmit = false;
    } else {
      ingSelect.disabled = false;
      if (ingHelp) ingHelp.textContent = 'Select the ingredient to order.';
      for (const ing of ingredients) {
        ingSelect.appendChild(
          el('option', { value: String(ing.ingredient_id), text: `${ing.name} (${ing.unit})` })
        );
      }
    }
  }

  if (submitBtn) submitBtn.disabled = !canSubmit;
}

await load('#procurement-list-card', async () => {
  const [ingredients, inventory, purchaseOrders, purchaseOrderItems, suppliers, supplierItems] =
    await Promise.all([
      list('ingredients'),
      list('inventory'),
      list('purchaseOrders'),
      list('purchaseOrderItems'),
      list('suppliers'),
      list('supplierItems')
    ]);

  populateDialogSelects(suppliers, ingredients);

  if (purchaseOrders.length > 0) {
    const sorted = [...purchaseOrders].sort((a, b) => b.po_id - a.po_id);
    latestPoId = sorted[0].po_id;
  }

  const supMap = new Map(suppliers.map((s) => [s.supplier_id, s]));
  const lowestQuoteByIng = new Map();
  for (const si of supplierItems) {
    const current = lowestQuoteByIng.get(si.ingredient_id);
    if (!current || Number(si.unit_price) < Number(current.unit_price)) {
      lowestQuoteByIng.set(si.ingredient_id, si);
    }
  }

  const suggested = suggestedPurchaseList(
    ingredients,
    inventory,
    purchaseOrders,
    purchaseOrderItems,
    today
  ).map((row) => {
    const quote = lowestQuoteByIng.get(row.ingredient_id) || null;
    const sup = quote ? supMap.get(quote.supplier_id) : null;
    const unitPrice = quote ? Number(quote.unit_price) : 0;
    return {
      ...row,
      status: statusOf(row, inventory, today),
      supplierId: sup ? sup.supplier_id : null,
      supplierName: sup ? sup.name : '—',
      unitPrice,
      estCost: Math.round(row.suggested_quantity * unitPrice)
    };
  });

  const countEl = document.querySelector('#procurement-result-count');
  if (countEl) {
    countEl.textContent = `Showing ${suggested.length} ${suggested.length === 1 ? 'ingredient' : 'ingredients'} needing replenishment`;
  }

  // Data array feeding table: suggestedPurchaseList(ingredients, inventory, purchaseOrders, purchaseOrderItems)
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
    { class: 'text-slate-700', cell: (r) => formatUnitQty(r.usable_stock, r.unit) },
    { class: 'text-slate-600', cell: (r) => formatUnitQty(r.incoming_stock, r.unit) },
    {
      class: 'text-slate-600',
      cell: (r) => `${formatUnitQty(r.forecast_demand, r.unit)} + ${formatUnitQty(r.safety_stock, r.unit)}`
    },
    {
      class: 'font-bold text-green-800',
      cell: (r) => formatUnitQty(r.suggested_quantity, r.unit)
    },
    {
      cell: (r) =>
        r.supplierId
          ? el(
              'a',
              {
                href: `supplier-detail.html?id=${encodeURIComponent(String(r.supplierId))}`,
                class: 'text-slate-800 hover:text-green-800 hover:underline'
              },
              r.supplierName
            )
          : '—'
    },
    { class: 'font-medium text-slate-900', cell: (r) => formatPeso(r.estCost) },
    { cell: (r) => badge(r.status) },
    {
      cell: (r) => {
        const btn = el(
          'button',
          { type: 'button', class: 'btn-secondary text-xs' },
          icon('plus', 'size-3.5'),
          el('span', { text: 'Order item' })
        );
        btn.addEventListener('click', () =>
          openCreatePoDialog(
            {
              supplier_id: r.supplierId,
              ingredient_id: r.ingredient_id,
              quantity: r.suggested_quantity,
              unit_cost: r.unitPrice
            },
            btn
          )
        );
        return btn;
      }
    }
  ];

  renderRows(
    document.querySelector('#procurement-rows'),
    suggested,
    columns,
    'No suggested purchases right now.'
  );
});
