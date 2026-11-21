// Safe DOM construction helpers: builds HTML and SVG elements using createElement and textContent only.
// Imports: none.
// Exports: el, svgEl, icon, badge, bar, clear.

const SVG_NS = 'http://www.w3.org/2000/svg';
const BOOLEAN_ATTRS = new Set(['disabled', 'required', 'checked', 'selected', 'hidden', 'readonly', 'multiple']);

function appendChildren(node, children) {
  for (const child of children) {
    if (Array.isArray(child)) {
      appendChildren(node, child);
    } else if (child !== null && child !== undefined && child !== false) {
      if (typeof child === 'string' || typeof child === 'number') {
        node.appendChild(document.createTextNode(String(child)));
      } else {
        node.appendChild(child);
      }
    }
  }
}

export function el(tag, attrs = null, ...children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [key, val] of Object.entries(attrs)) {
      if (val === null || val === undefined || val === false) continue;
      if (key === 'class' || key === 'className') {
        node.className = String(val);
      } else if (key === 'text') {
        node.textContent = String(val);
      } else if (key === 'dataset' && typeof val === 'object') {
        for (const [dKey, dVal] of Object.entries(val)) {
          if (dVal !== undefined && dVal !== null) node.dataset[dKey] = String(dVal);
        }
      } else if (BOOLEAN_ATTRS.has(key)) {
        if (val) node.setAttribute(key, '');
      } else {
        node.setAttribute(key, String(val));
      }
    }
  }
  appendChildren(node, children);
  return node;
}

export function svgEl(tag, attrs = null, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    for (const [key, val] of Object.entries(attrs)) {
      if (val === null || val === undefined || val === false) continue;
      node.setAttribute(key === 'className' ? 'class' : key, String(val));
    }
  }
  appendChildren(node, children);
  return node;
}

export function icon(name, sizeClass = 'size-5') {
  return svgEl(
    'svg',
    { class: `${sizeClass} shrink-0`, 'aria-hidden': 'true' },
    svgEl('use', { href: `../assets/icons.svg#i-${name}` })
  );
}

const BADGE_STYLES = {
  'Out of Stock': { pill: 'badge bg-red-100 text-red-900', dot: 'size-1.5 rounded-full bg-red-800' },
  'Critical': { pill: 'badge bg-red-50 text-red-700', dot: 'size-1.5 rounded-full bg-red-600' },
  'Low Stock': { pill: 'badge bg-amber-50 text-amber-800', dot: 'size-1.5 rounded-full bg-amber-600' },
  'Near-Expiry': { pill: 'badge bg-orange-50 text-orange-800', dot: 'size-1.5 rounded-full bg-orange-600' },
  'In Stock': { pill: 'badge bg-green-50 text-green-800', dot: 'size-1.5 rounded-full bg-green-600' },
  'Awaiting Delivery': { pill: 'badge bg-amber-50 text-amber-800', dot: 'size-1.5 rounded-full bg-amber-600' },
  'Pending': { pill: 'badge bg-amber-50 text-amber-800', dot: 'size-1.5 rounded-full bg-amber-600' },
  'Ordered': { pill: 'badge bg-green-50 text-green-800', dot: 'size-1.5 rounded-full bg-green-600' },
  'Received': { pill: 'badge bg-green-50 text-green-800', dot: 'size-1.5 rounded-full bg-green-600' },
  'Completed': { pill: 'badge bg-green-50 text-green-800', dot: 'size-1.5 rounded-full bg-green-600' },
  'Active': { pill: 'badge bg-green-50 text-green-800', dot: 'size-1.5 rounded-full bg-green-600' },
  'Available': { pill: 'badge bg-green-50 text-green-800', dot: 'size-1.5 rounded-full bg-green-600' },
  'Cancelled': { pill: 'badge bg-red-50 text-red-700', dot: 'size-1.5 rounded-full bg-red-600' },
  'Draft': { pill: 'badge bg-slate-100 text-slate-700', dot: 'size-1.5 rounded-full bg-slate-500' },
  'Inactive': { pill: 'badge bg-slate-100 text-slate-700', dot: 'size-1.5 rounded-full bg-slate-500' },
  'Unavailable': { pill: 'badge bg-slate-100 text-slate-700', dot: 'size-1.5 rounded-full bg-slate-500' }
};

export function badge(status, labelOverride = null) {
  const key = String(status || '');
  const style = BADGE_STYLES[key] || {
    pill: 'badge bg-slate-100 text-slate-700',
    dot: 'size-1.5 rounded-full bg-slate-500'
  };
  return el(
    'span',
    { class: style.pill },
    el('span', { class: style.dot, 'aria-hidden': 'true' }),
    labelOverride !== null ? String(labelOverride) : key
  );
}

export function bar(pct, fillClass = 'fill-green-700', heightClass = 'h-1.5') {
  const num = Number(pct);
  const clamped = Number.isFinite(num) ? Math.max(0, Math.min(100, num)) : 0;
  return svgEl(
    'svg',
    {
      class: `${heightClass} w-full overflow-hidden rounded-full`,
      viewBox: '0 0 100 6',
      preserveAspectRatio: 'none',
      'aria-hidden': 'true'
    },
    svgEl('rect', { x: '0', y: '0', width: '100', height: '6', rx: '3', class: 'fill-slate-100' }),
    svgEl('rect', { x: '0', y: '0', width: String(clamped), height: '6', rx: '3', class: fillClass })
  );
}

export function clear(node) {
  if (node) node.replaceChildren();
}
