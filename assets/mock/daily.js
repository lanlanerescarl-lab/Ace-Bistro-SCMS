// Mock dataset: daily aggregates (1 Oct - 6 Nov 2026, 37 rows), monthly sales (6 months), and portions sold today.
// Imports: none.
// Exports: daily, monthly, portionsToday.

// EXTRA (not in the proposal ERD): daily, monthly, and portionsToday are stand-in aggregates for report queries.
export const daily = [
  { date: '2026-10-01', sales: 9200, orders: 38, portions: 124, purchases: 0, wastage: 0, usage: 18.2 },
  { date: '2026-10-02', sales: 10450, orders: 43, portions: 138, purchases: 5400, wastage: 60, usage: 20.1 },
  { date: '2026-10-03', sales: 11800, orders: 49, portions: 156, purchases: 0, wastage: 0, usage: 22.4 },
  { date: '2026-10-04', sales: 12100, orders: 50, portions: 160, purchases: 6800, wastage: 80, usage: 23.0 },
  { date: '2026-10-05', sales: 8900, orders: 36, portions: 118, purchases: 0, wastage: 0, usage: 17.5 },
  { date: '2026-10-06', sales: 9400, orders: 39, portions: 126, purchases: 4900, wastage: 0, usage: 18.6 },
  { date: '2026-10-07', sales: 9750, orders: 40, portions: 130, purchases: 0, wastage: 45, usage: 19.1 },
  { date: '2026-10-08', sales: 10100, orders: 42, portions: 134, purchases: 5200, wastage: 0, usage: 19.8 },
  { date: '2026-10-09', sales: 11250, orders: 46, portions: 148, purchases: 0, wastage: 0, usage: 21.5 },
  { date: '2026-10-10', sales: 12600, orders: 52, portions: 166, purchases: 7400, wastage: 95, usage: 23.8 },
  { date: '2026-10-11', sales: 12350, orders: 51, portions: 162, purchases: 0, wastage: 0, usage: 23.2 },
  { date: '2026-10-12', sales: 9100, orders: 37, portions: 120, purchases: 4600, wastage: 0, usage: 17.9 },
  { date: '2026-10-13', sales: 9600, orders: 40, portions: 128, purchases: 0, wastage: 50, usage: 18.8 },
  { date: '2026-10-14', sales: 10050, orders: 41, portions: 133, purchases: 6100, wastage: 0, usage: 19.6 },
  { date: '2026-10-15', sales: 10500, orders: 43, portions: 140, purchases: 0, wastage: 0, usage: 20.4 },
  { date: '2026-10-16', sales: 11600, orders: 48, portions: 152, purchases: 6950, wastage: 70, usage: 22.1 },
  { date: '2026-10-17', sales: 12900, orders: 53, portions: 170, purchases: 0, wastage: 0, usage: 24.4 },
  { date: '2026-10-18', sales: 12400, orders: 51, portions: 164, purchases: 5800, wastage: 0, usage: 23.5 },
  { date: '2026-10-19', sales: 9300, orders: 38, portions: 122, purchases: 0, wastage: 40, usage: 18.1 },
  { date: '2026-10-20', sales: 9800, orders: 40, portions: 130, purchases: 5100, wastage: 0, usage: 19.0 },
  { date: '2026-10-21', sales: 10200, orders: 42, portions: 135, purchases: 0, wastage: 0, usage: 19.9 },
  { date: '2026-10-22', sales: 10650, orders: 44, portions: 141, purchases: 6300, wastage: 65, usage: 20.7 },
  { date: '2026-10-23', sales: 11750, orders: 48, portions: 155, purchases: 0, wastage: 0, usage: 22.3 },
  { date: '2026-10-24', sales: 13100, orders: 54, portions: 172, purchases: 0, wastage: 0, usage: 24.8 },
  { date: '2026-10-25', sales: 12500, orders: 51, portions: 165, purchases: 4100, wastage: 85, usage: 23.6 },
  { date: '2026-10-26', sales: 9450, orders: 39, portions: 125, purchases: 0, wastage: 0, usage: 18.4 },
  { date: '2026-10-27', sales: 9900, orders: 41, portions: 131, purchases: 0, wastage: 0, usage: 19.3 },
  { date: '2026-10-28', sales: 10300, orders: 42, portions: 136, purchases: 0, wastage: 55, usage: 20.0 },
  { date: '2026-10-29', sales: 10800, orders: 45, portions: 143, purchases: 7350, wastage: 0, usage: 20.9 },
  { date: '2026-10-30', sales: 11400, orders: 47, portions: 150, purchases: 0, wastage: 0, usage: 21.8 },
  { date: '2026-10-31', sales: 10400, orders: 43, portions: 138, purchases: 0, wastage: 0, usage: 20.2 },

  // November 1 - 6, 2026:
  // Sales trend 31 Oct - 6 Nov matches dashboard line chart; 5 Nov = 11,556 and 6 Nov = 12,480 (+8% vs yesterday).
  // Purchases 1 - 6 Nov sum to ₱46,850 (6450 + 7200 + 8100 + 7100 + 9200 + 8800).
  // Wastage 1 - 6 Nov (and 31 Oct - 6 Nov) sums to ₱380 (0 + 120 + 0 + 90 + 90 + 80).
  { date: '2026-11-01', sales: 11200, orders: 46, portions: 148, purchases: 6450, wastage: 0, usage: 21.6 },
  { date: '2026-11-02', sales: 9850, orders: 41, portions: 130, purchases: 7200, wastage: 120, usage: 19.2 },
  { date: '2026-11-03', sales: 11900, orders: 49, portions: 157, purchases: 8100, wastage: 0, usage: 22.8 },
  { date: '2026-11-04', sales: 10950, orders: 45, portions: 145, purchases: 7100, wastage: 90, usage: 21.1 },
  { date: '2026-11-05', sales: 11556, orders: 48, portions: 153, purchases: 9200, wastage: 90, usage: 22.2 },
  { date: '2026-11-06', sales: 12480, orders: 52, portions: 165, purchases: 8800, wastage: 80, usage: 24.4 }
];

// 6 months; 2026-10 equals exact sum of October daily sales (333,600); 2026-11 equals sum of 1-6 Nov daily sales (67,936).
export const monthly = [
  { month: '2026-06', sales: 284500 },
  { month: '2026-07', sales: 298200 },
  { month: '2026-08', sales: 312400 },
  { month: '2026-09', sales: 321800 },
  { month: '2026-10', sales: 333600 },
  { month: '2026-11', sales: 67936 }
];

// Portions sold on 2026-11-06 (top 4: Chicken Adobo 42, Sinigang na Baboy 31, Pork Sisig 26, Garlic Rice 24;
// slowest-moving active dish: Fish Escabeche 5; total portions = 165; total dish revenue = ₱12,480).
export const portionsToday = [
  { item_id: 1, portions: 42 },
  { item_id: 2, portions: 31 },
  { item_id: 3, portions: 26 },
  { item_id: 4, portions: 24 },
  { item_id: 11, portions: 12 },
  { item_id: 7, portions: 10 },
  { item_id: 6, portions: 9 },
  { item_id: 10, portions: 6 },
  { item_id: 5, portions: 5 }
];
