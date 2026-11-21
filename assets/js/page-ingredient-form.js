// Page script for ingredient-form.html: loads existing ingredient when ?id= is present and wires form submission.
// Imports: get from ./api.js; clear, el from ./dom.js; wireForm from ./form.js; getSearchParams, load, notFoundPanel, validateIdParam from ./states.js.
// Exports: none.

import { get } from './api.js';
import { clear } from './dom.js';
import { wireForm } from './form.js';
import { getSearchParams, load, notFoundPanel, validateIdParam } from './states.js';

const hasIdQuery = getSearchParams().has('id');
const ingredientId = validateIdParam('id');

const titleEl = document.querySelector('#form-page-title');
const formEl = document.querySelector('#ingredient-form');
const nameInput = document.querySelector('#ing-name');
const unitSelect = document.querySelector('#ing-unit');
const reorderInput = document.querySelector('#ing-reorder');
const dailyUseInput = document.querySelector('#ing-daily-use');
const cancelLink = document.querySelector('#ing-cancel-link');

await load('#ingredient-form-card', async (card) => {
  if (hasIdQuery && !ingredientId) {
    clear(card);
    card.appendChild(
      notFoundPanel('Invalid ingredient ID.', {
        label: '← Back to Inventory',
        href: 'inventory.html'
      })
    );
    return;
  }

  if (ingredientId) {
    let ingredient;
    try {
      ingredient = await get('ingredients', ingredientId);
    } catch (err) {
      if (err && err.status === 404) {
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

    if (titleEl) titleEl.textContent = `Edit Ingredient · ${ingredient.name}`;
    document.title = `Edit ${ingredient.name} · Ace Bistro SCM`;
    if (nameInput) nameInput.value = ingredient.name || '';
    if (unitSelect) unitSelect.value = ingredient.unit || 'kg';
    if (reorderInput) reorderInput.value = String(ingredient.reorder_level ?? '');
    if (dailyUseInput) dailyUseInput.value = String(ingredient.daily_use ?? 0);
    if (cancelLink) {
      cancelLink.setAttribute(
        'href',
        `inventory-item.html?id=${encodeURIComponent(String(ingredient.ingredient_id))}`
      );
    }
  }

  wireForm(formEl, {
    resource: 'ingredients',
    method: ingredientId ? 'PUT' : 'POST'
  });
});
