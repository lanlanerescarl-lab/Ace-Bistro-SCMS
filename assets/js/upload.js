// Picture upload preview helper for Menu & Recipes: validates JPEG/PNG/WebP <= 2 MB and revokes object URLs.
// Imports: LIMITS from ./config.js; clear, el, icon from ./dom.js.
// Exports: validateImageFile, wireImageUpload.

import { LIMITS } from './config.js';
import { clear, el, icon } from './dom.js';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export function validateImageFile(file) {
  if (!file) return { valid: true, error: '' };
  if (!ALLOWED_TYPES.has(file.type)) {
    return {
      valid: false,
      error: 'Only JPEG, PNG, or WebP images are accepted.'
    };
  }
  if (Number(file.size) > LIMITS.uploadMaxBytes) {
    return {
      valid: false,
      error: 'Picture file size must be 2 MB or smaller.'
    };
  }
  return { valid: true, error: '' };
}

export function wireImageUpload({ inputEl, previewEl, errorEl, statusEl }) {
  let currentUrl = null;

  function revokeCurrentUrl() {
    if (currentUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(currentUrl);
      currentUrl = null;
    }
  }

  function renderNeutralPlaceholder() {
    if (!previewEl) return;
    clear(previewEl);
    previewEl.appendChild(
      el(
        'div',
        { class: 'flex h-full w-full flex-col items-center justify-center gap-1 text-slate-600' },
        icon('utensils', 'size-6 text-green-700'),
        el('span', { class: 'text-[11px] font-medium', text: 'No picture' })
      )
    );
  }

  function showError(msg) {
    if (!errorEl) return;
    if (!msg) {
      errorEl.textContent = '';
      errorEl.classList.add('hidden');
    } else {
      errorEl.textContent = msg;
      errorEl.classList.remove('hidden');
    }
  }

  function showStatus(msg) {
    if (!statusEl) return;
    statusEl.textContent = msg || 'JPEG, PNG, or WebP up to 2 MB.';
  }

  function reset() {
    revokeCurrentUrl();
    if (inputEl) inputEl.value = '';
    showError('');
    showStatus('JPEG, PNG, or WebP up to 2 MB.');
    renderNeutralPlaceholder();
  }

  if (inputEl) {
    inputEl.addEventListener('change', () => {
      revokeCurrentUrl();
      showError('');
      const file = inputEl.files && inputEl.files[0] ? inputEl.files[0] : null;
      if (!file) {
        showStatus('JPEG, PNG, or WebP up to 2 MB.');
        renderNeutralPlaceholder();
        return;
      }

      const check = validateImageFile(file);
      if (!check.valid) {
        inputEl.value = '';
        showError(check.error);
        showStatus('JPEG, PNG, or WebP up to 2 MB.');
        renderNeutralPlaceholder();
        return;
      }

      currentUrl = URL.createObjectURL(file);
      const kb = Math.max(1, Math.round(file.size / 1024));
      showStatus(`Previewing ${file.name} (${kb} KB)`);
      if (previewEl) {
        clear(previewEl);
        previewEl.appendChild(
          el('img', {
            src: currentUrl,
            alt: `Preview of ${file.name}`,
            class: 'h-full w-full rounded-lg object-cover'
          })
        );
      }
    });
  }

  renderNeutralPlaceholder();
  return { reset, revoke: revokeCurrentUrl };
}
