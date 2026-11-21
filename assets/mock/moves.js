// Mock dataset: inventory transactions (25 rows covering Stock In, Stock Out, Wastage, and Adjustment).
// Imports: none.
// Exports: inventoryTransactions.

// EXTRA (not in the proposal ERD): reason records the wastage reason (Spoilage, Expired, Preparation waste, Damaged).
// Wastage rows in the week ending 2026-11-06 sum to ₱380 at supplier unit cost:
// 2 Nov: Tomatoes 1.5 kg * ₱80 = ₱120 | 4 Nov: Milk 1.0 L * ₱90 = ₱90
// 5 Nov: Kangkong 1.5 kg * ₱60 = ₱90  | 6 Nov: Tomatoes 1.0 kg * ₱80 = ₱80
export const inventoryTransactions = [
  { transaction_id: 1, ingredient_id: 2, user_id: 4, transaction_type: 'Stock In', quantity: 50, transaction_date: '2026-10-27', reason: '' },
  { transaction_id: 2, ingredient_id: 18, user_id: 4, transaction_type: 'Stock In', quantity: 20, transaction_date: '2026-10-27', reason: '' },
  { transaction_id: 3, ingredient_id: 15, user_id: 4, transaction_type: 'Stock In', quantity: 15, transaction_date: '2026-10-30', reason: '' },
  { transaction_id: 4, ingredient_id: 17, user_id: 4, transaction_type: 'Stock In', quantity: 10, transaction_date: '2026-10-30', reason: '' },
  { transaction_id: 5, ingredient_id: 1, user_id: 3, transaction_type: 'Stock Out', quantity: 4.5, transaction_date: '2026-10-31', reason: '' },
  { transaction_id: 6, ingredient_id: 2, user_id: 3, transaction_type: 'Stock Out', quantity: 6.0, transaction_date: '2026-11-01', reason: '' },
  { transaction_id: 7, ingredient_id: 7, user_id: 4, transaction_type: 'Stock In', quantity: 150, transaction_date: '2026-11-02', reason: '' },
  { transaction_id: 8, ingredient_id: 8, user_id: 4, transaction_type: 'Stock In', quantity: 35, transaction_date: '2026-11-02', reason: '' },
  { transaction_id: 9, ingredient_id: 6, user_id: 3, transaction_type: 'Wastage', quantity: 1.5, transaction_date: '2026-11-02', reason: 'Spoilage' },
  { transaction_id: 10, ingredient_id: 15, user_id: 4, transaction_type: 'Stock In', quantity: 20, transaction_date: '2026-11-03', reason: '' },
  { transaction_id: 11, ingredient_id: 16, user_id: 4, transaction_type: 'Stock In', quantity: 20, transaction_date: '2026-11-03', reason: '' },
  { transaction_id: 12, ingredient_id: 5, user_id: 3, transaction_type: 'Stock Out', quantity: 3.5, transaction_date: '2026-11-03', reason: '' },
  { transaction_id: 13, ingredient_id: 3, user_id: 3, transaction_type: 'Stock Out', quantity: 2.0, transaction_date: '2026-11-03', reason: '' },
  { transaction_id: 14, ingredient_id: 12, user_id: 4, transaction_type: 'Stock In', quantity: 15, transaction_date: '2026-11-04', reason: '' },
  { transaction_id: 15, ingredient_id: 14, user_id: 4, transaction_type: 'Stock In', quantity: 10, transaction_date: '2026-11-04', reason: '' },
  { transaction_id: 16, ingredient_id: 1, user_id: 4, transaction_type: 'Stock In', quantity: 5, transaction_date: '2026-11-04', reason: '' },
  { transaction_id: 17, ingredient_id: 8, user_id: 3, transaction_type: 'Wastage', quantity: 1.0, transaction_date: '2026-11-04', reason: 'Expired' },
  { transaction_id: 18, ingredient_id: 9, user_id: 4, transaction_type: 'Adjustment', quantity: -0.5, transaction_date: '2026-11-04', reason: '' },
  { transaction_id: 19, ingredient_id: 1, user_id: 3, transaction_type: 'Stock Out', quantity: 3.5, transaction_date: '2026-11-05', reason: '' },
  { transaction_id: 20, ingredient_id: 5, user_id: 3, transaction_type: 'Stock Out', quantity: 2.5, transaction_date: '2026-11-05', reason: '' },
  { transaction_id: 21, ingredient_id: 24, user_id: 3, transaction_type: 'Wastage', quantity: 1.5, transaction_date: '2026-11-05', reason: 'Preparation waste' },
  { transaction_id: 22, ingredient_id: 1, user_id: 3, transaction_type: 'Stock Out', quantity: 3.0, transaction_date: '2026-11-06', reason: '' },
  { transaction_id: 23, ingredient_id: 2, user_id: 3, transaction_type: 'Stock Out', quantity: 4.0, transaction_date: '2026-11-06', reason: '' },
  { transaction_id: 24, ingredient_id: 4, user_id: 3, transaction_type: 'Stock Out', quantity: 1.0, transaction_date: '2026-11-06', reason: '' },
  { transaction_id: 25, ingredient_id: 6, user_id: 3, transaction_type: 'Wastage', quantity: 1.0, transaction_date: '2026-11-06', reason: 'Damaged' }
];
