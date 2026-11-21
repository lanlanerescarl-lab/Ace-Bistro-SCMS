// Mock dataset: suppliers, supplier items (price catalogue), purchase orders, and purchase order items.
// Imports: none.
// Exports: suppliers, supplierItems, purchaseOrders, purchaseOrderItems.

export const suppliers = [
  { supplier_id: 1, name: 'FreshMart Meat Supply', contact: '0917-555-0142 · sales@freshmart.ph', lead_time_days: 2 },
  { supplier_id: 2, name: 'Santos Dry Goods', contact: '0918-555-0188 · orders@santosdrygoods.ph', lead_time_days: 2 },
  { supplier_id: 3, name: 'Riverside Produce', contact: '0917-555-0234 · dispatch@riversideproduce.ph', lead_time_days: 1 },
  { supplier_id: 4, name: 'Bayview Seafood Trading', contact: '0919-555-0311 · desk@bayviewseafood.ph', lead_time_days: 1 },
  { supplier_id: 5, name: 'Metro Beverage & Dairy', contact: '0917-555-0490 · supply@metrobevdairy.ph', lead_time_days: 2 }
];

export const supplierItems = [
  { supplier_item_id: 1, supplier_id: 1, ingredient_id: 1, unit_price: 210, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 2, supplier_id: 4, ingredient_id: 1, unit_price: 220, price_recorded_at: '2026-10-28' },
  { supplier_item_id: 3, supplier_id: 2, ingredient_id: 2, unit_price: 56, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 4, supplier_id: 2, ingredient_id: 3, unit_price: 95, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 5, supplier_id: 5, ingredient_id: 3, unit_price: 98, price_recorded_at: '2026-10-25' },
  { supplier_item_id: 6, supplier_id: 5, ingredient_id: 4, unit_price: 210, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 7, supplier_id: 3, ingredient_id: 4, unit_price: 215, price_recorded_at: '2026-10-29' },
  { supplier_item_id: 8, supplier_id: 1, ingredient_id: 5, unit_price: 320, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 9, supplier_id: 3, ingredient_id: 6, unit_price: 80, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 10, supplier_id: 5, ingredient_id: 7, unit_price: 22, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 11, supplier_id: 5, ingredient_id: 8, unit_price: 90, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 12, supplier_id: 3, ingredient_id: 9, unit_price: 110, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 13, supplier_id: 2, ingredient_id: 9, unit_price: 115, price_recorded_at: '2026-10-27' },
  { supplier_item_id: 14, supplier_id: 3, ingredient_id: 10, unit_price: 140, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 15, supplier_id: 2, ingredient_id: 10, unit_price: 145, price_recorded_at: '2026-10-27' },
  { supplier_item_id: 16, supplier_id: 1, ingredient_id: 11, unit_price: 230, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 17, supplier_id: 1, ingredient_id: 12, unit_price: 290, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 18, supplier_id: 1, ingredient_id: 13, unit_price: 390, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 19, supplier_id: 1, ingredient_id: 14, unit_price: 270, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 20, supplier_id: 4, ingredient_id: 15, unit_price: 210, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 21, supplier_id: 4, ingredient_id: 16, unit_price: 150, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 22, supplier_id: 4, ingredient_id: 17, unit_price: 420, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 23, supplier_id: 2, ingredient_id: 18, unit_price: 65, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 24, supplier_id: 2, ingredient_id: 19, unit_price: 55, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 25, supplier_id: 2, ingredient_id: 20, unit_price: 70, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 26, supplier_id: 2, ingredient_id: 21, unit_price: 120, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 27, supplier_id: 3, ingredient_id: 22, unit_price: 90, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 28, supplier_id: 2, ingredient_id: 23, unit_price: 130, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 29, supplier_id: 3, ingredient_id: 24, unit_price: 60, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 30, supplier_id: 3, ingredient_id: 25, unit_price: 75, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 31, supplier_id: 3, ingredient_id: 26, unit_price: 55, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 32, supplier_id: 3, ingredient_id: 27, unit_price: 85, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 33, supplier_id: 3, ingredient_id: 28, unit_price: 80, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 34, supplier_id: 2, ingredient_id: 29, unit_price: 110, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 35, supplier_id: 2, ingredient_id: 30, unit_price: 68, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 36, supplier_id: 2, ingredient_id: 31, unit_price: 72, price_recorded_at: '2026-11-01' },
  { supplier_item_id: 37, supplier_id: 2, ingredient_id: 32, unit_price: 35, price_recorded_at: '2026-11-01' }
];

// EXTRA (not in the proposal ERD): purchase_order.expected_delivery is used for "Deliveries expected 7-8 Nov".
export const purchaseOrders = [
  { po_id: 1036, supplier_id: 2, created_by: 5, order_date: '2026-10-25', status: 'Received', received_date: '2026-10-27', expected_delivery: '2026-10-27' },
  { po_id: 1037, supplier_id: 4, created_by: 5, order_date: '2026-10-29', status: 'Received', received_date: '2026-10-30', expected_delivery: '2026-10-30' },
  { po_id: 1038, supplier_id: 5, created_by: 5, order_date: '2026-11-01', status: 'Received', received_date: '2026-11-02', expected_delivery: '2026-11-02' },
  { po_id: 1039, supplier_id: 4, created_by: 5, order_date: '2026-11-02', status: 'Received', received_date: '2026-11-03', expected_delivery: '2026-11-03' },
  { po_id: 1040, supplier_id: 1, created_by: 5, order_date: '2026-11-03', status: 'Received', received_date: '2026-11-04', expected_delivery: '2026-11-04' },
  { po_id: 1041, supplier_id: 3, created_by: 5, order_date: '2026-11-03', status: 'Cancelled', received_date: null, expected_delivery: '2026-11-05' },
  { po_id: 1042, supplier_id: 1, created_by: 5, order_date: '2026-11-04', status: 'Awaiting Delivery', received_date: null, expected_delivery: '2026-11-07' },
  { po_id: 1043, supplier_id: 2, created_by: 1, order_date: '2026-11-06', status: 'Ordered', received_date: null, expected_delivery: '2026-11-08' },
  { po_id: 1044, supplier_id: 3, created_by: 5, order_date: '2026-11-05', status: 'Awaiting Delivery', received_date: null, expected_delivery: '2026-11-07' },
  { po_id: 1045, supplier_id: 5, created_by: 5, order_date: '2026-11-06', status: 'Draft', received_date: null, expected_delivery: '2026-11-09' }
];

// EXTRA (not in the proposal ERD): quantity_received and unit_cost_received record goods receiving actuals.
// November active POs (1038..1040, 1042..1044) sum to ₱46,850:
// 1 Nov (PO-1038): ₱6,450 | 2 Nov (PO-1039): ₱7,200 | 3 Nov (PO-1040): ₱8,100
// 4 Nov (PO-1042): ₱7,100 | 5 Nov (PO-1044): ₱9,200 | 6 Nov (PO-1043, Santos Dry Goods): ₱8,800
export const purchaseOrderItems = [
  { po_item_id: 1, po_id: 1036, ingredient_id: 2, quantity: 50, unit_cost: 56, quantity_received: 50, unit_cost_received: 56 },
  { po_item_id: 2, po_id: 1036, ingredient_id: 18, quantity: 20, unit_cost: 65, quantity_received: 20, unit_cost_received: 65 },
  { po_item_id: 3, po_id: 1037, ingredient_id: 15, quantity: 15, unit_cost: 210, quantity_received: 15, unit_cost_received: 210 },
  { po_item_id: 4, po_id: 1037, ingredient_id: 17, quantity: 10, unit_cost: 420, quantity_received: 10, unit_cost_received: 420 },

  // PO-1038 (2026-11-01, Received) = 150*22 + 35*90 = 3300 + 3150 = 6,450
  { po_item_id: 5, po_id: 1038, ingredient_id: 7, quantity: 150, unit_cost: 22, quantity_received: 150, unit_cost_received: 22 },
  { po_item_id: 6, po_id: 1038, ingredient_id: 8, quantity: 35, unit_cost: 90, quantity_received: 35, unit_cost_received: 90 },

  // PO-1039 (2026-11-02, Received) = 20*210 + 20*150 = 4200 + 3000 = 7,200
  { po_item_id: 7, po_id: 1039, ingredient_id: 15, quantity: 20, unit_cost: 210, quantity_received: 20, unit_cost_received: 210 },
  { po_item_id: 8, po_id: 1039, ingredient_id: 16, quantity: 20, unit_cost: 150, quantity_received: 20, unit_cost_received: 150 },

  // PO-1040 (2026-11-03, Received) = 15*290 + 10*270 + 5*210 = 4350 + 2700 + 1050 = 8,100
  { po_item_id: 9, po_id: 1040, ingredient_id: 12, quantity: 15, unit_cost: 290, quantity_received: 15, unit_cost_received: 290 },
  { po_item_id: 10, po_id: 1040, ingredient_id: 14, quantity: 10, unit_cost: 270, quantity_received: 10, unit_cost_received: 270 },
  { po_item_id: 11, po_id: 1040, ingredient_id: 1, quantity: 5, unit_cost: 210, quantity_received: 5, unit_cost_received: 210 },

  // PO-1041 (2026-11-03, Cancelled) - excluded from spending total
  { po_item_id: 12, po_id: 1041, ingredient_id: 26, quantity: 10, unit_cost: 55, quantity_received: 0, unit_cost_received: 0 },

  // PO-1042 (2026-11-04, FreshMart Meat Supply, Awaiting Delivery) = 14*230 + 8*290 + 4*390 = 3220 + 2320 + 1560 = 7,100
  { po_item_id: 13, po_id: 1042, ingredient_id: 11, quantity: 14, unit_cost: 230, quantity_received: 0, unit_cost_received: 0 },
  { po_item_id: 14, po_id: 1042, ingredient_id: 12, quantity: 8, unit_cost: 290, quantity_received: 0, unit_cost_received: 0 },
  { po_item_id: 15, po_id: 1042, ingredient_id: 13, quantity: 4, unit_cost: 390, quantity_received: 0, unit_cost_received: 0 },

  // PO-1044 (2026-11-05, Riverside Produce, Awaiting Delivery) = 30*90 + 40*85 + 25*80 + 20*55 = 2700 + 3400 + 2000 + 1100 = 9,200
  { po_item_id: 16, po_id: 1044, ingredient_id: 22, quantity: 30, unit_cost: 90, quantity_received: 0, unit_cost_received: 0 },
  { po_item_id: 17, po_id: 1044, ingredient_id: 27, quantity: 40, unit_cost: 85, quantity_received: 0, unit_cost_received: 0 },
  { po_item_id: 18, po_id: 1044, ingredient_id: 28, quantity: 25, unit_cost: 80, quantity_received: 0, unit_cost_received: 0 },
  { po_item_id: 19, po_id: 1044, ingredient_id: 26, quantity: 20, unit_cost: 55, quantity_received: 0, unit_cost_received: 0 },

  // PO-1043 (2026-11-06, Santos Dry Goods, Ordered - Latest!) = 100*56 + 16*110 + 12*120 = 5600 + 1760 + 1440 = 8,800
  { po_item_id: 20, po_id: 1043, ingredient_id: 2, quantity: 100, unit_cost: 56, quantity_received: 0, unit_cost_received: 0 },
  { po_item_id: 21, po_id: 1043, ingredient_id: 29, quantity: 16, unit_cost: 110, quantity_received: 0, unit_cost_received: 0 },
  { po_item_id: 22, po_id: 1043, ingredient_id: 21, quantity: 12, unit_cost: 120, quantity_received: 0, unit_cost_received: 0 },

  // PO-1045 (2026-11-06, Draft) - excluded from spending total
  { po_item_id: 23, po_id: 1045, ingredient_id: 4, quantity: 8, unit_cost: 210, quantity_received: 0, unit_cost_received: 0 }
];
