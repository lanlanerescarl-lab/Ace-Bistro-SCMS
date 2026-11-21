// Mock dataset: 20 most recent customer orders, their line items, and payment records.
// Imports: none.
// Exports: customerOrders, orderItems, payments.

export const customerOrders = [
  { order_id: 2021, user_id: 2, order_type: 'Dine-in', total: 295, status: 'Completed', order_datetime: '2026-11-05 18:15' },
  { order_id: 2022, user_id: 6, order_type: 'Take-out', total: 200, status: 'Completed', order_datetime: '2026-11-05 18:42' },
  { order_id: 2023, user_id: 2, order_type: 'Dine-in', total: 385, status: 'Completed', order_datetime: '2026-11-05 19:10' },
  { order_id: 2024, user_id: 6, order_type: 'Dine-in', total: 245, status: 'Completed', order_datetime: '2026-11-05 19:35' },
  { order_id: 2025, user_id: 2, order_type: 'Take-out', total: 170, status: 'Cancelled', order_datetime: '2026-11-05 20:05' },
  { order_id: 2026, user_id: 6, order_type: 'Dine-in', total: 330, status: 'Completed', order_datetime: '2026-11-05 20:28' },
  { order_id: 2027, user_id: 2, order_type: 'Dine-in', total: 230, status: 'Completed', order_datetime: '2026-11-06 08:12' },
  { order_id: 2028, user_id: 2, order_type: 'Take-out', total: 190, status: 'Completed', order_datetime: '2026-11-06 08:34' },
  { order_id: 2029, user_id: 6, order_type: 'Dine-in', total: 310, status: 'Completed', order_datetime: '2026-11-06 08:55' },
  { order_id: 2030, user_id: 2, order_type: 'Dine-in', total: 275, status: 'Completed', order_datetime: '2026-11-06 09:18' },
  { order_id: 2031, user_id: 6, order_type: 'Take-out', total: 145, status: 'Completed', order_datetime: '2026-11-06 09:40' },
  { order_id: 2032, user_id: 2, order_type: 'Dine-in', total: 365, status: 'Completed', order_datetime: '2026-11-06 10:02' },
  { order_id: 2033, user_id: 6, order_type: 'Dine-in', total: 250, status: 'Completed', order_datetime: '2026-11-06 10:19' },
  { order_id: 2034, user_id: 2, order_type: 'Take-out', total: 210, status: 'Completed', order_datetime: '2026-11-06 10:33' },
  { order_id: 2035, user_id: 6, order_type: 'Dine-in', total: 340, status: 'Completed', order_datetime: '2026-11-06 10:47' },
  { order_id: 2036, user_id: 2, order_type: 'Dine-in', total: 182, status: 'Completed', order_datetime: '2026-11-06 10:58' },
  { order_id: 2037, user_id: 6, order_type: 'Take-out', total: 260, status: 'Completed', order_datetime: '2026-11-06 11:06' },
  { order_id: 2038, user_id: 2, order_type: 'Dine-in', total: 290, status: 'Completed', order_datetime: '2026-11-06 11:14' },
  { order_id: 2039, user_id: 6, order_type: 'Dine-in', total: 240, status: 'Pending', order_datetime: '2026-11-06 11:22' },
  { order_id: 2040, user_id: 2, order_type: 'Take-out', total: 205, status: 'Pending', order_datetime: '2026-11-06 11:27' }
];

export const orderItems = [
  { order_item_id: 1, order_id: 2021, item_id: 1, quantity: 2, unit_price: 85 },
  { order_item_id: 2, order_id: 2021, item_id: 4, quantity: 2, unit_price: 30 },
  { order_item_id: 3, order_id: 2021, item_id: 10, quantity: 1, unit_price: 65 },

  { order_item_id: 4, order_id: 2022, item_id: 1, quantity: 2, unit_price: 85 },
  { order_item_id: 5, order_id: 2022, item_id: 4, quantity: 1, unit_price: 30 },

  { order_item_id: 6, order_id: 2023, item_id: 2, quantity: 2, unit_price: 95 },
  { order_item_id: 7, order_id: 2023, item_id: 3, quantity: 1, unit_price: 90 },
  { order_item_id: 8, order_id: 2023, item_id: 4, quantity: 2, unit_price: 30 },
  { order_item_id: 9, order_id: 2023, item_id: 11, quantity: 1, unit_price: 45 },

  { order_item_id: 10, order_id: 2024, item_id: 1, quantity: 1, unit_price: 85 },
  { order_item_id: 11, order_id: 2024, item_id: 6, quantity: 1, unit_price: 85 },
  { order_item_id: 12, order_id: 2024, item_id: 7, quantity: 1, unit_price: 75 },

  { order_item_id: 13, order_id: 2025, item_id: 1, quantity: 2, unit_price: 85 },

  { order_item_id: 14, order_id: 2026, item_id: 3, quantity: 2, unit_price: 90 },
  { order_item_id: 15, order_id: 2026, item_id: 4, quantity: 2, unit_price: 30 },
  { order_item_id: 16, order_id: 2026, item_id: 11, quantity: 2, unit_price: 45 },

  { order_item_id: 17, order_id: 2027, item_id: 1, quantity: 2, unit_price: 85 },
  { order_item_id: 18, order_id: 2027, item_id: 4, quantity: 2, unit_price: 30 },

  { order_item_id: 19, order_id: 2028, item_id: 2, quantity: 2, unit_price: 95 },

  { order_item_id: 20, order_id: 2029, item_id: 1, quantity: 2, unit_price: 85 },
  { order_item_id: 21, order_id: 2029, item_id: 2, quantity: 1, unit_price: 95 },
  { order_item_id: 22, order_id: 2029, item_id: 11, quantity: 1, unit_price: 45 },

  { order_item_id: 23, order_id: 2030, item_id: 3, quantity: 2, unit_price: 90 },
  { order_item_id: 24, order_id: 2030, item_id: 2, quantity: 1, unit_price: 95 },

  { order_item_id: 25, order_id: 2031, item_id: 1, quantity: 1, unit_price: 85 },
  { order_item_id: 26, order_id: 2031, item_id: 4, quantity: 2, unit_price: 30 },

  { order_item_id: 27, order_id: 2032, item_id: 2, quantity: 2, unit_price: 95 },
  { order_item_id: 28, order_id: 2032, item_id: 7, quantity: 1, unit_price: 75 },
  { order_item_id: 29, order_id: 2032, item_id: 4, quantity: 2, unit_price: 30 },
  { order_item_id: 30, order_id: 2032, item_id: 4, quantity: 1, unit_price: 40 },

  { order_item_id: 31, order_id: 2033, item_id: 6, quantity: 2, unit_price: 85 },
  { order_item_id: 32, order_id: 2033, item_id: 4, quantity: 1, unit_price: 35 },
  { order_item_id: 33, order_id: 2033, item_id: 11, quantity: 1, unit_price: 45 },

  { order_item_id: 34, order_id: 2034, item_id: 3, quantity: 2, unit_price: 90 },
  { order_item_id: 35, order_id: 2034, item_id: 4, quantity: 1, unit_price: 30 },

  { order_item_id: 36, order_id: 2035, item_id: 1, quantity: 2, unit_price: 85 },
  { order_item_id: 37, order_id: 2035, item_id: 6, quantity: 2, unit_price: 85 },

  { order_item_id: 38, order_id: 2036, item_id: 5, quantity: 1, unit_price: 92 },
  { order_item_id: 39, order_id: 2036, item_id: 3, quantity: 1, unit_price: 90 },

  { order_item_id: 40, order_id: 2037, item_id: 2, quantity: 2, unit_price: 95 },
  { order_item_id: 41, order_id: 2037, item_id: 10, quantity: 1, unit_price: 70 },

  { order_item_id: 42, order_id: 2038, item_id: 1, quantity: 2, unit_price: 85 },
  { order_item_id: 43, order_id: 2038, item_id: 4, quantity: 1, unit_price: 30 },
  { order_item_id: 44, order_id: 2038, item_id: 11, quantity: 2, unit_price: 45 },

  { order_item_id: 45, order_id: 2039, item_id: 3, quantity: 2, unit_price: 90 },
  { order_item_id: 46, order_id: 2039, item_id: 4, quantity: 2, unit_price: 30 },

  { order_item_id: 47, order_id: 2040, item_id: 1, quantity: 1, unit_price: 85 },
  { order_item_id: 48, order_id: 2040, item_id: 7, quantity: 1, unit_price: 75 },
  { order_item_id: 49, order_id: 2040, item_id: 11, quantity: 1, unit_price: 45 }
];

export const payments = [
  { payment_id: 1, order_id: 2021, amount: 295, payment_method: 'Cash', payment_date: '2026-11-05' },
  { payment_id: 2, order_id: 2022, amount: 200, payment_method: 'GCash', payment_date: '2026-11-05' },
  { payment_id: 3, order_id: 2023, amount: 385, payment_method: 'Card', payment_date: '2026-11-05' },
  { payment_id: 4, order_id: 2024, amount: 245, payment_method: 'Cash', payment_date: '2026-11-05' },
  { payment_id: 5, order_id: 2026, amount: 330, payment_method: 'GCash', payment_date: '2026-11-05' },
  { payment_id: 6, order_id: 2027, amount: 230, payment_method: 'Cash', payment_date: '2026-11-06' },
  { payment_id: 7, order_id: 2028, amount: 190, payment_method: 'Cash', payment_date: '2026-11-06' },
  { payment_id: 8, order_id: 2029, amount: 310, payment_method: 'GCash', payment_date: '2026-11-06' },
  { payment_id: 9, order_id: 2030, amount: 275, payment_method: 'Cash', payment_date: '2026-11-06' },
  { payment_id: 10, order_id: 2031, amount: 145, payment_method: 'Cash', payment_date: '2026-11-06' },
  { payment_id: 11, order_id: 2032, amount: 365, payment_method: 'Card', payment_date: '2026-11-06' },
  { payment_id: 12, order_id: 2033, amount: 250, payment_method: 'GCash', payment_date: '2026-11-06' },
  { payment_id: 13, order_id: 2034, amount: 210, payment_method: 'Cash', payment_date: '2026-11-06' },
  { payment_id: 14, order_id: 2035, amount: 340, payment_method: 'Cash', payment_date: '2026-11-06' },
  { payment_id: 15, order_id: 2036, amount: 182, payment_method: 'GCash', payment_date: '2026-11-06' },
  { payment_id: 16, order_id: 2037, amount: 260, payment_method: 'Cash', payment_date: '2026-11-06' },
  { payment_id: 17, order_id: 2038, amount: 290, payment_method: 'Card', payment_date: '2026-11-06' },
  { payment_id: 18, order_id: 2039, amount: 240, payment_method: 'Cash', payment_date: '2026-11-06' },
  { payment_id: 19, order_id: 2040, amount: 205, payment_method: 'GCash', payment_date: '2026-11-06' }
];
