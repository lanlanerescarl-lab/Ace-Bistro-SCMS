// Shared UI states (load wrapper, loading, empty, not-found, error, rate-limit panels) and query validators.
// Imports: LIMITS, ROLE, ROLES from ./config.js; clear, el, icon from ./dom.js.
// Exports: validateIdParam, validateEnumParam, validateMonthParam, validateWaitParam, startCountdown, loadingPanel, emptyPanel, notFoundPanel, errorPanel, rateLimitPanel, load.

import { LIMITS, ROLE, ROLES } from './config.js';
import { clear, el, icon } from './dom.js';

export function getSearchParams() {
  if (typeof location === 'undefined') return new URLSearchParams();
  return new URLSearchParams(location.search);
}

export function validateIdParam(key = 'id') {
  const raw = getSearchParams().get(key);
  if (!raw || !/^\d{1,10}$/.test(raw)) return null;
  return Number(raw);
}

export function validateEnumParam(key, allowedValues = []) {
  const raw = getSearchParams().get(key);
  if (!raw) return null;
  return allowedValues.includes(raw) ? raw : null;
}

export function validateMonthParam(key = 'month', minMonth = '2026-06', maxMonth = '2026-11') {
  const raw = getSearchParams().get(key);
  if (!raw || !/^\d{4}-\d{2}$/.test(raw)) return null;
  const [, mm] = raw.split('-').map(Number);
  if (mm < 1 || mm > 12) return null;
  if (minMonth && raw < minMonth) return null;
  if (maxMonth && raw > maxMonth) return null;
  return raw;
}

export function validateWaitParam(key = 'wait', defaultSec = 30) {
  const raw = getSearchParams().get(key);
  if (raw === null || raw === '') return defaultSec;
  if (!/^-?\d+$/.test(raw.trim())) return defaultSec;
  const num = Number(raw.trim());
  if (!Number.isFinite(num)) return defaultSec;
  return Math.max(LIMITS.retryAfterMinSec, Math.min(LIMITS.retryAfterMaxSec, num));
}

export function startCountdown({
  seconds,
  visibleEl,
  statusEl,
  buttonEl,
  startMessage = (s) => `Too many requests. You can try again in ${s} seconds.`,
  endMessage = 'You can try again now.',
  formatVisible = (s) => `${s}s`,
  onComplete = null
}) {
  let remaining = Math.max(
    LIMITS.retryAfterMinSec,
    Math.min(LIMITS.retryAfterMaxSec, Math.ceil(Number(seconds) || LIMITS.requestLimitWaitSec))
  );

  if (buttonEl) buttonEl.disabled = true;
  if (visibleEl) visibleEl.textContent = formatVisible(remaining);
  if (statusEl) statusEl.textContent = startMessage(remaining);

  const intervalId = setInterval(() => {
    remaining -= 1;
    if (remaining > 0) {
      if (visibleEl) visibleEl.textContent = formatVisible(remaining);
      return;
    }
    clearInterval(intervalId);
    if (visibleEl) visibleEl.textContent = formatVisible(0);
    if (statusEl) statusEl.textContent = endMessage;
    if (buttonEl) {
      buttonEl.disabled = false;
      if (typeof buttonEl.focus === 'function') buttonEl.focus();
    }
    if (typeof onComplete === 'function') onComplete();
  }, 1000);

  return () => clearInterval(intervalId);
}

export function loadingPanel(label = 'Loading data…') {
  return el(
    'div',
    { class: 'py-8 text-center text-sm text-slate-600', role: 'status', 'aria-live': 'polite' },
    label
  );
}

export function emptyPanel(message = 'No records yet.', action = null) {
  const canAct = action && (!action.roles || action.roles.includes(ROLE));
  return el(
    'div',
    { class: 'rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center' },
    el('p', { class: 'text-sm font-medium text-slate-700', text: message }),
    canAct
      ? el(
          'div',
          { class: 'mt-3' },
          el('a', { href: action.href, class: 'btn-secondary text-xs' }, action.label)
        )
      : null
  );
}

export function notFoundPanel(message = 'The requested record could not be found.', backAction = null) {
  const fallbackHref = ROLES[ROLE]?.home || 'dashboard.html';
  const href = backAction?.href || fallbackHref;
  const label = backAction?.label || 'Return to workspace';
  return el(
    'div',
    { class: 'rounded-lg border border-slate-200 bg-slate-50 p-6 text-center', role: 'status' },
    el('p', { class: 'text-base font-semibold text-slate-900', text: 'Record not found' }),
    el('p', { class: 'mt-1 text-sm text-slate-600', text: message }),
    el(
      'div',
      { class: 'mt-4' },
      el('a', { href, class: 'btn-secondary' }, label)
    )
  );
}

export function errorPanel(message = 'Could not load this section. Please try again.', onRetry = null) {
  const retryBtn = onRetry
    ? el('button', { type: 'button', class: 'btn-secondary mt-4' }, icon('refresh-cw', 'size-4'), 'Try again')
    : null;
  if (retryBtn && typeof onRetry === 'function') {
    retryBtn.addEventListener('click', () => onRetry());
  }
  return el(
    'div',
    { class: 'rounded-lg border border-red-200 bg-red-50 p-6 text-center', role: 'alert' },
    el('p', { class: 'text-base font-semibold text-red-900', text: 'Unable to load content' }),
    el('p', { class: 'mt-1 text-sm text-red-800', text: message }),
    retryBtn
  );
}

export function rateLimitPanel(waitSeconds = LIMITS.requestLimitWaitSec, onRetry = null) {
  const clamped = Math.max(
    LIMITS.retryAfterMinSec,
    Math.min(LIMITS.retryAfterMaxSec, Math.ceil(Number(waitSeconds) || LIMITS.requestLimitWaitSec))
  );
  const visibleCountdown = el('span', {
    class: 'font-bold text-amber-900',
    'aria-hidden': 'true',
    text: `${clamped}s`
  });
  const srStatus = el('p', {
    class: 'sr-only',
    role: 'status',
    'aria-live': 'polite'
  });
  const retryBtn = el(
    'button',
    { type: 'button', class: 'btn-primary mt-4', disabled: true },
    icon('refresh-cw', 'size-4'),
    'Try again'
  );

  if (typeof onRetry === 'function') {
    retryBtn.addEventListener('click', () => {
      if (!retryBtn.disabled) onRetry();
    });
  }

  startCountdown({
    seconds: clamped,
    visibleEl: visibleCountdown,
    statusEl: srStatus,
    buttonEl: retryBtn
  });

  return el(
    'div',
    { class: 'rounded-lg border border-amber-200 bg-amber-50 p-6 text-center' },
    el(
      'div',
      { class: 'mx-auto mb-2 flex size-10 items-center justify-center rounded-full bg-amber-100 text-amber-800' },
      icon('clock', 'size-5')
    ),
    el('h3', { class: 'text-base font-bold text-slate-900', text: 'Too many requests' }),
    el(
      'p',
      { class: 'mt-1 text-sm text-slate-700' },
      'Please wait before requesting this section again. Cooldown remaining: ',
      visibleCountdown
    ),
    srStatus,
    retryBtn
  );
}

const savedTemplates = new WeakMap();

export async function load(target, fn) {
  const container = typeof target === 'string' ? document.querySelector(target) : target;
  if (!container) return;

  if (!savedTemplates.has(container)) {
    savedTemplates.set(
      container,
      Array.from(container.childNodes).map((n) => n.cloneNode(true))
    );
  } else if (container.dataset.stateReplaced === 'true') {
    const clones = savedTemplates.get(container).map((n) => n.cloneNode(true));
    container.replaceChildren(...clones);
    delete container.dataset.stateReplaced;
  }

  container.setAttribute('aria-busy', 'true');
  try {
    await fn(container);
    container.removeAttribute('aria-busy');
  } catch (err) {
    container.removeAttribute('aria-busy');
    container.dataset.stateReplaced = 'true';
    clear(container);
    if (err && (err.status === 429 || err.code === 'RATE_LIMITED')) {
      container.appendChild(rateLimitPanel(err.waitSeconds, () => load(container, fn)));
    } else if (err && (err.status === 404 || err.code === 'NOT_FOUND')) {
      container.appendChild(notFoundPanel());
    } else {
      container.appendChild(
        errorPanel('Could not load this section. Please try again.', () => load(container, fn))
      );
    }
  }
}
