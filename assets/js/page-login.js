// Page script for login.html: handles validated ?reason= notices, 5-per-60s login lock countdown, and placeholder submit.
// Imports: ROLE, ROLES from ./config.js; clearFieldErrors, showFormMessage, validateFormFields from ./form.js; startCountdown, validateEnumParam from ./states.js; getLoginLockRemaining, recordLoginAttempt from ./throttle.js.
// Exports: none.

import { ROLE, ROLES } from './config.js';
import { clearFieldErrors, showFormMessage, validateFormFields } from './form.js';
import { startCountdown, validateEnumParam } from './states.js';
import { getLoginLockRemaining, recordLoginAttempt } from './throttle.js';

const REASON_MESSAGES = {
  expired: 'Your session has expired. Please sign in again.',
  locked: 'Too many sign-in attempts. Please wait before trying again.'
};

const roleMeta = ROLES[ROLE] || ROLES.admin;
const continueLink = document.querySelector('#login-continue-link');
const continueText = document.querySelector('#login-continue-text');
if (continueLink) continueLink.setAttribute('href', roleMeta.home);
if (continueText) continueText.textContent = `Open ${roleMeta.label} Workspace`;

const reason = validateEnumParam('reason', ['expired', 'locked']);
const reasonBox = document.querySelector('#login-reason-notice');
if (reason && reasonBox && REASON_MESSAGES[reason]) {
  reasonBox.textContent = REASON_MESSAGES[reason];
  reasonBox.classList.remove('hidden');
}

const formEl = document.querySelector('#login-form');
const submitBtn = document.querySelector('#login-submit');
const lockBox = document.querySelector('#login-lock-notice');
const lockSecondsEl = document.querySelector('#login-lock-seconds');
const lockSrEl = document.querySelector('#login-lock-sr');
const feedbackBox = document.querySelector('#login-submit-feedback');
const passwordInput = document.querySelector('#password');

let stopLockTimer = null;

function activateLockCountdown(seconds) {
  if (!lockBox || !submitBtn) return;
  if (stopLockTimer) stopLockTimer();
  clearFieldErrors(formEl);
  if (feedbackBox) feedbackBox.classList.add('hidden');
  lockBox.classList.remove('hidden');
  stopLockTimer = startCountdown({
    seconds,
    visibleEl: lockSecondsEl,
    statusEl: lockSrEl,
    buttonEl: submitBtn,
    startMessage: (s) => `Too many attempts. Try again in ${s} seconds.`,
    endMessage: 'Sign-in lock has ended. You can try again now.',
    formatVisible: (s) => String(s),
    onComplete: () => {
      lockBox.classList.add('hidden');
    }
  });
}

const initialLock = getLoginLockRemaining();
if (initialLock > 0) {
  activateLockCountdown(initialLock);
}

if (formEl) {
  formEl.addEventListener('submit', (event) => {
    event.preventDefault();

    // Never read, store, or send the password value; clear it immediately after checking validity.
    const attempt = recordLoginAttempt();
    if (attempt.locked) {
      if (passwordInput) passwordInput.value = '';
      activateLockCountdown(attempt.remainingSec);
      return;
    }

    const valid = validateFormFields(formEl);
    if (passwordInput) passwordInput.value = '';
    if (!valid) return;

    showFormMessage(
      feedbackBox,
      'Prototype: sign-in is not connected. Nothing was saved or sent.',
      'info'
    );
  });
}
