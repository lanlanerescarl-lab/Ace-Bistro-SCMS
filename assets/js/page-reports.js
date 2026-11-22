// Page script for reports.html: plain renderer of reports-config.js with role check, flow calendar, snapshot "As of" label, and chart/table output.
// Imports: list from ./api.js; mountCalendar from ./calendar.js; renderBarChart, renderLineChart from ./charts.js; ROLE, getAsOfLabel from ./config.js; clear, el, icon from ./dom.js; REPORTS, REPORT_IDS, getReportsForRole from ./reports-config.js; load, validateEnumParam from ./states.js; renderRows from ./table.js.
// Exports: none.

import { list } from './api.js';
import { mountCalendar } from './calendar.js';
import { renderBarChart, renderLineChart } from './charts.js';
import { ROLE, getAsOfLabel } from './config.js';
import { clear, el, icon } from './dom.js';
import { REPORTS, REPORT_IDS, getReportsForRole } from './reports-config.js';
import { load, validateEnumParam } from './states.js';
import { renderRows } from './table.js';

const printBtn = document.querySelector('#report-print-btn');
if (printBtn) {
  printBtn.addEventListener('click', () => window.print());
}

const allowedReports = getReportsForRole(ROLE);
const requestedId = validateEnumParam('r', REPORT_IDS);
const requestedReport = requestedId ? REPORTS.find((r) => r.id === requestedId) : null;
const isForbiddenReport = Boolean(requestedReport && !requestedReport.roles.includes(ROLE));
const activeReport = isForbiddenReport
  ? null
  : (requestedReport || allowedReports[0] || null);

const countBadge = document.querySelector('#reports-available-count');
if (countBadge) countBadge.textContent = String(allowedReports.length);

const navList = document.querySelector('#reports-nav-list');
if (navList) {
  clear(navList);
  for (const rep of allowedReports) {
    const isActive = Boolean(activeReport && rep.id === activeReport.id);
    const linkAttrs = {
      href: `reports.html?r=${encodeURIComponent(rep.id)}`,
      class: isActive
        ? 'flex min-h-10 items-center justify-between rounded-lg bg-green-100 px-3 py-2 text-xs font-bold text-brand'
        : 'flex min-h-10 items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    };
    if (isActive) {
      linkAttrs['aria-current'] = 'true';
    }
    navList.appendChild(
      el(
        'li',
        null,
        el(
          'a',
          linkAttrs,
          el('span', { text: rep.title.replace(/ Report$/, '') }),
          el('span', {
            class: 'text-[10px] font-semibold uppercase text-slate-500',
            text: rep.kind === 'flow' ? 'Flow' : 'Snap'
          })
        )
      )
    );
  }
}

await load('#report-view-card', async (card) => {
  if (isForbiddenReport || !activeReport) {
    clear(card);
    card.appendChild(
      el(
        'div',
        { class: 'p-4', role: 'alert' },
        el(
          'div',
          { class: 'flex items-start gap-3' },
          el(
            'div',
            { class: 'flex size-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700' },
            icon('lock', 'size-5')
          ),
          el(
            'div',
            { class: 'space-y-2' },
            el('h2', {
              id: 'report-view-title',
              class: 'text-lg font-bold text-slate-900',
              text: 'Access denied for this report'
            }),
            el('p', {
              class: 'text-sm text-slate-700',
              text: 'Your current role does not have permission to view the requested report. Select an allowed report from the list on the left.'
            }),
            el('p', {
              class: 'rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900',
              text: 'Note: Role hiding in this front-end prototype is cosmetic only; a real server must enforce authorization.'
            })
          )
        )
      )
    );
    return;
  }

  const [
    ingredients,
    inventory,
    inventoryTransactions,
    suppliers,
    supplierItems,
    purchaseOrders,
    purchaseOrderItems,
    menuItems,
    daily,
    portionsToday
  ] = await Promise.all([
    list('ingredients'),
    list('inventory'),
    list('inventoryTransactions'),
    list('suppliers'),
    list('supplierItems'),
    list('purchaseOrders'),
    list('purchaseOrderItems'),
    list('menuItems'),
    list('daily'),
    list('portionsToday')
  ]);

  const titleEl = document.querySelector('#report-view-title');
  const subtitleEl = document.querySelector('#report-view-subtitle');
  const asOfEl = document.querySelector('#report-as-of-badge');
  const topGridEl = document.querySelector('#report-top-grid');
  const chartWrapEl = document.querySelector('#report-chart-wrap');
  const chartTitleEl = document.querySelector('#report-chart-title');
  const chartBoxEl = document.querySelector('#report-chart-box');
  const calSectionEl = document.querySelector('#report-calendar-section');
  const calBoxEl = document.querySelector('#report-calendar-box');
  const rowCountEl = document.querySelector('#report-row-count');
  const captionEl = document.querySelector('#report-table-caption');
  const theadRowEl = document.querySelector('#report-table-head');
  const tbodyEl = document.querySelector('#report-table-rows');

  if (titleEl) titleEl.textContent = activeReport.title;
  if (subtitleEl) subtitleEl.textContent = activeReport.subtitle;
  if (captionEl) captionEl.textContent = activeReport.title;
  document.title = `${activeReport.title} · Ace Bistro SCM`;

  if (activeReport.kind === 'snapshot') {
    if (asOfEl) {
      asOfEl.textContent = `As of ${getAsOfLabel()}`;
      asOfEl.classList.remove('hidden');
    }
    if (calSectionEl) calSectionEl.classList.add('hidden');
    if (topGridEl) topGridEl.className = 'grid grid-cols-1 gap-5';
    if (chartWrapEl) chartWrapEl.className = '';
  } else {
    if (asOfEl) asOfEl.classList.add('hidden');
    if (calSectionEl) calSectionEl.classList.remove('hidden');
    if (topGridEl) topGridEl.className = 'grid grid-cols-1 gap-5 xl:grid-cols-5';
    if (chartWrapEl) chartWrapEl.className = 'xl:col-span-3';
    mountCalendar(calBoxEl, {
      daily,
      field: activeReport.calendarField,
      label: activeReport.calendarLabel,
      format: activeReport.calendarFormat
    });
  }

  const built = activeReport.buildData({
    ingredients,
    inventory,
    inventoryTransactions,
    suppliers,
    supplierItems,
    purchaseOrders,
    purchaseOrderItems,
    menuItems,
    daily,
    portionsToday
  });

  if (chartTitleEl && built.chart) {
    chartTitleEl.textContent = built.chart.title;
  }

  // Data array feeding chart: built.chart.points from activeReport.buildData()
  if (built.chart && built.chart.type === 'line') {
    renderLineChart(chartBoxEl, built.chart.points, {
      ariaLabel: built.chart.title,
      labelHeader: 'Period',
      valueHeader: activeReport.title,
      formatValue: built.chart.formatValue,
      formatYAxis: built.chart.formatYAxis || null,
      yMaxOverride: built.chart.yMaxOverride || null
    });
  } else if (built.chart) {
    renderBarChart(chartBoxEl, built.chart.points, {
      ariaLabel: built.chart.title,
      labelHeader: 'Item',
      valueHeader: activeReport.title,
      formatValue: built.chart.formatValue,
      heightClass: 'h-44'
    });
  }

  if (theadRowEl) {
    clear(theadRowEl);
    for (const col of activeReport.columns) {
      theadRowEl.appendChild(el('th', { scope: 'col', text: col.header }));
    }
  }

  if (rowCountEl) {
    rowCountEl.textContent = `Showing ${built.rows.length} ${built.rows.length === 1 ? 'row' : 'rows'}`;
  }

  // Data array feeding table: built.rows from activeReport.buildData()
  renderRows(tbodyEl, built.rows, activeReport.columns, activeReport.emptyMessage);
});
