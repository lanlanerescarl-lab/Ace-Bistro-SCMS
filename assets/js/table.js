// Generic data-table tbody renderer with accessible empty-state row.
// Imports: ROLE from ./config.js; clear, el from ./dom.js.
// Exports: renderRows.

import { ROLE } from './config.js';
import { clear, el } from './dom.js';

export function renderRows(
  tbody,
  rows = [],
  columns = [],
  emptyMessage = 'No records yet.',
  emptyAction = null
) {
  if (!tbody) return;
  clear(tbody);

  const colCount = Math.max(1, columns.length);
  if (!Array.isArray(rows) || rows.length === 0) {
    const canAct = emptyAction && (!emptyAction.roles || emptyAction.roles.includes(ROLE));
    const cellContent = el(
      'div',
      { class: 'py-6 text-center' },
      el('p', { class: 'text-sm text-slate-600', text: emptyMessage }),
      canAct
        ? el(
            'div',
            { class: 'mt-2' },
            el('a', { href: emptyAction.href, class: 'inline-flex min-h-11 items-center px-3 text-xs font-semibold text-brand underline hover:text-green-800' }, emptyAction.label)
          )
        : null
    );
    tbody.appendChild(
      el('tr', null, el('td', { colspan: String(colCount) }, cellContent))
    );
    return;
  }

  rows.forEach((row, idx) => {
    const tr = el('tr', { class: 'hover:bg-slate-50/80 transition-colors' });
    for (const col of columns) {
      const renderFn = typeof col === 'function' ? col : col.cell;
      const cellClass = typeof col === 'object' && col.class ? col.class : '';
      const content = typeof renderFn === 'function' ? renderFn(row, idx) : '';
      tr.appendChild(el('td', cellClass ? { class: cellClass } : null, content));
    }
    tbody.appendChild(tr);
  });
}
