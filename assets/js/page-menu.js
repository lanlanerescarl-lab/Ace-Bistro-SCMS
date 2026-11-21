// Page script for menu.html: renders menu items, recipe inspection dialog, and admin-only add/edit dish dialog with picture preview.
// Imports: list from ./api.js; ROLE, getToday from ./config.js; openDialog, wireDialog from ./dialog.js; badge, clear, el, icon from ./dom.js; clearFieldErrors, wireForm from ./form.js; formatPeso, formatUnitQty from ./format.js; statusOf, usableStock from ./rules.js; load, validateEnumParam from ./states.js; renderRows from ./table.js; debounce from ./throttle.js; wireImageUpload from ./upload.js.
// Exports: none.

import { list } from './api.js';
import { ROLE, getToday } from './config.js';
import { openDialog, wireDialog } from './dialog.js';
import { badge, clear, el, icon } from './dom.js';
import { clearFieldErrors, wireForm } from './form.js';
import { formatPeso, formatUnitQty } from './format.js';
import { statusOf, usableStock } from './rules.js';
import { load, validateEnumParam } from './states.js';
import { renderRows } from './table.js';
import { debounce } from './throttle.js';
import { wireImageUpload } from './upload.js';

const today = getToday();
const isAdmin = ROLE === 'admin';
const canLinkInventory = ROLE === 'admin' || ROLE === 'kitchen' || ROLE === 'inventory' || ROLE === 'procurement';

const initialStatus = validateEnumParam('status', ['all', 'available', 'unavailable']) || 'all';
let currentStatusFilter = initialStatus;
let currentSearch = '';

const topActions = document.querySelector('#menu-top-actions');
const recipeDlg = wireDialog('#recipe-dialog');
const recipeTitle = document.querySelector('#recipe-dialog-title');
const recipeSubtitle = document.querySelector('#recipe-dialog-subtitle');
const recipeTbody = document.querySelector('#recipe-dialog-rows');

const dishDlg = wireDialog('#dish-dialog');
const dishDlgTitle = document.querySelector('#dish-dialog-title');
const dishForm = document.querySelector('#dish-form');
const dishIdInput = document.querySelector('#dish-item-id');
const dishNameInput = document.querySelector('#dish-name');
const dishCategorySelect = document.querySelector('#dish-category');
const dishPriceInput = document.querySelector('#dish-price');
const dishAvailSelect = document.querySelector('#dish-availability');
const dishResultBox = dishForm ? dishForm.querySelector('[data-form-result]') : null;

const uploader = wireImageUpload({
  inputEl: document.querySelector('#dish-picture'),
  previewEl: document.querySelector('#dish-picture-preview'),
  errorEl: document.querySelector('#dish-picture-error'),
  statusEl: document.querySelector('#dish-picture-help')
});

if (dishDlg) {
  dishDlg.addEventListener('close', () => {
    uploader.revoke();
  });
}

function openDishDialog(dish = null, openerEl = null) {
  if (!isAdmin || !dishDlg) return;
  clearFieldErrors(dishForm);
  if (dishResultBox) dishResultBox.classList.add('hidden');
  uploader.reset();

  if (dish) {
    if (dishDlgTitle) dishDlgTitle.textContent = `Edit Dish · ${dish.name}`;
    if (dishIdInput) dishIdInput.value = String(dish.item_id);
    if (dishNameInput) dishNameInput.value = dish.name || '';
    if (dishCategorySelect) dishCategorySelect.value = dish.category || 'Main Dish';
    if (dishPriceInput) dishPriceInput.value = String(dish.price ?? '');
    if (dishAvailSelect) dishAvailSelect.value = dish.availability || 'Available';
  } else {
    if (dishDlgTitle) dishDlgTitle.textContent = 'Add Dish';
    if (dishIdInput) dishIdInput.value = '';
    if (dishNameInput) dishNameInput.value = '';
    if (dishCategorySelect) dishCategorySelect.value = 'Main Dish';
    if (dishPriceInput) dishPriceInput.value = '';
    if (dishAvailSelect) dishAvailSelect.value = 'Available';
  }
  openDialog(dishDlg, openerEl);
}

if (topActions) {
  clear(topActions);
  if (isAdmin) {
    const addBtn = el(
      'button',
      { id: 'open-add-dish-btn', type: 'button', class: 'btn-primary' },
      icon('plus', 'size-4'),
      el('span', { text: 'Add dish' })
    );
    addBtn.addEventListener('click', () => openDishDialog(null, addBtn));
    topActions.appendChild(addBtn);
  }
}

wireForm(dishForm, {
  resource: 'menuItems',
  method: 'POST'
});

function openRecipeDialog(dish, dishRecipes, ingMap, inventory, openerEl) {
  if (recipeTitle) recipeTitle.textContent = `${dish.name} · Recipe`;
  if (recipeSubtitle) {
    recipeSubtitle.textContent = `${dish.category} • ${formatPeso(dish.price)} • ${dish.availability}`;
  }

  // Data array feeding table: recipes (filtered for selected menu_item)
  const rows = dishRecipes.map((r) => {
    const ing = ingMap.get(r.ingredient_id);
    const usable = ing ? usableStock(ing.ingredient_id, inventory, today) : 0;
    const status = ing ? statusOf(ing, inventory, today) : 'Out of Stock';
    return {
      ...r,
      ingredientName: ing ? ing.name : 'Unknown ingredient',
      usable,
      ingUnit: ing ? ing.unit : r.unit,
      status
    };
  });

  renderRows(
    recipeTbody,
    rows,
    [
      {
        cell: (r) =>
          canLinkInventory
            ? el(
                'a',
                {
                  href: `inventory-item.html?id=${encodeURIComponent(String(r.ingredient_id))}`,
                  class: 'font-semibold text-slate-900 hover:text-green-800 hover:underline'
                },
                r.ingredientName
              )
            : el('span', { class: 'font-semibold text-slate-900', text: r.ingredientName })
      },
      { class: 'font-medium text-slate-800', cell: (r) => formatUnitQty(r.quantity_used, r.unit) },
      { class: 'text-slate-600', cell: (r) => formatUnitQty(r.usable, r.ingUnit) },
      { cell: (r) => badge(r.status) }
    ],
    'No recipe ingredients recorded for this dish.'
  );

  openDialog(recipeDlg, openerEl);
}

await load('#menu-list-card', async () => {
  const [menuItems, recipes, ingredients, inventory] = await Promise.all([
    list('menuItems'),
    list('recipes'),
    list('ingredients'),
    list('inventory')
  ]);

  const searchInput = document.querySelector('#menu-search');
  const statusSelect = document.querySelector('#menu-status-filter');
  const countEl = document.querySelector('#menu-result-count');
  const tbody = document.querySelector('#menu-rows');

  if (statusSelect) statusSelect.value = currentStatusFilter;
  if (searchInput) searchInput.value = currentSearch;

  const ingMap = new Map(ingredients.map((i) => [i.ingredient_id, i]));
  const recipesByDish = new Map();
  for (const rec of recipes) {
    if (!recipesByDish.has(rec.item_id)) recipesByDish.set(rec.item_id, []);
    recipesByDish.get(rec.item_id).push(rec);
  }

  const availableTotal = menuItems.filter((m) => m.availability === 'Available').length;

  // Data array feeding table: menuItems (joined with recipes count)
  const columns = [
    {
      cell: (dish) =>
        el(
          'div',
          { class: 'flex items-center gap-3' },
          el(
            'div',
            {
              class: 'flex size-9 shrink-0 items-center justify-center rounded-lg border border-green-100 bg-green-50 text-green-700',
              'aria-hidden': 'true'
            },
            icon('utensils', 'size-4')
          ),
          el('span', { class: 'font-semibold text-slate-900', text: dish.name })
        )
    },
    { class: 'text-slate-600', cell: (dish) => dish.category },
    { class: 'font-semibold text-slate-900', cell: (dish) => formatPeso(dish.price) },
    {
      class: 'text-slate-600',
      cell: (dish) => {
        const listForDish = recipesByDish.get(dish.item_id) || [];
        return `${listForDish.length} ${listForDish.length === 1 ? 'ingredient' : 'ingredients'}`;
      }
    },
    { cell: (dish) => badge(dish.availability) },
    {
      cell: (dish) => {
        const listForDish = recipesByDish.get(dish.item_id) || [];
        const recipeBtn = el(
          'button',
          {
            type: 'button',
            class: 'btn-secondary text-xs',
            dataset: { viewRecipeId: dish.item_id }
          },
          icon('book-open', 'size-3.5'),
          el('span', { text: 'Recipe' })
        );
        recipeBtn.addEventListener('click', () =>
          openRecipeDialog(dish, listForDish, ingMap, inventory, recipeBtn)
        );

        const actionsWrap = el('div', { class: 'flex flex-wrap items-center gap-2' }, recipeBtn);
        if (isAdmin) {
          const editBtn = el(
            'button',
            {
              type: 'button',
              class: 'btn-secondary text-xs',
              dataset: { editDishId: dish.item_id }
            },
            icon('edit', 'size-3.5'),
            el('span', { text: 'Edit' })
          );
          editBtn.addEventListener('click', () => openDishDialog(dish, editBtn));
          actionsWrap.appendChild(editBtn);
        }
        return actionsWrap;
      }
    }
  ];

  function applyFilters() {
    const q = currentSearch.trim().toLowerCase();
    const filtered = menuItems.filter((dish) => {
      if (currentStatusFilter === 'available' && dish.availability !== 'Available') return false;
      if (currentStatusFilter === 'unavailable' && dish.availability !== 'Unavailable') return false;
      if (!q) return true;
      return (
        dish.name.toLowerCase().includes(q) ||
        dish.category.toLowerCase().includes(q)
      );
    });

    if (countEl) {
      countEl.textContent = `Showing ${filtered.length} of ${menuItems.length} dishes • ${availableTotal} available`;
    }

    const emptyMsg = menuItems.length === 0
      ? 'No menu dishes yet.'
      : 'No dishes match the current filter.';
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

  applyFilters();
});
