// Page script for inventory-item.html: displays one ingredient's stock, batches, suppliers, and movements.
// Imports: get, list from ./api.js; ROLE, getToday from ./config.js; openDialog, wireDialog from ./dialog.js; badge, bar, clear, el, icon from ./dom.js; wireForm from ./form.js; formatDate, formatPeso, formatUnitQty from ./format.js; earliestExpiry, incomingStock, isBatchExpired, isBatchNearExpiry, isLowStock, isWellStocked, statusOf, stockBarPercent, usableStock from ./rules.js; load, notFoundPanel, validateIdParam from ./states.js; renderRows from ./table.js.
// Exports: none.

import { get, list } from './api.js';
import { ROLE, getToday } from './config.js';
import { openDialog, wireDialog } from './dialog.js';
import { badge, bar, clear, el, icon } from './dom.js';
import { wireForm } from './form.js';
import { formatDate, formatPeso, formatUnitQty } from './format.js';
import {
  earliestExpiry,
  incomingStock,
  isBatchExpired,
  isBatchNearExpiry,
  isLowStock,
  isWellStocked,
  statusOf,
  stockBarPercent,
  usableStock
} from './rules.js';
import { load, notFoundPanel, validateIdParam } from './states.js';
import { renderRows } from './table.js';

const today = getToday();
const ingredientId = validateIdParam('id');
const canEdit = ROLE === 'admin' || ROLE === 'inventory';
const canRecordMovement = ROLE === 'admin' || ROLE === 'inventory' || ROLE === 'kitchen';
const isKitchenOnlyWastage = ROLE === 'kitchen';

const titleEl = document.querySelector('#item-title');
const actionsEl = document.querySelector('#item-actions');
const subPanelsEl = document.querySelector('#item-sub-panels');
const movementsCardEl = document.querySelector('#item-movements-card');

const dlg = wireDialog('#item-movement-dialog');
const moveForm = document.querySelector('#item-movement-form');
const moveIngHidden = document.querySelector('#item-move-ingredient-id');
const moveTypeSelect = document.querySelector('#item-move-type');
const moveReasonGroup = document.querySelector('#item-move-reason-group');
const moveDateInput = document.querySelector('#item-move-date');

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
  const syncReason = () => {
    if (!moveReasonGroup) return;
    if (moveTypeSelect.value === 'Wastage') moveReasonGroup.classList.remove('hidden');
    else moveReasonGroup.classList.add('hidden');
  };
  moveTypeSelect.addEventListener('change', syncReason);
  syncReason();
}
setupMovementTypes();
wireForm(moveForm, { resource: 'inventoryTransactions', method: 'POST' });

await load('#item-detail-card', async (card) => {
  if (!ingredientId) {
    if (subPanelsEl) subPanelsEl.classList.add('hidden');
    if (movementsCardEl) movementsCardEl.classList.add('hidden');
    clear(card);
    card.appendChild(
      notFoundPanel('No valid ingredient ID was provided.', {
        label: '← Back to Inventory',
        href: 'inventory.html'
      })
    );
    return;
  }

  let ingredient;
  try {
    ingredient = await get('ingredients', ingredientId);
  } catch (err) {
    if (err && err.status === 404) {
      if (subPanelsEl) subPanelsEl.classList.add('hidden');
      if (movementsCardEl) movementsCardEl.classList.add('hidden');
      clear(card);
      card.appendChild(
        notFoundPanel('The requested ingredient could not be found.', {
          label: '← Back to Inventory',
          href: 'inventory.html'
        })
      );
      return;
    }
    throw err;
  }

  const [inventory, purchaseOrders, purchaseOrderItems, suppliers, supplierItems, moves, users] =
    await Promise.all([
      list('inventory'),
      list('purchaseOrders'),
      list('purchaseOrderItems'),
      list('suppliers'),
      list('supplierItems'),
      list('inventoryTransactions'),
      list('userAccounts')
    ]);

  if (titleEl) titleEl.textContent = ingredient.name;
  if (moveIngHidden) moveIngHidden.value = String(ingredient.ingredient_id);

  if (actionsEl) {
    clear(actionsEl);
    if (canEdit) {
      actionsEl.appendChild(
        el(
          'a',
          {
            href: `ingredient-form.html?id=${encodeURIComponent(String(ingredient.ingredient_id))}`,
            class: 'btn-secondary'
          },
          icon('edit', 'size-4'),
          el('span', { text: 'Edit' })
        )
      );
    }
    if (canRecordMovement) {
      const recordBtn = el(
        'button',
        { type: 'button', class: 'btn-primary' },
        icon('plus', 'size-4'),
        el('span', { text: isKitchenOnlyWastage ? 'Record wastage' : 'Record movement' })
      );
      recordBtn.addEventListener('click', () => openDialog(dlg, recordBtn));
      actionsEl.appendChild(recordBtn);
    }
  }

  const usable = usableStock(ingredient.ingredient_id, inventory, today);
  const incoming = incomingStock(ingredient.ingredient_id, purchaseOrders, purchaseOrderItems);
  const expiry = earliestExpiry(ingredient.ingredient_id, inventory, today);
  const st = statusOf(ingredient, inventory, today);
  const wellStocked = isWellStocked(ingredient, inventory, today);
  const low = isLowStock(ingredient, inventory, today);
  const pct = stockBarPercent(ingredient, inventory, today);

  const overviewBody = document.querySelector('#item-overview-body');
  if (overviewBody) {
    clear(overviewBody);
    const fill = low ? 'fill-amber-700' : 'fill-brand'; // both >= 3:1 on the track; the text beside the bar states the level
    overviewBody.append(
      el(
        'div',
        { class: 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5' },
        el(
          'div',
          { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
          el('p', { class: 'text-xs text-slate-600', text: 'Usable Stock' }),
          el('p', { class: 'mt-1 text-xl font-bold text-slate-900', text: formatUnitQty(usable, ingredient.unit) })
        ),
        el(
          'div',
          { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
          el('p', { class: 'text-xs text-slate-600', text: 'Reorder Level' }),
          el('p', { class: 'mt-1 text-xl font-bold text-slate-900', text: formatUnitQty(ingredient.reorder_level, ingredient.unit) })
        ),
        el(
          'div',
          { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
          el('p', { class: 'text-xs text-slate-600', text: 'Incoming on Open POs' }),
          el('p', { class: 'mt-1 text-xl font-bold text-slate-900', text: formatUnitQty(incoming, ingredient.unit) })
        ),
        el(
          'div',
          { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
          // EXTRA (not in the proposal ERD): ingredient.daily_use
          el('p', { class: 'text-xs text-slate-600', text: 'Avg. Daily Use' }),
          el('p', { class: 'mt-1 text-xl font-bold text-slate-900', text: `${formatUnitQty(ingredient.daily_use || 0, ingredient.unit)}/day` })
        ),
        el(
          'div',
          { class: 'rounded-lg border border-slate-100 bg-slate-50 p-3.5' },
          el('p', { class: 'text-xs text-slate-600', text: 'Status & Earliest Expiry' }),
          el('div', { class: 'mt-1.5 flex items-center gap-2' }, badge(st), el('span', { class: 'text-xs text-slate-600', text: expiry ? formatDate(expiry) : '—' }))
        )
      ),
      el(
        'div',
        { class: 'mt-4 space-y-1.5' },
        el(
          'div',
          { class: 'flex items-center justify-between text-xs' },
          el('span', { class: 'font-medium text-slate-700', text: 'Stock level against 2× well-stocked target' }),
          el('span', { class: 'font-semibold text-slate-800', text: wellStocked ? 'Well stocked (≥2× reorder level)' : `${pct}%` })
        ),
        bar(pct, fill, 'h-2')
      )
    );
  }

  // Data array feeding table: inventory (filtered by ingredient_id)
  const itemBatches = inventory.filter((b) => b.ingredient_id === ingredient.ingredient_id);
  renderRows(
    document.querySelector('#item-batches-rows'),
    itemBatches,
    [
      { class: 'font-medium text-slate-800', cell: (b) => `#${b.inventory_id}` },
      { cell: (b) => formatUnitQty(b.current_quantity, ingredient.unit) },
      { class: 'text-slate-600', cell: (b) => (b.expiry_date ? formatDate(b.expiry_date) : '—') },
      {
        cell: (b) => {
          if (isBatchExpired(b, today)) return badge('Out of Stock', 'Expired');
          if (isBatchNearExpiry(b, today)) return badge('Near-Expiry');
          return badge('In Stock');
        }
      }
    ],
    'No active batches for this ingredient.'
  );

  // Data array feeding table: supplierItems (filtered by ingredient_id and joined with suppliers)
  const supMap = new Map(suppliers.map((s) => [s.supplier_id, s]));
  const itemSuppliers = supplierItems
    .filter((si) => si.ingredient_id === ingredient.ingredient_id && supMap.has(si.supplier_id))
    .map((si) => ({ ...si, supplier: supMap.get(si.supplier_id) }));

  renderRows(
    document.querySelector('#item-suppliers-rows'),
    itemSuppliers,
    [
      {
        cell: (r) =>
          el(
            'a',
            {
              href: `supplier-detail.html?id=${encodeURIComponent(String(r.supplier_id))}`,
              class: 'font-semibold text-slate-900 hover:text-green-800 hover:underline'
            },
            r.supplier.name
          )
      },
      { class: 'font-medium text-slate-800', cell: (r) => `${formatPeso(r.unit_price)} / ${ingredient.unit}` },
      { class: 'text-slate-600', cell: (r) => `${r.supplier.lead_time_days} days` },
      { class: 'text-slate-600', cell: (r) => formatDate(r.price_recorded_at) }
    ],
    'No supplier price records for this ingredient.'
  );

  // Data array feeding table: inventoryTransactions (filtered by ingredient_id)
  const userMap = new Map(users.map((u) => [u.user_id, u.name]));
  const itemMoves = moves
    .filter((m) => m.ingredient_id === ingredient.ingredient_id)
    .sort((a, b) => String(b.transaction_date).localeCompare(String(a.transaction_date)) || b.transaction_id - a.transaction_id);

  renderRows(
    document.querySelector('#item-movements-rows'),
    itemMoves,
    [
      { class: 'text-slate-600', cell: (m) => formatDate(m.transaction_date) },
      {
        cell: (m) => {
          const map = {
            'Stock In': 'In Stock',
            'Stock Out': 'Low Stock',
            'Wastage': 'Critical',
            'Adjustment': 'Draft'
          };
          return badge(map[m.transaction_type] || 'Draft', m.transaction_type);
        }
      },
      { class: 'font-medium text-slate-900', cell: (m) => formatUnitQty(m.quantity, ingredient.unit) },
      { class: 'text-slate-600', cell: (m) => m.reason || '—' },
      { class: 'text-slate-600', cell: (m) => userMap.get(m.user_id) || 'Staff' }
    ],
    'No stock movements recorded for this ingredient.'
  );
});
