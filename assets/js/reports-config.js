// Definitions of the ten §13 reports: role access list, kind (flow vs snapshot), chart builder, and table columns.
// Imports: getToday from ./config.js; badge, el from ./dom.js; formatDate, formatDayAria, formatPeso, formatShortDate, formatUnitQty from ./format.js; earliestExpiry, forecastDemand, incomingStock, isLowStock, isOpenPo, nearExpiryList, poTotal, safetyStock, statusOf, suggestedPurchaseList, usableStock from ./rules.js.
// Exports: REPORTS, REPORT_IDS, getReportsForRole.

import { getToday } from './config.js';
import { badge, el } from './dom.js';
import {
  formatDate,
  formatDayAria,
  formatPeso,
  formatShortDate,
  formatUnitQty
} from './format.js';
import {
  earliestExpiry,
  forecastDemand,
  incomingStock,
  isLowStock,
  isOpenPo,
  nearExpiryList,
  poTotal,
  safetyStock,
  statusOf,
  suggestedPurchaseList,
  usableStock
} from './rules.js';

function ingredientLink(id, name) {
  return el(
    'a',
    {
      href: `inventory-item.html?id=${encodeURIComponent(String(id))}`,
      class: 'font-semibold text-slate-900 hover:text-green-800 hover:underline'
    },
    name
  );
}

function poLink(id) {
  return el(
    'a',
    {
      href: `purchase-order-detail.html?id=${encodeURIComponent(String(id))}`,
      class: 'font-bold text-slate-900 hover:text-green-800 hover:underline'
    },
    `PO-${id}`
  );
}

function supplierLink(id, name) {
  return el(
    'a',
    {
      href: `supplier-detail.html?id=${encodeURIComponent(String(id))}`,
      class: 'font-medium text-slate-800 hover:text-green-800 hover:underline'
    },
    name
  );
}

export const REPORTS = [
  {
    id: 'inventory-status',
    title: 'Inventory Status Report',
    subtitle: 'Complete snapshot of usable stock, reorder levels, earliest expiry dates, and stock status.',
    roles: ['admin', 'inventory'],
    kind: 'snapshot',
    emptyMessage: 'No ingredients recorded yet.',
    buildData(data) {
      const today = getToday();
      const rows = data.ingredients.map((ing) => ({
        ...ing,
        usable: usableStock(ing.ingredient_id, data.inventory, today),
        expiry: earliestExpiry(ing.ingredient_id, data.inventory, today),
        status: statusOf(ing, data.inventory, today)
      }));
      const chartPoints = rows.slice(0, 8).map((r) => ({
        label: r.name,
        tooltipLabel: `${r.name} (${r.unit})`,
        value: r.usable
      }));
      return {
        rows,
        chart: {
          type: 'bar',
          title: 'Usable Stock Levels (Top Monitored Ingredients)',
          points: chartPoints,
          formatValue: (v) => `${v} units`
        }
      };
    },
    columns: [
      { header: 'Ingredient', cell: (r) => ingredientLink(r.ingredient_id, r.name) },
      { header: 'Unit', class: 'text-slate-600', cell: (r) => r.unit },
      { header: 'Usable Stock', class: 'font-semibold text-slate-900', cell: (r) => formatUnitQty(r.usable, r.unit) },
      { header: 'Reorder Level', class: 'text-slate-600', cell: (r) => formatUnitQty(r.reorder_level, r.unit) },
      { header: 'Earliest Expiry', class: 'text-slate-600', cell: (r) => (r.expiry ? formatDate(r.expiry) : '—') },
      { header: 'Status', cell: (r) => badge(r.status) }
    ]
  },
  {
    id: 'low-stock',
    title: 'Low-Stock Ingredients Report',
    subtitle: 'Ingredients currently at or below their reorder level (Low Stock, Critical, and Out of Stock).',
    roles: ['admin', 'inventory', 'procurement'],
    kind: 'snapshot',
    emptyMessage: 'No low-stock ingredients.',
    buildData(data) {
      const today = getToday();
      const rows = data.ingredients
        .filter((ing) => isLowStock(ing, data.inventory, today))
        .map((ing) => {
          const usable = usableStock(ing.ingredient_id, data.inventory, today);
          return {
            ...ing,
            usable,
            shortfall: Math.max(0, Number(ing.reorder_level) - usable),
            status: statusOf(ing, data.inventory, today)
          };
        });
      return {
        rows,
        chart: {
          type: 'bar',
          title: 'Current Usable Stock vs. Reorder Shortfall',
          points: rows.map((r) => ({
            label: r.name,
            tooltipLabel: `${r.name} (${r.unit})`,
            value: r.shortfall
          })),
          formatValue: (v) => `${v} below reorder`
        }
      };
    },
    columns: [
      { header: 'Ingredient', cell: (r) => ingredientLink(r.ingredient_id, r.name) },
      { header: 'Usable Stock', class: 'font-semibold text-slate-900', cell: (r) => formatUnitQty(r.usable, r.unit) },
      { header: 'Reorder Level', class: 'text-slate-600', cell: (r) => formatUnitQty(r.reorder_level, r.unit) },
      { header: 'Below Reorder By', class: 'font-semibold text-red-700', cell: (r) => formatUnitQty(r.shortfall, r.unit) },
      { header: 'Status', cell: (r) => badge(r.status) }
    ]
  },
  {
    id: 'expiry-wastage',
    title: 'Near-Expiry and Wastage Report',
    subtitle: 'Batches expiring within 3 days alongside recorded spoilage, expiry, and preparation wastage.',
    roles: ['admin', 'inventory'],
    kind: 'flow',
    calendarField: 'wastage',
    calendarLabel: 'Daily Wastage',
    calendarFormat: (v) => formatPeso(v),
    emptyMessage: 'No near-expiry batches or wastage records.',
    buildData(data) {
      const today = getToday();
      const ingMap = new Map(data.ingredients.map((i) => [i.ingredient_id, i]));
      const near = nearExpiryList(data.ingredients, data.inventory, today).map((b) => ({
        ingredient_id: b.ingredient_id,
        name: b.name,
        category: 'Near-Expiry Batch',
        quantityText: formatUnitQty(b.current_quantity, b.unit),
        dateText: formatDate(b.expiry_date),
        detail: b.days_left === 0 ? 'Expires today' : `Expires in ${b.days_left}d`,
        status: 'Near-Expiry'
      }));
      const wastageMoves = data.inventoryTransactions
        .filter((m) => m.transaction_type === 'Wastage')
        .map((m) => {
          const ing = ingMap.get(m.ingredient_id);
          return {
            ingredient_id: m.ingredient_id,
            name: ing ? ing.name : `Ingredient #${m.ingredient_id}`,
            category: 'Recorded Wastage',
            quantityText: formatUnitQty(m.quantity, ing ? ing.unit : ''),
            dateText: formatDate(m.transaction_date),
            detail: m.reason || 'Wastage',
            status: 'Critical'
          };
        });
      const rows = [...near, ...wastageMoves];
      const recent7 = data.daily.slice(-7);
      return {
        rows,
        chart: {
          type: 'bar',
          title: 'Daily Wastage Cost (Last 7 Days)',
          points: recent7.map((d) => ({
            label: formatShortDate(d.date),
            tooltipLabel: formatDayAria(d.date),
            value: d.wastage
          })),
          formatValue: (v) => formatPeso(v)
        }
      };
    },
    columns: [
      { header: 'Ingredient', cell: (r) => ingredientLink(r.ingredient_id, r.name) },
      { header: 'Record Kind', class: 'text-slate-600', cell: (r) => r.category },
      { header: 'Quantity', class: 'font-semibold text-slate-900', cell: (r) => r.quantityText },
      { header: 'Date / Expiry', class: 'text-slate-600', cell: (r) => r.dateText },
      { header: 'Reason / Window', class: 'text-slate-700', cell: (r) => r.detail },
      { header: 'Status', cell: (r) => badge(r.status, r.category === 'Recorded Wastage' ? 'Wastage' : 'Near-Expiry') }
    ]
  },
  {
    id: 'ingredient-usage',
    title: 'Ingredient Usage Report',
    subtitle: 'Kitchen stock-out transactions and estimated 7-day consumption rates by ingredient.',
    roles: ['admin', 'inventory', 'procurement'],
    kind: 'flow',
    calendarField: 'usage',
    calendarLabel: 'Total Ingredient Usage',
    calendarFormat: (v) => `${v} kg/L eq.`,
    emptyMessage: 'No ingredient usage recorded yet.',
    buildData(data) {
      const today = getToday();
      const stockOutByIng = new Map();
      for (const m of data.inventoryTransactions) {
        if (m.transaction_type === 'Stock Out') {
          stockOutByIng.set(m.ingredient_id, (stockOutByIng.get(m.ingredient_id) || 0) + Number(m.quantity));
        }
      }
      const rows = data.ingredients.map((ing) => ({
        ...ing,
        loggedOut: stockOutByIng.get(ing.ingredient_id) || 0,
        weeklyForecast: forecastDemand(ing),
        usable: usableStock(ing.ingredient_id, data.inventory, today)
      }));
      const recent7 = data.daily.slice(-7);
      return {
        rows,
        chart: {
          type: 'line',
          title: 'Daily Kitchen Ingredient Usage Trend (Last 7 Days)',
          points: recent7.map((d) => ({
            label: formatShortDate(d.date),
            tooltipLabel: formatDayAria(d.date),
            value: d.usage
          })),
          formatValue: (v) => `${v} units`,
          formatYAxis: (v) => `${Math.round(v)}u`,
          yMaxOverride: 30
        }
      };
    },
    columns: [
      { header: 'Ingredient', cell: (r) => ingredientLink(r.ingredient_id, r.name) },
      { header: 'Avg. Daily Use', class: 'text-slate-600', cell: (r) => `${formatUnitQty(r.daily_use, r.unit)}/day` },
      { header: '7-Day Projected Use', class: 'font-semibold text-slate-900', cell: (r) => formatUnitQty(r.weeklyForecast, r.unit) },
      { header: 'Recent Stock-Out Log', class: 'text-slate-700', cell: (r) => formatUnitQty(r.loggedOut, r.unit) },
      { header: 'Current Usable Stock', class: 'text-slate-600', cell: (r) => formatUnitQty(r.usable, r.unit) }
    ]
  },
  {
    id: 'pending-orders',
    title: 'Pending Purchase Orders Report',
    subtitle: 'Open supplier purchase orders currently Ordered or Awaiting Delivery.',
    roles: ['admin', 'procurement'],
    kind: 'snapshot',
    emptyMessage: 'No pending purchase orders.',
    buildData(data) {
      const supMap = new Map(data.suppliers.map((s) => [s.supplier_id, s.name]));
      const rows = data.purchaseOrders
        .filter(isOpenPo)
        .map((po) => ({
          ...po,
          supplierName: supMap.get(po.supplier_id) || 'Unknown supplier',
          total: poTotal(po.po_id, data.purchaseOrderItems)
        }));
      return {
        rows,
        chart: {
          type: 'bar',
          title: 'Open Purchase Order Values (PHP)',
          points: rows.map((r) => ({
            label: `PO-${r.po_id}`,
            tooltipLabel: `PO-${r.po_id} · ${r.supplierName}`,
            value: r.total
          })),
          formatValue: (v) => formatPeso(v)
        }
      };
    },
    columns: [
      { header: 'PO Number', cell: (r) => poLink(r.po_id) },
      { header: 'Supplier', cell: (r) => supplierLink(r.supplier_id, r.supplierName) },
      { header: 'Order Date', class: 'text-slate-600', cell: (r) => formatDate(r.order_date) },
      { header: 'Expected Delivery', class: 'text-slate-600', cell: (r) => formatDate(r.expected_delivery) },
      { header: 'Total Amount', class: 'font-semibold text-slate-900', cell: (r) => formatPeso(r.total) },
      { header: 'Status', cell: (r) => badge(r.status) }
    ]
  },
  {
    id: 'purchase-history',
    title: 'Purchase History and Spending Report',
    subtitle: 'All supplier purchase orders and daily procurement spending.',
    roles: ['admin', 'procurement'],
    kind: 'flow',
    calendarField: 'purchases',
    calendarLabel: 'Daily Purchases',
    calendarFormat: (v) => formatPeso(v),
    emptyMessage: 'No purchase history recorded yet.',
    buildData(data) {
      const supMap = new Map(data.suppliers.map((s) => [s.supplier_id, s.name]));
      const rows = data.purchaseOrders
        .map((po) => ({
          ...po,
          supplierName: supMap.get(po.supplier_id) || 'Unknown supplier',
          total: poTotal(po.po_id, data.purchaseOrderItems)
        }))
        .sort((a, b) => b.po_id - a.po_id);
      const novDaily = data.daily.filter((d) => String(d.date).startsWith('2026-11'));
      return {
        rows,
        chart: {
          type: 'bar',
          title: 'November Daily Purchase Spending (PHP)',
          points: novDaily.map((d) => ({
            label: formatShortDate(d.date),
            tooltipLabel: formatDayAria(d.date),
            value: d.purchases
          })),
          formatValue: (v) => formatPeso(v)
        }
      };
    },
    columns: [
      { header: 'PO Number', cell: (r) => poLink(r.po_id) },
      { header: 'Supplier', cell: (r) => supplierLink(r.supplier_id, r.supplierName) },
      { header: 'Order Date', class: 'text-slate-600', cell: (r) => formatDate(r.order_date) },
      { header: 'Received / Expected', class: 'text-slate-600', cell: (r) => formatDate(r.received_date || r.expected_delivery) },
      { header: 'Total', class: 'font-semibold text-slate-900', cell: (r) => formatPeso(r.total) },
      { header: 'Status', cell: (r) => badge(r.status) }
    ]
  },
  {
    id: 'suggested-purchases',
    title: 'Suggested Purchases Report',
    subtitle: 'Replenishment quantities computed by rules.js from 7-day forecast, safety stock, usable stock, and incoming POs.',
    roles: ['admin', 'procurement'],
    kind: 'snapshot',
    emptyMessage: 'No suggested purchases right now.',
    buildData(data) {
      const today = getToday();
      const rows = suggestedPurchaseList(
        data.ingredients,
        data.inventory,
        data.purchaseOrders,
        data.purchaseOrderItems,
        today
      ).map((r) => ({
        ...r,
        status: statusOf(r, data.inventory, today)
      }));
      return {
        rows,
        chart: {
          type: 'bar',
          title: 'Suggested Purchase Quantities by Ingredient',
          points: rows.map((r) => ({
            label: r.name,
            tooltipLabel: `${r.name} (${r.unit})`,
            value: r.suggested_quantity
          })),
          formatValue: (v) => `${v} units`
        }
      };
    },
    columns: [
      { header: 'Ingredient', cell: (r) => ingredientLink(r.ingredient_id, r.name) },
      { header: 'Usable Stock', class: 'text-slate-700', cell: (r) => formatUnitQty(r.usable_stock, r.unit) },
      { header: 'Incoming POs', class: 'text-slate-600', cell: (r) => formatUnitQty(r.incoming_stock, r.unit) },
      { header: '7d Forecast + Safety', class: 'text-slate-600', cell: (r) => formatUnitQty(r.forecast_demand + r.safety_stock, r.unit) },
      { header: 'Suggested Purchase Qty', class: 'font-bold text-green-800', cell: (r) => formatUnitQty(r.suggested_quantity, r.unit) },
      { header: 'Status', cell: (r) => badge(r.status) }
    ]
  },
  {
    id: 'supplier-prices',
    title: 'Supplier Price Comparison Report',
    subtitle: 'Side-by-side comparison of quoted unit prices and delivery lead times across approved vendors.',
    roles: ['admin', 'procurement'],
    kind: 'snapshot',
    emptyMessage: 'No supplier price quotes recorded yet.',
    buildData(data) {
      const ingMap = new Map(data.ingredients.map((i) => [i.ingredient_id, i]));
      const supMap = new Map(data.suppliers.map((s) => [s.supplier_id, s]));
      const lowestByIng = new Map();
      for (const si of data.supplierItems) {
        const cur = lowestByIng.get(si.ingredient_id);
        if (cur === undefined || Number(si.unit_price) < cur) {
          lowestByIng.set(si.ingredient_id, Number(si.unit_price));
        }
      }
      const rows = data.supplierItems
        .map((si) => {
          const ing = ingMap.get(si.ingredient_id);
          const sup = supMap.get(si.supplier_id);
          const isLowest = Number(si.unit_price) === lowestByIng.get(si.ingredient_id);
          return {
            ...si,
            ingredientName: ing ? ing.name : `Ingredient #${si.ingredient_id}`,
            unit: ing ? ing.unit : '',
            supplierName: sup ? sup.name : 'Unknown supplier',
            leadTime: sup ? sup.lead_time_days : 0,
            isLowest
          };
        })
        .sort((a, b) => a.ingredient_id - b.ingredient_id || a.unit_price - b.unit_price);

      return {
        rows,
        chart: {
          type: 'bar',
          title: 'Quoted Unit Prices for Multi-Vendor Ingredients (PHP)',
          points: rows.slice(0, 8).map((r) => ({
            label: `${r.ingredientName.split(' ')[0]} (${r.supplierName.split(' ')[0]})`,
            tooltipLabel: `${r.ingredientName} · ${r.supplierName}`,
            value: r.unit_price
          })),
          formatValue: (v) => formatPeso(v)
        }
      };
    },
    columns: [
      { header: 'Ingredient', cell: (r) => ingredientLink(r.ingredient_id, r.ingredientName) },
      { header: 'Supplier', cell: (r) => supplierLink(r.supplier_id, r.supplierName) },
      { header: 'Unit Price', class: 'font-semibold text-slate-900', cell: (r) => `${formatPeso(r.unit_price)} / ${r.unit}` },
      { header: 'Lead Time', class: 'text-slate-600', cell: (r) => `${r.leadTime} days` },
      { header: 'Recorded Date', class: 'text-slate-600', cell: (r) => formatDate(r.price_recorded_at) },
      {
        header: 'Comparison',
        cell: (r) => (r.isLowest ? badge('In Stock', 'Best Price') : badge('Draft', 'Alternative'))
      }
    ]
  },
  {
    id: 'sales-trend',
    title: 'Sales Trend Report',
    subtitle: 'Daily revenue, customer order counts, and average order value over the operating period.',
    roles: ['admin'],
    kind: 'flow',
    calendarField: 'sales',
    calendarLabel: 'Daily Sales',
    calendarFormat: (v) => formatPeso(v),
    emptyMessage: 'No daily sales recorded yet.',
    buildData(data) {
      const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const fmtMShort = (ym) => (/^\d{4}-\d{2}$/.test(ym) ? MONTHS_SHORT[Number(ym.split('-')[1]) - 1] : ym);
      const fmtMLong = (ym) => (/^\d{4}-\d{2}$/.test(ym) ? `${MONTHS_SHORT[Number(ym.split('-')[1]) - 1]} ${ym.slice(0, 4)}` : ym);
      const rows = [...data.daily]
        .sort((a, b) => String(b.date).localeCompare(String(a.date)))
        .map((d) => ({
          ...d,
          avgOrder: d.orders > 0 ? Math.round(d.sales / d.orders) : 0
        }));
      const recent7 = data.daily.slice(-7);
      const dailyPoints = recent7.map((d) => ({
        label: formatShortDate(d.date),
        tooltipLabel: formatDayAria(d.date),
        value: d.sales
      }));
      const monthlyPoints = (data.monthly || []).map((m) => ({
        label: fmtMShort(m.month),
        tooltipLabel: fmtMLong(m.month),
        value: m.sales
      }));
      return {
        rows,
        chart: {
          type: 'line',
          title: 'Daily and Monthly Sales Revenue Trend',
          points: dailyPoints,
          formatValue: (v) => formatPeso(v),
          yMaxOverride: 15000,
          views: [
            { id: 'daily', label: 'Daily', points: dailyPoints, yMaxOverride: 15000 },
            { id: 'monthly', label: 'Monthly', points: monthlyPoints, yMaxOverride: 360000 }
          ]
        }
      };
    },
    columns: [
      { header: 'Date', class: 'font-semibold text-slate-900', cell: (r) => formatDate(r.date) },
      { header: 'Orders', class: 'text-slate-700', cell: (r) => String(r.orders) },
      { header: 'Portions Sold', class: 'text-slate-600', cell: (r) => String(r.portions) },
      { header: 'Avg. Order Value', class: 'text-slate-600', cell: (r) => formatPeso(r.avgOrder) },
      { header: 'Total Sales', class: 'font-bold text-green-800', cell: (r) => formatPeso(r.sales) }
    ]
  },
  {
    id: 'dish-ranking',
    title: 'Best-Selling and Slow-Moving Dishes Report',
    subtitle: 'Menu performance ranking by portions sold today and portion revenue.',
    roles: ['admin'],
    kind: 'flow',
    calendarField: 'portions',
    calendarLabel: 'Portions Sold',
    calendarFormat: (v) => `${v} portions`,
    emptyMessage: 'No dish sales recorded yet.',
    buildData(data) {
      const portionsMap = new Map(data.portionsToday.map((p) => [p.item_id, Number(p.portions) || 0]));
      const rows = data.menuItems
        .map((dish) => {
          const portions = portionsMap.get(dish.item_id) || 0;
          return {
            ...dish,
            portions,
            revenue: portions * (Number(dish.price) || 0)
          };
        })
        .sort((a, b) => b.portions - a.portions || a.item_id - b.item_id);

      const activeSold = rows.filter((r) => r.portions > 0);
      return {
        rows,
        chart: {
          type: 'bar',
          title: 'Portions Sold Today by Dish',
          points: activeSold.map((r, idx) => ({
            label: r.name,
            tooltipLabel: r.name,
            value: r.portions,
            highlight: idx === 0
          })),
          formatValue: (v) => `${v} portions`
        }
      };
    },
    columns: [
      { header: 'Rank', class: 'font-bold text-slate-700', cell: (r, idx) => `#${idx + 1}` },
      { header: 'Dish', class: 'font-semibold text-slate-900', cell: (r) => r.name },
      { header: 'Category', class: 'text-slate-600', cell: (r) => r.category },
      { header: 'Unit Price', class: 'text-slate-600', cell: (r) => formatPeso(r.price) },
      { header: 'Portions Today', class: 'font-bold text-slate-900', cell: (r) => String(r.portions) },
      { header: 'Revenue Today', class: 'font-semibold text-green-800', cell: (r) => formatPeso(r.revenue) },
      {
        header: 'Classification',
        cell: (r) => {
          if (r.portions >= 20) return badge('In Stock', 'Best-Selling');
          if (r.portions > 0 && r.portions <= 5) return badge('Low Stock', 'Slow-Moving');
          if (r.portions > 0) return badge('Ordered', 'Steady');
          return badge('Draft', 'No sales today');
        }
      }
    ]
  }
];

export const REPORT_IDS = REPORTS.map((r) => r.id);

export function getReportsForRole(role) {
  return REPORTS.filter((r) => r.roles.includes(role));
}
