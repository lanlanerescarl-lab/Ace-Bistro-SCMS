// Page script for purchase-order-detail.html: renders printable PO document, line items, and Print / Record delivery actions.
// Imports: get, list from ./api.js; badge, clear, el, icon from ./dom.js; formatDate, formatPeso, formatUnitQty from ./format.js; poTotal from ./rules.js; load, notFoundPanel, validateIdParam from ./states.js; renderRows from ./table.js.
// Exports: none.

import { get, list } from './api.js';
import { badge, clear, el, icon } from './dom.js';
import { formatDate, formatPeso, formatUnitQty } from './format.js';
import { poTotal } from './rules.js';
import { load, notFoundPanel, validateIdParam } from './states.js';
import { renderRows } from './table.js';

const poId = validateIdParam('id');

const titleEl = document.querySelector('#po-detail-title');
const actionsEl = document.querySelector('#po-detail-actions');
const statusBoxEl = document.querySelector('#po-status-box');
const metaGridEl = document.querySelector('#po-meta-grid');
const itemsTbody = document.querySelector('#po-items-rows');
const grandTotalEl = document.querySelector('#po-grand-total');

await load('#po-detail-card', async (card) => {
  if (!poId) {
    clear(card);
    card.appendChild(
      notFoundPanel('No valid purchase order ID was provided.', {
        label: '← Back to Purchase Orders',
        href: 'purchase-orders.html'
      })
    );
    return;
  }

  let po;
  try {
    po = await get('purchaseOrders', poId);
  } catch (err) {
    if (err && err.status === 404) {
      clear(card);
      card.appendChild(
        notFoundPanel('The requested purchase order could not be found.', {
          label: '← Back to Purchase Orders',
          href: 'purchase-orders.html'
        })
      );
      return;
    }
    throw err;
  }

  const [poItems, suppliers, ingredients, users] = await Promise.all([
    list('purchaseOrderItems'),
    list('suppliers'),
    list('ingredients'),
    list('userAccounts')
  ]);

  const supplier = suppliers.find((s) => s.supplier_id === po.supplier_id) || null;
  const creator = users.find((u) => u.user_id === po.created_by) || null;
  const ingMap = new Map(ingredients.map((i) => [i.ingredient_id, i]));

  const poLabel = `PO-${po.po_id}`;
  if (titleEl) titleEl.textContent = `Purchase Order ${poLabel}`;
  document.title = `${poLabel} · Ace Bistro SCM`;

  if (actionsEl) {
    clear(actionsEl);
    const printBtn = el(
      'button',
      { id: 'po-print-btn', type: 'button', class: 'btn-secondary' },
      icon('printer', 'size-4'),
      el('span', { text: 'Print PO' })
    );
    printBtn.addEventListener('click', () => window.print());

    const receiveLink = el(
      'a',
      {
        href: `receiving.html?id=${encodeURIComponent(String(po.po_id))}`,
        class: 'btn-primary'
      },
      icon('package-check', 'size-4'),
      el('span', { text: 'Record delivery' })
    );
    actionsEl.append(printBtn, receiveLink);
  }

  if (statusBoxEl) {
    clear(statusBoxEl);
    statusBoxEl.append(
      el('p', { class: 'text-sm font-bold text-slate-900', text: poLabel }),
      el('div', { class: 'mt-1' }, badge(po.status))
    );
  }

  if (metaGridEl) {
    clear(metaGridEl);
    metaGridEl.append(
      el(
        'div',
        { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
        el('p', { class: 'text-xs text-slate-600', text: 'Supplier' }),
        supplier
          ? el(
              'a',
              {
                href: `supplier-detail.html?id=${encodeURIComponent(String(supplier.supplier_id))}`,
                class: 'mt-1 block text-sm font-bold text-slate-900 hover:text-green-800 hover:underline'
              },
              supplier.name
            )
          : el('p', { class: 'mt-1 text-sm font-bold text-slate-900', text: 'Unknown supplier' }),
        el('p', { class: 'mt-0.5 text-xs text-slate-600', text: supplier ? supplier.contact : '' })
      ),
      el(
        'div',
        { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
        el('p', { class: 'text-xs text-slate-600', text: 'Order Date' }),
        el('p', { class: 'mt-1 text-sm font-bold text-slate-900', text: formatDate(po.order_date) }),
        el('p', {
          class: 'mt-0.5 text-xs text-slate-600',
          text: `Prepared by ${creator ? creator.name : 'Staff'}`
        })
      ),
      el(
        'div',
        { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
        // EXTRA (not in the proposal ERD): purchase_order.expected_delivery
        el('p', { class: 'text-xs text-slate-600', text: 'Expected Delivery' }),
        el('p', {
          class: 'mt-1 text-sm font-bold text-slate-900',
          text: formatDate(po.expected_delivery)
        }),
        el('p', {
          class: 'mt-0.5 text-xs text-slate-600',
          text: supplier ? `Lead time: ${supplier.lead_time_days} days` : ''
        })
      ),
      el(
        'div',
        { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
        el('p', { class: 'text-xs text-slate-600', text: 'Received Date' }),
        el('p', {
          class: 'mt-1 text-sm font-bold text-slate-900',
          text: po.received_date ? formatDate(po.received_date) : 'Pending delivery'
        })
      )
    );
  }

  const lines = poItems
    .filter((item) => item.po_id === po.po_id)
    .map((item) => {
      const ing = ingMap.get(item.ingredient_id);
      const unit = ing ? ing.unit : '';
      return {
        ...item,
        ingredientName: ing ? ing.name : `Ingredient #${item.ingredient_id}`,
        unit,
        lineTotal: (Number(item.quantity) || 0) * (Number(item.unit_cost) || 0)
      };
    });

  // Data array feeding table: purchaseOrderItems (filtered by po_id)
  renderRows(
    itemsTbody,
    lines,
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
      { class: 'font-medium text-slate-800', cell: (r) => formatUnitQty(r.quantity, r.unit) },
      { class: 'text-slate-600', cell: (r) => formatPeso(r.unit_cost) },
      {
        class: 'text-slate-600',
        // EXTRA (not in the proposal ERD): purchase_order_item.quantity_received
        cell: (r) => formatUnitQty(r.quantity_received || 0, r.unit)
      },
      { class: 'font-semibold text-slate-900', cell: (r) => formatPeso(r.lineTotal) }
    ],
    'No line items on this purchase order.'
  );

  if (grandTotalEl) {
    grandTotalEl.textContent = formatPeso(poTotal(po.po_id, poItems));
  }
});
