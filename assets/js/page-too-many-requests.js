// Page script for too-many-requests.html: validates ?wait= query parameter, runs accessible countdown, enables Retry.
// Imports: ROLE, ROLES from ./config.js; startCountdown, validateWaitParam from ./states.js.
// Exports: none.

import { ROLE, ROLES } from './config.js';
import { startCountdown, validateWaitParam } from './states.js';

const roleMeta = ROLES[ROLE] || ROLES.admin;
const homeLink = document.querySelector('#home-link');
if (homeLink) {
  homeLink.setAttribute('href', roleMeta.home);
  homeLink.textContent = `Open ${roleMeta.label} Start Page`;
}

const waitSeconds = validateWaitParam('wait', 30);
const visibleEl = document.querySelector('#wait-countdown-visible');
const statusEl = document.querySelector('#wait-countdown-sr');
const retryBtn = document.querySelector('#retry-btn');

startCountdown({
  seconds: waitSeconds,
  visibleEl,
  statusEl,
  buttonEl: retryBtn
});

if (retryBtn) {
  retryBtn.addEventListener('click', () => {
    if (retryBtn.disabled) return;
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.assign(roleMeta.home);
    }
  });
}
