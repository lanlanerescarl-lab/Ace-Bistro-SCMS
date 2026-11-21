// SVG line and bar charts with shared CSSOM-positioned tooltip (mouse, tap, keyboard) and sr-only data tables.
// Imports: clear, el, svgEl from ./dom.js; formatPeso from ./format.js.
// Exports: renderLineChart, renderBarChart.

import { clear, el, svgEl } from './dom.js';
import { formatPeso } from './format.js';

let tooltipEl = null;
let chartSeq = 0;

function ensureTooltip() {
  if (tooltipEl && document.body.contains(tooltipEl)) return tooltipEl;
  tooltipEl = el('div', {
    id: 'chart-shared-tooltip',
    role: 'tooltip',
    class: 'fixed z-50 hidden pointer-events-none rounded-lg border border-slate-200 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white shadow-md'
  });
  document.body.appendChild(tooltipEl);
  return tooltipEl;
}

function showTooltipAt(anchorRect, label, formattedValue) {
  const tip = ensureTooltip();
  tip.textContent = `${label}: ${formattedValue}`;
  tip.classList.remove('hidden');
  const left = Math.max(8, Math.min(window.innerWidth - 180, anchorRect.left + anchorRect.width / 2 - 60));
  const top = Math.max(8, anchorRect.top - 36);
  // Only place in JS where CSSOM style is set (allowed by CSP and plan C5/D3).
  tip.style.left = `${Math.round(left)}px`;
  tip.style.top = `${Math.round(top)}px`;
}

function hideTooltip() {
  if (tooltipEl) tooltipEl.classList.add('hidden');
}

function buildSrTable(tableId, captionText, labelHeader, valueHeader, points, formatValue) {
  const tbody = el('tbody');
  for (const pt of points) {
    tbody.appendChild(
      el(
        'tr',
        null,
        el('th', { scope: 'row', text: String(pt.label) }),
        el('td', { text: formatValue(pt.value) })
      )
    );
  }
  return el(
    'table',
    { id: tableId, class: 'sr-only block left-0 top-0' },
    el('caption', { text: captionText }),
    el(
      'thead',
      null,
      el('tr', null, el('th', { scope: 'col', text: labelHeader }), el('th', { scope: 'col', text: valueHeader }))
    ),
    tbody
  );
}

function attachChartKeyboardAndPointer(wrapper, hitNodes, points, formatValue) {
  let activeIdx = Math.max(0, points.length - 1);

  function highlightPoint(idx, showTip = true) {
    activeIdx = idx;
    hitNodes.forEach((node, i) => {
      if (i === idx) {
        node.setAttribute('stroke-width', '3');
      } else {
        node.setAttribute('stroke-width', node.dataset.baseStroke || '0');
      }
    });
    if (showTip && hitNodes[idx]) {
      const rect = hitNodes[idx].getBoundingClientRect();
      showTooltipAt(rect, points[idx].tooltipLabel || points[idx].label, formatValue(points[idx].value));
    }
  }

  hitNodes.forEach((node, idx) => {
    node.addEventListener('mouseenter', () => highlightPoint(idx, true));
    node.addEventListener('mouseleave', () => hideTooltip());
    node.addEventListener('click', (e) => {
      e.stopPropagation();
      highlightPoint(idx, true);
    });
  });

  wrapper.addEventListener('focus', () => {
    if (points.length > 0) highlightPoint(activeIdx, true);
  });
  wrapper.addEventListener('blur', () => hideTooltip());
  wrapper.addEventListener('keydown', (e) => {
    if (points.length === 0) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      highlightPoint((activeIdx + 1) % points.length, true);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      highlightPoint((activeIdx - 1 + points.length) % points.length, true);
    } else if (e.key === 'Escape') {
      hideTooltip();
    }
  });
}

export function renderLineChart(
  container,
  points = [],
  {
    ariaLabel = 'Line chart',
    labelHeader = 'Period',
    valueHeader = 'Amount',
    formatValue = (v) => formatPeso(v),
    formatYAxis = null,
    yMaxOverride = null
  } = {}
) {
  const root = typeof container === 'string' ? document.querySelector(container) : container;
  if (!root) return;
  root.classList.add('relative');
  clear(root);

  chartSeq += 1;
  const tableId = `chart-sr-table-${chartSeq}`;

  if (!Array.isArray(points) || points.length === 0) {
    root.append(
      el(
        'div',
        { class: 'flex h-48 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-600' },
        'No data yet'
      ),
      buildSrTable(tableId, ariaLabel, labelHeader, valueHeader, [], formatValue)
    );
    return;
  }

  const rawMax = Math.max(...points.map((p) => Number(p.value) || 0), 1);
  const yMax = yMaxOverride || Math.ceil(rawMax / 5000) * 5000;
  const yTickFmt = formatYAxis || ((v) => (v === 0 ? formatPeso(0) : `₱${Math.round(v / 1000)}k`));

  const width = 620;
  const height = 210;
  const padLeft = 46;
  const padRight = 24;
  const padTop = 24;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'w-full h-52 select-none overflow-visible',
    'aria-hidden': 'true'
  });

  const steps = 3;
  for (let i = 0; i <= steps; i += 1) {
    const ratio = i / steps;
    const val = yMax * (1 - ratio);
    const y = Math.round(padTop + plotH * ratio);
    svg.append(
      svgEl('line', {
        x1: String(padLeft),
        y1: String(y),
        x2: String(width - padRight),
        y2: String(y),
        class: 'stroke-slate-100',
        'stroke-width': '1'
      }),
      svgEl(
        'text',
        {
          x: '2',
          y: String(y + 4),
          class: 'fill-slate-600 text-[11px]'
        },
        yTickFmt(val)
      )
    );
  }

  const coords = points.map((p, idx) => {
    const x = points.length === 1
      ? padLeft + plotW / 2
      : padLeft + (idx / (points.length - 1)) * plotW;
    const clamped = Math.max(0, Math.min(yMax, Number(p.value) || 0));
    const y = padTop + plotH - (clamped / yMax) * plotH;
    return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, pt: p };
  });

  const linePoints = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const firstX = coords[0].x;
  const lastX = coords[coords.length - 1].x;
  const baseY = padTop + plotH;
  const areaPoints = `${firstX},${baseY} ${linePoints} ${lastX},${baseY}`;

  svg.append(
    svgEl('polygon', { points: areaPoints, class: 'fill-brand/10' }),
    svgEl('polyline', {
      points: linePoints,
      fill: 'none',
      class: 'stroke-brand',
      'stroke-width': '2.25',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round'
    })
  );

  const hitNodes = [];
  coords.forEach((c, idx) => {
    const isLast = idx === coords.length - 1;
    svg.appendChild(
      svgEl(
        'text',
        {
          x: String(c.x),
          y: String(height - 8),
          'text-anchor': 'middle',
          class: 'fill-slate-600 text-[11px]'
        },
        String(c.pt.label)
      )
    );

    if (isLast) {
      svg.appendChild(
        svgEl(
          'text',
          {
            x: String(c.x - 6),
            y: String(Math.max(14, c.y - 10)),
            'text-anchor': 'end',
            class: 'fill-green-800 text-[11px] font-bold'
          },
          formatValue(c.pt.value)
        )
      );
    }

    const dot = svgEl('circle', {
      cx: String(c.x),
      cy: String(c.y),
      r: isLast ? '4' : '3.5',
      class: isLast ? 'fill-brand stroke-white cursor-pointer' : 'fill-white stroke-brand cursor-pointer',
      'stroke-width': '2'
    });
    dot.dataset.baseStroke = '2';
    svg.appendChild(dot);
    hitNodes.push(dot);
  });

  const wrapper = el(
    'div',
    {
      tabindex: '0',
      role: 'group',
      'aria-label': ariaLabel,
      'aria-describedby': tableId,
      class: 'rounded-lg focus:outline-none'
    },
    svg
  );

  attachChartKeyboardAndPointer(wrapper, hitNodes, points, formatValue);
  root.append(wrapper, buildSrTable(tableId, ariaLabel, labelHeader, valueHeader, points, formatValue));
}

export function renderBarChart(
  container,
  points = [],
  {
    ariaLabel = 'Bar chart',
    labelHeader = 'Period',
    valueHeader = 'Amount',
    formatValue = (v) => formatPeso(v),
    heightClass = 'h-28'
  } = {}
) {
  const root = typeof container === 'string' ? document.querySelector(container) : container;
  if (!root) return;
  root.classList.add('relative');
  clear(root);

  chartSeq += 1;
  const tableId = `chart-sr-table-${chartSeq}`;

  if (!Array.isArray(points) || points.length === 0) {
    root.append(
      el(
        'div',
        { class: 'flex h-28 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-600' },
        'No data yet'
      ),
      buildSrTable(tableId, ariaLabel, labelHeader, valueHeader, [], formatValue)
    );
    return;
  }

  const maxVal = Math.max(...points.map((p) => Number(p.value) || 0), 1);
  const maxLabelLen = Math.max(...points.map((p) => String(p.label || '').length), 1);
  const isWideLabels = maxLabelLen > 3;
  const width = isWideLabels ? 580 : 320;
  const height = isWideLabels ? 140 : 110;
  const padTop = 10;
  const padBottom = 26;
  const plotH = height - padTop - padBottom;
  const slotW = width / points.length;
  const barW = Math.min(isWideLabels ? 44 : 28, Math.max(14, Math.floor(slotW * 0.52)));

  const svg = svgEl('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: `w-full ${heightClass} select-none overflow-visible`,
    'aria-hidden': 'true'
  });

  const hitNodes = [];
  points.forEach((pt, idx) => {
    const val = Math.max(0, Number(pt.value) || 0);
    const barH = val > 0 ? Math.max(6, Math.round((val / maxVal) * plotH)) : 2;
    const x = Math.round(idx * slotW + (slotW - barW) / 2);
    const y = padTop + plotH - barH;
    const isHighlight = Boolean(pt.highlight) || idx === points.length - 1;

    const rect = svgEl('rect', {
      x: String(x),
      y: String(y),
      width: String(barW),
      height: String(barH),
      rx: '4',
      class: isHighlight
        ? 'fill-brand stroke-green-900 cursor-pointer'
        : 'fill-green-200 stroke-brand cursor-pointer',
      'stroke-width': '0'
    });
    rect.dataset.baseStroke = '0';

    const labelText = svgEl(
      'text',
      {
        x: String(Math.round(x + barW / 2)),
        y: String(height - 5),
        'text-anchor': 'middle',
        class: 'fill-slate-600 text-[11px]'
      },
      String(pt.label)
    );

    svg.append(rect, labelText);
    hitNodes.push(rect);
  });

  const wrapper = el(
    'div',
    {
      tabindex: '0',
      role: 'group',
      'aria-label': ariaLabel,
      'aria-describedby': tableId,
      class: 'rounded-lg focus:outline-none'
    },
    svg
  );

  attachChartKeyboardAndPointer(wrapper, hitNodes, points, formatValue);
  root.append(wrapper, buildSrTable(tableId, ariaLabel, labelHeader, valueHeader, points, formatValue));
}
