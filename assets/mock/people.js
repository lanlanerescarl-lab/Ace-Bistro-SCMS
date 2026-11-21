// Mock dataset: user accounts (7 staff members across all 5 roles, including 1 inactive account).
// Imports: none.
// Exports: userAccounts.

// EXTRA (not in the proposal ERD): is_active allows deactivating accounts instead of deleting audit history.
// Note: password_hash is never populated in the front end.
export const userAccounts = [
  { user_id: 1, name: 'Carl John Laneres', role: 'admin', username: 'carljohn', password_hash: '', created_at: '2026-06-01', is_active: true },
  { user_id: 2, name: 'Maria Elena Santos', role: 'cashier', username: 'msantos', password_hash: '', created_at: '2026-06-10', is_active: true },
  { user_id: 3, name: 'Ramon Dela Cruz', role: 'kitchen', username: 'rdelacruz', password_hash: '', created_at: '2026-06-12', is_active: true },
  { user_id: 4, name: 'Angela Reyes', role: 'inventory', username: 'areyes', password_hash: '', created_at: '2026-06-15', is_active: true },
  { user_id: 5, name: 'Mark Anthony Lim', role: 'procurement', username: 'mlim', password_hash: '', created_at: '2026-06-18', is_active: true },
  { user_id: 6, name: 'Bea Villanueva', role: 'cashier', username: 'bvillanueva', password_hash: '', created_at: '2026-07-04', is_active: true },
  { user_id: 7, name: 'Noel Mendoza', role: 'cashier', username: 'nmendoza', password_hash: '', created_at: '2026-07-20', is_active: false }
];
