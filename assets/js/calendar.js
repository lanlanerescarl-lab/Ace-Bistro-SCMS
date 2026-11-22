// Windows-style 6x7 (42-cell) UTC month calendar with 12-month picker, 4-step shading, keyboard navigation, and day detail.
// Imports: getToday from ./config.js; clear, el, icon from ./dom.js; addDays, formatDayAria, formatLongDate, formatPeso, parseUtcYmd, toUtcYmd from ./format.js; validateMonthParam from ./states.js.
// Exports: buildMonthGrid, mountCalendar.

import { getToday } from './config.js';
import { clear, el, icon } from './dom.js';
import {
  addDays,
  formatDayAria,
  formatLongDate,
  formatPeso,
  parseUtcYmd,
  toUtcYmd
} from './format.js';
import { validateMonthParam } from './states.js';

const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function shiftYearMonth(ym, deltaMonths) {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + deltaMonths, 1));
  const ny = dt.getUTCFullYear();
  const nm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

export function buildMonthGrid(yearMonth, todayYmd = getToday(), dailyRows = [], field = 'sales') {
  const validYm = /^\d{4}-\d{2}$/.test(String(yearMonth || ''))
    ? String(yearMonth)
    : todayYmd.slice(0, 7);
  const [year, monthNum] = validYm.split('-').map(Number);
  const monthIdx = monthNum - 1;

  const firstOfMonth = new Date(Date.UTC(year, monthIdx, 1));
  const firstWeekday = firstOfMonth.getUTCDay(); // 0 (Sun) .. 6 (Sat) in UTC
  const gridStart = new Date(Date.UTC(year, monthIdx, 1 - firstWeekday));

  const byDate = new Map();
  let maxVal = 0;
  for (const r of dailyRows) {
    if (!r || !r.date) continue;
    byDate.set(r.date, r);
    const v = Number(r[field]) || 0;
    if (v > maxVal) maxVal = v;
  }

  const cells = [];
  for (let i = 0; i < 42; i += 1) {
    const dt = new Date(gridStart.getTime() + i * 86400000);
    const ymd = toUtcYmd(dt);
    const inMonth = dt.getUTCFullYear() === year && dt.getUTCMonth() === monthIdx;
    const row = byDate.get(ymd) || null;
    const hasData = Boolean(row);
    const val = hasData ? Number(row[field]) || 0 : 0;

    let shade = 0;
    if (hasData && val > 0 && maxVal > 0) {
      const ratio = val / maxVal;
      if (ratio >= 0.75) shade = 3;
      else if (ratio >= 0.4) shade = 2;
      else shade = 1;
    }

    cells.push({
      index: i,
      ymd,
      yearMonth: ymd.slice(0, 7),
      day: dt.getUTCDate(),
      weekday: dt.getUTCDay(),
      weekdayLabel: WEEKDAYS[dt.getUTCDay()],
      inMonth,
      isToday: ymd === todayYmd,
      hasData,
      value: val,
      shade,
      row
    });
  }

  return {
    yearMonth: validYm,
    year,
    monthIndex: monthIdx,
    monthLabel: `${MONTHS_FULL[monthIdx]} ${year}`,
    cells
  };
}

const SHADE_CLASSES = [
  'bg-slate-50 text-slate-800 hover:bg-slate-100',
  'bg-green-50 text-green-900 hover:bg-green-100',
  'bg-green-100 text-green-900 hover:bg-green-200',
  'bg-green-200 text-green-950 font-semibold hover:bg-green-300'
];

export function mountCalendar(
  rootOrSelector,
  {
    daily = [],
    field = 'sales',
    label = 'Sales',
    format = (v) => formatPeso(v),
    initialMonth = null
  } = {}
) {
  const root = typeof rootOrSelector === 'string'
    ? document.querySelector(rootOrSelector)
    : rootOrSelector;
  if (!root) return;
  clear(root);

  const today = getToday();
  const dates = daily.map((d) => d.date).filter(Boolean).sort();
  const minMonth = dates.length > 0 ? dates[0].slice(0, 7) : today.slice(0, 7);
  const maxMonth = dates.length > 0 ? dates[dates.length - 1].slice(0, 7) : today.slice(0, 7);

  const urlMonth = validateMonthParam('month', minMonth, maxMonth);
  let activeMonth = initialMonth || urlMonth || today.slice(0, 7);
  let selectedYmd = dates.includes(today) ? today : (dates[dates.length - 1] || today);
  let pickerOpen = false;

  const headerMonthBtn = el('button', {
    type: 'button',
    class: 'inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm font-bold text-slate-900 hover:bg-slate-100 cursor-pointer',
    'aria-expanded': 'false'
  });

  const prevBtn = el(
    'button',
    {
      type: 'button',
      class: 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer',
      'aria-label': 'Previous month'
    },
    icon('chevron-up', 'size-4')
  );

  const nextBtn = el(
    'button',
    {
      type: 'button',
      class: 'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer',
      'aria-label': 'Next month'
    },
    icon('chevron-down', 'size-4')
  );

  const pickerBox = el('div', {
    class: 'hidden mt-2 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5',
    role: 'group',
    'aria-label': 'Choose month'
  });

  const weekdayRow = el(
    'div',
    { class: 'mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-600' },
    WEEKDAYS.map((w) => el('span', { text: w }))
  );

  const gridBox = el('div', {
    class: 'mt-1.5 grid grid-cols-7 gap-1',
    role: 'group',
    'aria-label': `${label} monthly calendar`
  });

  const detailBox = el('div', {
    class: 'mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700',
    'aria-live': 'polite'
  });

  function renderDetail(grid) {
    clear(detailBox);
    if (daily.length === 0) {
      detailBox.appendChild(el('p', { class: 'font-medium text-slate-600', text: 'No data yet' }));
      return;
    }
    const cell = grid.cells.find((c) => c.ymd === selectedYmd) ||
      grid.cells.find((c) => c.hasData && c.inMonth) ||
      null;
    const row = daily.find((d) => d.date === selectedYmd) || (cell ? cell.row : null);
    if (!row) {
      detailBox.appendChild(
        el('p', { class: 'font-medium text-slate-600', text: `${formatLongDate(selectedYmd)}: No data recorded.` })
      );
      return;
    }
    const extraSales = field === 'sales' && Number(row.orders) > 0
      ? ` • ${row.orders} orders (Avg ${formatPeso(Math.round(row.sales / row.orders))}/order)`
      : '';
    detailBox.append(
      el('p', { class: 'font-semibold text-slate-900', text: formatLongDate(row.date) }),
      el('p', { class: 'mt-0.5 text-slate-700', text: `${label}: ${format(row[field])}${extraSales}` })
    );
  }

  function renderMonthPicker(year) {
    clear(pickerBox);
    MONTHS_SHORT.forEach((mLabel, idx) => {
      const ym = `${year}-${String(idx + 1).padStart(2, '0')}`;
      const isCurrent = ym === activeMonth;
      const btn = el(
        'button',
        {
          type: 'button',
          class: isCurrent
            ? 'min-h-11 rounded-lg bg-brand px-2 py-1.5 text-xs font-bold text-white cursor-pointer'
            : 'min-h-11 rounded-lg bg-white px-2 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 cursor-pointer'
        },
        `${mLabel} ${year}`
      );
      btn.addEventListener('click', () => {
        activeMonth = ym;
        pickerOpen = false;
        pickerBox.classList.add('hidden');
        headerMonthBtn.setAttribute('aria-expanded', 'false');
        renderGrid();
      });
      pickerBox.appendChild(btn);
    });
  }

  function renderGrid(focusYmd = null) {
    const grid = buildMonthGrid(activeMonth, today, daily, field);
    clear(headerMonthBtn);
    headerMonthBtn.append(
      icon('calendar', 'size-4 text-brand'),
      el('span', { text: grid.monthLabel })
    );
    renderMonthPicker(grid.year);

    clear(gridBox);
    let btnToFocus = null;
    const focusTargetYmd =
      focusYmd ||
      (grid.cells.some((c) => c.ymd === selectedYmd) ? selectedYmd : `${activeMonth}-01`);

    for (const cell of grid.cells) {
      const isSelected = cell.ymd === selectedYmd;
      const isTabStop = cell.ymd === focusTargetYmd;
      const ariaText = cell.hasData
        ? `${formatDayAria(cell.ymd)}, ${format(cell.value)}`
        : `${formatDayAria(cell.ymd)}, no data`;

      let cellClasses =
        'relative flex min-h-11 flex-col items-center justify-center rounded-lg p-1 text-xs transition-colors ';
      if (!cell.hasData) {
        cellClasses += 'border border-dashed border-slate-200 bg-slate-50 text-slate-600 cursor-not-allowed';
      } else if (!cell.inMonth) {
        cellClasses += 'bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer';
      } else {
        cellClasses += `${SHADE_CLASSES[cell.shade]} cursor-pointer`;
      }
      if (isSelected) {
        cellClasses += ' ring-2 ring-brand ring-offset-1';
      }

      const dayNumberNode = cell.isToday
        ? el('span', {
            class: 'inline-flex size-6 items-center justify-center rounded-full bg-brand text-xs font-bold text-white',
            text: String(cell.day)
          })
        : el('span', { text: String(cell.day) });

      const btn = el(
        'button',
        {
          type: 'button',
          tabindex: isTabStop ? '0' : '-1',
          disabled: !cell.hasData,
          'aria-label': ariaText,
          'aria-pressed': isSelected ? 'true' : 'false',
          dataset: { ymd: cell.ymd },
          class: cellClasses
        },
        dayNumberNode
      );

      btn.addEventListener('click', () => {
        if (!cell.hasData) return;
        selectedYmd = cell.ymd;
        if (!cell.inMonth) {
          activeMonth = cell.yearMonth;
        }
        renderGrid(cell.ymd);
      });

      btn.addEventListener('keydown', (e) => {
        let nextYmd = null;
        if (e.key === 'ArrowRight') nextYmd = addDays(cell.ymd, 1);
        else if (e.key === 'ArrowLeft') nextYmd = addDays(cell.ymd, -1);
        else if (e.key === 'ArrowDown') nextYmd = addDays(cell.ymd, 7);
        else if (e.key === 'ArrowUp') nextYmd = addDays(cell.ymd, -7);
        else if (e.key === 'PageUp') {
          e.preventDefault();
          activeMonth = shiftYearMonth(activeMonth, -1);
          renderGrid(`${activeMonth}-01`);
          return;
        } else if (e.key === 'PageDown') {
          e.preventDefault();
          activeMonth = shiftYearMonth(activeMonth, 1);
          renderGrid(`${activeMonth}-01`);
          return;
        }

        if (nextYmd) {
          e.preventDefault();
          selectedYmd = nextYmd;
          activeMonth = nextYmd.slice(0, 7);
          renderGrid(nextYmd);
        }
      });

      if (cell.ymd === focusTargetYmd) {
        btnToFocus = btn;
      }
      gridBox.appendChild(btn);
    }

    renderDetail(grid);
    if (focusYmd && btnToFocus && typeof btnToFocus.focus === 'function') {
      btnToFocus.focus();
    }
  }

  headerMonthBtn.addEventListener('click', () => {
    pickerOpen = !pickerOpen;
    headerMonthBtn.setAttribute('aria-expanded', pickerOpen ? 'true' : 'false');
    if (pickerOpen) pickerBox.classList.remove('hidden');
    else pickerBox.classList.add('hidden');
  });

  prevBtn.addEventListener('click', () => {
    activeMonth = shiftYearMonth(activeMonth, -1);
    renderGrid();
  });

  nextBtn.addEventListener('click', () => {
    activeMonth = shiftYearMonth(activeMonth, 1);
    renderGrid();
  });

  root.append(
    el(
      'div',
      { class: 'rounded-xl border border-slate-200 bg-white p-3.5' },
      el(
        'div',
        { class: 'flex items-center justify-between' },
        headerMonthBtn,
        el('div', { class: 'flex items-center gap-1' }, prevBtn, nextBtn)
      ),
      pickerBox,
      weekdayRow,
      gridBox,
      detailBox
    )
  );

  renderGrid();
}
