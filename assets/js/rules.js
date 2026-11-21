// Reference business rules: usable stock, stock status ladder, suggested purchase quantities, and alert counts.
// Imports: rule constants, ROLES, and getToday from ./config.js; diffDays from ./format.js.
// Exports: isBatchExpired, isBatchNearExpiry, usableStock, earliestExpiry, hasNearExpiryBatch, statusOf, isLowStock, isWellStocked, stockBarPercent, isOpenPo, incomingStock, forecastDemand, safetyStock, suggestedQuantity, suggestedPurchaseList, nearExpiryList, alertCounts, poTotal, monthPurchasesTotal.

import {
  CRITICAL_RATIO,
  FORECAST_DAYS,
  NEAR_EXPIRY_DAYS,
  ROLES,
  SAFETY_STOCK_DAYS,
  WELL_STOCKED_MULTIPLIER,
  getToday
} from './config.js';
import { diffDays } from './format.js';

export function isBatchExpired(batch, today = getToday()) {
  if (!batch || !batch.expiry_date) return false;
  return String(batch.expiry_date) < String(today);
}

export function isBatchNearExpiry(batch, today = getToday()) {
  if (!batch || !batch.expiry_date) return false;
  if (Number(batch.current_quantity) <= 0) return false;
  if (isBatchExpired(batch, today)) return false;
  const days = diffDays(today, batch.expiry_date);
  return Number.isFinite(days) && days >= 0 && days <= NEAR_EXPIRY_DAYS;
}

export function usableStock(ingredientId, inventory = [], today = getToday()) {
  let sum = 0;
  for (const batch of inventory) {
    if (batch.ingredient_id !== ingredientId) continue;
    if (isBatchExpired(batch, today)) continue;
    const qty = Number(batch.current_quantity);
    if (Number.isFinite(qty) && qty > 0) sum += qty;
  }
  return Math.round(sum * 1000) / 1000;
}

export function earliestExpiry(ingredientId, inventory = [], today = getToday()) {
  let earliest = null;
  for (const batch of inventory) {
    if (batch.ingredient_id !== ingredientId) continue;
    if (Number(batch.current_quantity) <= 0 || isBatchExpired(batch, today)) continue;
    if (batch.expiry_date && (!earliest || batch.expiry_date < earliest)) {
      earliest = batch.expiry_date;
    }
  }
  return earliest;
}

export function hasNearExpiryBatch(ingredientId, inventory = [], today = getToday()) {
  return inventory.some(
    (b) => b.ingredient_id === ingredientId && isBatchNearExpiry(b, today)
  );
}

// Status ladder (first match wins): Out of Stock -> Critical -> Low Stock -> Near-Expiry -> In Stock
export function statusOf(ingredient, inventory = [], today = getToday()) {
  if (!ingredient) return 'Out of Stock';
  const usable = usableStock(ingredient.ingredient_id, inventory, today);
  const reorder = Number(ingredient.reorder_level) || 0;
  if (usable <= 0) return 'Out of Stock';
  if (usable < reorder * CRITICAL_RATIO) return 'Critical';
  if (usable <= reorder) return 'Low Stock';
  if (hasNearExpiryBatch(ingredient.ingredient_id, inventory, today)) return 'Near-Expiry';
  return 'In Stock';
}

export function isLowStock(ingredient, inventory = [], today = getToday()) {
  if (!ingredient) return false;
  const usable = usableStock(ingredient.ingredient_id, inventory, today);
  return usable <= (Number(ingredient.reorder_level) || 0);
}

export function isWellStocked(ingredient, inventory = [], today = getToday()) {
  if (!ingredient) return false;
  const usable = usableStock(ingredient.ingredient_id, inventory, today);
  const threshold = (Number(ingredient.reorder_level) || 0) * WELL_STOCKED_MULTIPLIER;
  return threshold > 0 && usable >= threshold;
}

export function stockBarPercent(ingredient, inventory = [], today = getToday()) {
  if (!ingredient) return 0;
  const usable = usableStock(ingredient.ingredient_id, inventory, today);
  const full = (Number(ingredient.reorder_level) || 0) * WELL_STOCKED_MULTIPLIER;
  if (full <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((usable / full) * 100)));
}

export function isOpenPo(po) {
  return Boolean(po && (po.status === 'Ordered' || po.status === 'Awaiting Delivery'));
}

export function incomingStock(ingredientId, purchaseOrders = [], purchaseOrderItems = []) {
  const openIds = new Set(purchaseOrders.filter(isOpenPo).map((po) => po.po_id));
  let sum = 0;
  for (const item of purchaseOrderItems) {
    if (item.ingredient_id !== ingredientId || !openIds.has(item.po_id)) continue;
    const ordered = Number(item.quantity) || 0;
    const received = Number(item.quantity_received) || 0;
    const pending = Math.max(0, ordered - received);
    sum += pending;
  }
  return Math.round(sum * 1000) / 1000;
}

export function forecastDemand(ingredient) {
  const dailyUse = Number(ingredient?.daily_use) || 0;
  return Math.round(dailyUse * FORECAST_DAYS * 1000) / 1000;
}

export function safetyStock(ingredient) {
  const dailyUse = Number(ingredient?.daily_use) || 0;
  return Math.round(dailyUse * SAFETY_STOCK_DAYS * 1000) / 1000;
}

export function suggestedQuantity(
  ingredient,
  inventory = [],
  purchaseOrders = [],
  purchaseOrderItems = [],
  today = getToday()
) {
  if (!ingredient) return 0;
  const demand = forecastDemand(ingredient);
  const safety = safetyStock(ingredient);
  const usable = usableStock(ingredient.ingredient_id, inventory, today);
  const incoming = incomingStock(ingredient.ingredient_id, purchaseOrders, purchaseOrderItems);
  const raw = Math.max(0, demand + safety - usable - incoming);
  return Math.round(raw * 1000) / 1000;
}

export function suggestedPurchaseList(
  ingredients = [],
  inventory = [],
  purchaseOrders = [],
  purchaseOrderItems = [],
  today = getToday()
) {
  return ingredients
    .map((ing) => ({
      ...ing,
      usable_stock: usableStock(ing.ingredient_id, inventory, today),
      incoming_stock: incomingStock(ing.ingredient_id, purchaseOrders, purchaseOrderItems),
      forecast_demand: forecastDemand(ing),
      safety_stock: safetyStock(ing),
      suggested_quantity: suggestedQuantity(ing, inventory, purchaseOrders, purchaseOrderItems, today)
    }))
    .filter((row) => row.suggested_quantity > 0);
}

export function nearExpiryList(ingredients = [], inventory = [], today = getToday()) {
  const byId = new Map(ingredients.map((i) => [i.ingredient_id, i]));
  return inventory
    .filter((b) => isBatchNearExpiry(b, today))
    .map((b) => {
      const ing = byId.get(b.ingredient_id);
      return {
        ...b,
        name: ing ? ing.name : '',
        unit: ing ? ing.unit : '',
        days_left: diffDays(today, b.expiry_date)
      };
    })
    .sort((a, b) => String(a.expiry_date).localeCompare(String(b.expiry_date)));
}

export function alertCounts(ingredients = [], inventory = [], role = 'admin', today = getToday()) {
  const lowStockCount = ingredients.filter((i) => isLowStock(i, inventory, today)).length;
  const nearExpiryCount = ingredients.filter((i) => hasNearExpiryBatch(i.ingredient_id, inventory, today)).length;
  const allowed = ROLES[role]?.alerts || [];
  let total = 0;
  if (allowed.includes('low')) total += lowStockCount;
  if (allowed.includes('near')) total += nearExpiryCount;
  return { lowStockCount, nearExpiryCount, total };
}

export function poTotal(poId, purchaseOrderItems = []) {
  let sum = 0;
  for (const item of purchaseOrderItems) {
    if (item.po_id !== poId) continue;
    sum += (Number(item.quantity) || 0) * (Number(item.unit_cost) || 0);
  }
  return Math.round(sum * 100) / 100;
}

export function monthPurchasesTotal(purchaseOrders = [], purchaseOrderItems = [], yearMonth = '') {
  const prefix = yearMonth || getToday().slice(0, 7);
  let sum = 0;
  for (const po of purchaseOrders) {
    if (po.status === 'Draft' || po.status === 'Cancelled') continue;
    if (!String(po.order_date || '').startsWith(prefix)) continue;
    sum += poTotal(po.po_id, purchaseOrderItems);
  }
  return Math.round(sum * 100) / 100;
}
