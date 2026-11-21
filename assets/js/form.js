// Form submission handling: client-side validity checks, submit guard, api.send() integration, and result banners.
// Imports: send from ./api.js; el, icon, clear from ./dom.js; createSubmitGuard from ./throttle.js.
// Exports: wireForm, showFormMessage, clearFieldErrors.

import { send } from './api.js';
import { clear, el, icon } from './dom.js';
import { createSubmitGuard } from './throttle.js';

export function clearFieldErrors(formEl) {
  if (!formEl) return;
  for (const errNode of formEl.querySelectorAll('[data-field-error]')) {
    errNode.remove();
  }
  for (const input of formEl.querySelectorAll('[aria-invalid="true"]')) {
    input.removeAttribute('aria-invalid');
  }
}

export function setFieldError(field, message) {
  if (!field || !field.parentElement) return;
  field.setAttribute('aria-invalid', 'true');
  const errId = `${field.id || field.name || 'field'}-error`;
  let errEl = field.parentElement.querySelector(`[data-field-error="${errId}"]`);
  if (!errEl) {
    errEl = el('p', {
      id: errId,
      class: 'mt-1 text-xs font-medium text-red-700',
      dataset: { fieldError: errId }
    });
    field.parentElement.appendChild(errEl);
  }
  errEl.textContent = message;
}

export function validateFormFields(formEl) {
  clearFieldErrors(formEl);
  if (formEl.checkValidity()) return true;
  const invalids = Array.from(formEl.querySelectorAll(':invalid'));
  for (const field of invalids) {
    const label = formEl.querySelector(`label[for="${field.id}"]`);
    const nameText = label ? label.textContent.replace('*', '').trim() : (field.name || 'This field');
    let msg = `${nameText} is required or invalid.`;
    if (field.validity.valueMissing) {
      msg = `${nameText} is required.`;
    } else if (field.validity.patternMismatch || field.validity.typeMismatch) {
      msg = `Please enter a valid ${nameText.toLowerCase()}.`;
    } else if (field.validity.rangeUnderflow || field.validity.rangeOverflow) {
      msg = `${nameText} is outside the allowed range.`;
    }
    setFieldError(field, msg);
  }
  if (invalids[0] && typeof invalids[0].focus === 'function') {
    invalids[0].focus();
  }
  return false;
}

export function showFormMessage(container, text, kind = 'info') {
  if (!container) return;
  clear(container);
  container.classList.remove('hidden');
  const styles = {
    info: { box: 'rounded-lg border border-green-200 bg-green-50 p-3 text-xs text-green-900', ic: 'check-circle' },
    error: { box: 'rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800', ic: 'alert-circle' },
    warn: { box: 'rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900', ic: 'alert-triangle' }
  };
  const cfg = styles[kind] || styles.info;
  container.appendChild(
    el(
      'div',
      { class: `${cfg.box} flex items-center gap-2`, role: kind === 'error' ? 'alert' : 'status' },
      icon(cfg.ic, 'size-4 shrink-0'),
      el('span', { class: 'font-medium', text })
    )
  );
}

export function wireForm(
  formEl,
  {
    resource = 'records',
    method = 'POST',
    messageSelector = '[data-form-result]',
    buildBody = null,
    onSuccess = null
  } = {}
) {
  if (!formEl) return;
  const guard = createSubmitGuard();
  const submitBtn = formEl.querySelector('[type="submit"]');
  const msgBox = typeof messageSelector === 'string'
    ? formEl.querySelector(messageSelector) || document.querySelector(messageSelector)
    : messageSelector;

  formEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!guard.tryAcquire()) return;

    if (!validateFormFields(formEl)) {
      guard.release();
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    try {
      const formData = new FormData(formEl);
      const body = typeof buildBody === 'function'
        ? buildBody(formData, formEl)
        : Object.fromEntries(formData.entries());

      const res = await send(resource, method, body);
      const notice = res.saved === false
        ? 'Prototype: nothing was saved'
        : 'Changes saved.';
      showFormMessage(msgBox, notice, 'info');
      if (typeof onSuccess === 'function') {
        onSuccess(res, body, formEl);
      }
    } catch (err) {
      if (err && err.code === 'VALIDATION_ERROR' && err.fields) {
        for (const [fName, fMsg] of Object.entries(err.fields)) {
          const input = formEl.elements.namedItem(fName);
          if (input) setFieldError(input, String(fMsg));
        }
        showFormMessage(msgBox, 'Please correct the highlighted fields.', 'error');
      } else if (err && (err.status === 429 || err.code === 'RATE_LIMITED')) {
        showFormMessage(
          msgBox,
          `Too many requests. Please wait ${err.waitSeconds || 10} seconds before trying again.`,
          'warn'
        );
      } else {
        showFormMessage(msgBox, 'Request could not be completed. Please try again.', 'error');
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      guard.release();
    }
  });
}
