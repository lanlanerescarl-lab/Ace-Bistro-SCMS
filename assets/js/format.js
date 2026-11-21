// Currency, quantity, and UTC date formatters (never uses local Date getters on YYYY-MM-DD strings).
// Imports: none.
// Exports: formatPeso, formatNumber, formatStock, formatUnitQty, parseUtcYmd, toUtcYmd, addDays, diffDays, formatDate, formatShortDate, formatLongDate, formatDayAria.

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WHOLE_UNITS = new Set(['pcs', 'tray', 'trays', 'pack', 'packs', 'btl', 'can', 'cans', 'box']);

export function formatNumber(value, decimals = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  return num.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

export function formatPeso(value, decimals = 0) {
  const num = Number(value);
  const safe = Number.isFinite(num) ? num : 0;
  if (safe < 0) return `-₱${formatNumber(Math.abs(safe), decimals)}`;
  return `₱${formatNumber(safe, decimals)}`;
}

export function formatStock(value, unit = '') {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  if (WHOLE_UNITS.has(String(unit).toLowerCase())) {
    return formatNumber(Math.round(num), 0);
  }
  return formatNumber(num, 1);
}

export function formatUnitQty(value, unit = '') {
  const num = Number(value);
  if (!Number.isFinite(num)) return unit ? `0 ${unit}` : '0';
  const isWhole = Math.abs(num - Math.round(num)) < 1e-6;
  const isOneDec = Math.abs(num * 10 - Math.round(num * 10)) < 1e-6;
  const decimals = isWhole ? 0 : isOneDec ? 1 : 2;
  const text = formatNumber(isWhole ? Math.round(num) : num, decimals);
  if (!unit) return text;
  if (unit === 'tray' && num > 1) return `${text} trays`;
  return `${text} ${unit}`;
}

export function parseUtcYmd(ymd) {
  if (typeof ymd !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return dt;
}

export function toUtcYmd(dt) {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(ymd, deltaDays) {
  const dt = parseUtcYmd(ymd);
  if (!dt) return '';
  dt.setUTCDate(dt.getUTCDate() + Number(deltaDays || 0));
  return toUtcYmd(dt);
}

export function diffDays(fromYmd, toYmd) {
  const a = parseUtcYmd(fromYmd);
  const b = parseUtcYmd(toYmd);
  if (!a || !b) return NaN;
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function formatDate(ymd) {
  const dt = parseUtcYmd(ymd);
  if (!dt) return '—';
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const m = MONTHS_SHORT[dt.getUTCMonth()];
  const y = dt.getUTCFullYear();
  return `${d} ${m} ${y}`;
}

export function formatShortDate(ymd) {
  const dt = parseUtcYmd(ymd);
  if (!dt) return '—';
  return `${dt.getUTCDate()} ${MONTHS_SHORT[dt.getUTCMonth()]}`;
}

export function formatLongDate(ymd) {
  const dt = parseUtcYmd(ymd);
  if (!dt) return '—';
  const dayName = DAYS_LONG[dt.getUTCDay()];
  const d = dt.getUTCDate();
  const monthName = MONTHS_LONG[dt.getUTCMonth()];
  const y = dt.getUTCFullYear();
  return `${dayName}, ${d} ${monthName} ${y}`;
}

export function formatDayAria(ymd) {
  const dt = parseUtcYmd(ymd);
  if (!dt) return '';
  const dayName = DAYS_SHORT[dt.getUTCDay()];
  return `${dayName} ${dt.getUTCDate()} ${MONTHS_SHORT[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
}
