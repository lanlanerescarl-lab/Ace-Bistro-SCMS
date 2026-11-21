// Page script for supplier-detail.html: renders vendor profile, supplied ingredients catalogue, and PO history.
// Imports: get, list from ./api.js; openDialog, wireDialog from ./dialog.js; badge, clear, el, icon from ./dom.js; wireForm from ./form.js; formatDate, formatPeso from ./format.js; isOpenPo, poTotal from ./rules.js; load, notFoundPanel, validateIdParam from ./states.js; renderRows from ./table.js.
// Exports: none.

import { get, list } from './api.js';
import { openDialog, wireDialog } from './dialog.js';
import { badge, clear, el, icon } from './dom.js';
import { wireForm } from './form.js';
import { formatDate, formatPeso } from './format.js';
import { isOpenPo, poTotal } from './rules.js';
import { load, notFoundPanel, validateIdParam } from './states.js';
import { renderRows } from './table.js';

const supplierId = validateIdParam('id');

const titleEl = document.querySelector('#supplier-title');
const actionsEl = document.querySelector('#supplier-actions');
const subPanelsEl = document.querySelector('#supplier-sub-panels');

const editDlg = wireDialog('#edit-supplier-dialog');
const editForm = document.querySelector('#edit-supplier-form');
const editIdInput = document.querySelector('#edit-sup-id');
const editNameInput = document.querySelector('#edit-sup-name');
const editContactInput = document.querySelector('#edit-sup-contact');
const editLeadInput = document.querySelector('#edit-sup-lead');

wireForm(editForm, { resource: 'suppliers', method: 'PUT' });

await load('#supplier-overview-card', async (card) => {
  if (!supplierId) {
    if (subPanelsEl) subPanelsEl.classList.add('hidden');
    clear(card);
    card.appendChild(
      notFoundPanel('No valid supplier ID was provided.', {
        label: '← Back to Suppliers',
        href: 'suppliers.html'
      })
    );
    return;
  }

  let supplier;
  try {
    supplier = await get('suppliers', supplierId);
  } catch (err) {
    if (err && err.status === 404) {
      if (subPanelsEl) subPanelsEl.classList.add('hidden');
      clear(card);
      card.appendChild(
        notFoundPanel('The requested supplier could not be found.', {
          label: '← Back to Suppliers',
          href: 'suppliers.html'
        })
      );
      return;
    }
    throw err;
  }

  const [supplierItems, ingredients, purchaseOrders, purchaseOrderItems] = await Promise.all([
    list('supplierItems'),
    list('ingredients'),
    list('purchaseOrders'),
    list('purchaseOrderItems')
  ]);

  if (titleEl) titleEl.textContent = supplier.name;
  document.title = `${supplier.name} · Ace Bistro SCM`;

  if (editIdInput) editIdInput.value = String(supplier.supplier_id);
  if (editNameInput) editNameInput.value = supplier.name || '';
  if (editContactInput) editContactInput.value = supplier.contact || '';
  if (editLeadInput) editLeadInput.value = String(supplier.lead_time_days ?? 1);

  if (actionsEl) {
    clear(actionsEl);
    const compareLink = el(
      'a',
      { href: 'reports.html?r=supplier-prices', class: 'btn-secondary' },
      icon('bar-chart', 'size-4'),
      el('span', { text: 'Compare prices' })
    );
    const editBtn = el(
      'button',
      { type: 'button', class: 'btn-primary' },
      icon('edit', 'size-4'),
      el('span', { text: 'Edit supplier' })
    );
    editBtn.addEventListener('click', () => openDialog(editDlg, editBtn));
    actionsEl.append(compareLink, editBtn);
  }

  const ingMap = new Map(ingredients.map((i) => [i.ingredient_id, i]));
  const itemsForSup = supplierItems
    .filter((si) => si.supplier_id === supplier.supplier_id)
    .map((si) => {
      const ing = ingMap.get(si.ingredient_id);
      return {
        ...si,
        ingredientName: ing ? ing.name : `Ingredient #${si.ingredient_id}`,
        unit: ing ? ing.unit : ''
      };
    });

  const posForSup = purchaseOrders
    .filter((po) => po.supplier_id === supplier.supplier_id)
    .map((po) => ({
      ...po,
      total: poTotal(po.po_id, purchaseOrderItems)
    }))
    .sort((a, b) => b.po_id - a.po_id);

  const openCount = posForSup.filter(isOpenPo).length;

  const overviewBody = document.querySelector('#supplier-overview-body');
  if (overviewBody) {
    clear(overviewBody);
    overviewBody.appendChild(
      el(
        'div',
        { class: 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4' },
        el(
          'div',
          { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
          el('p', { class: 'text-xs text-slate-600', text: 'Contact Information' }),
          el('p', { class: 'mt-1 text-sm font-bold text-slate-900', text: supplier.contact })
        ),
        el(
          'div',
          { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
          el('p', { class: 'text-xs text-slate-600', text: 'Delivery Lead Time' }),
          el('p', {
            class: 'mt-1 text-xl font-bold text-slate-900',
            text: `${supplier.lead_time_days} ${Number(supplier.lead_time_days) === 1 ? 'day' : 'days'}`
          })
        ),
        el(
          'div',
          { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
          el('p', { class: 'text-xs text-slate-600', text: 'Supplied Ingredients' }),
          el('p', { class: 'mt-1 text-xl font-bold text-slate-900', text: String(itemsForSup.length) })
        ),
        el(
          'div',
          { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
          el('p', { class: 'text-xs text-slate-600', text: 'Purchase Orders' }),
          el('p', {
            class: 'mt-1 text-xl font-bold text-slate-900',
            text: `${posForSup.length} (${openCount} open)`
          })
        )
      )
    );
  }

  // Data array feeding table: supplierItems (filtered by supplier_id)
  renderRows(
    document.querySelector('#supplier-items-rows'),
    itemsForSup,
    [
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
      { class: 'text-slate-600', cell: (r) => r.unit },
      { class: 'font-semibold text-slate-900', cell: (r) => formatPeso(r.unit_price) },
      { class: 'text-slate-600', cell: (r) => formatDate(r.price_recorded_at) }
    ],
    'No supplied items recorded for this vendor.'
  );

  // Data array feeding table: purchaseOrders (filtered by supplier_id)
  renderRows(
    document.querySelector('#supplier-pos-rows'),
    posForSup,
    [
      {
        cell: (r) =>
          el(
            'a',
            {
              href: `purchase-order-detail.html?id=${encodeURIComponent(String(r.po_id))}`,
              class: 'font-bold text-slate-900 hover:text-green-800 hover:underline'
            },
            `PO-${r.po_id}`
          )
      },
      { class: 'text-slate-600', cell: (r) => formatDate(r.order_date) },
      {
        class: 'text-slate-600',
        cell: (r) => formatDate(r.received_date || r.expected_delivery)
      },
      { class: 'font-semibold text-slate-900', cell: (r) => formatPeso(r.total) },
      { cell: (r) => badge(r.status) }
    ],
    'No purchase orders placed with this supplier yet.'
  );
});
