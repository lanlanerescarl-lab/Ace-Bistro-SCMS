// Front-end UX throttling: debounce, form submit guard, API request limiter, login lock, and Retry-After parser.
// Imports: LIMITS from ./config.js.
// Exports: debounce, createSubmitGuard, createRequestLimiter, requestLimiter, resetRequestLimiter, parseRetryAfter, LOGIN_LOCK_KEY, getLoginLockRemaining, recordLoginAttempt, clearLoginLock.

import { LIMITS } from './config.js';

export const LOGIN_LOCK_KEY = 'ace-login-lock';

export function debounce(fn, delayMs = LIMITS.debounceMs) {
  let timerId = null;
  function debounced(...args) {
    if (timerId !== null) clearTimeout(timerId);
    timerId = setTimeout(() => {
      timerId = null;
      fn(...args);
    }, delayMs);
  }
  debounced.cancel = () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  };
  return debounced;
}

export function createSubmitGuard(gapMs = LIMITS.submitGuardMs) {
  let busy = false;
  let lastFinishedAt = 0;
  return {
    tryAcquire(nowMs = Date.now()) {
      if (busy) return false;
      if (lastFinishedAt > 0 && nowMs - lastFinishedAt < gapMs) return false;
      busy = true;
      return true;
    },
    release(nowMs = Date.now()) {
      busy = false;
      lastFinishedAt = nowMs;
    }
  };
}

export function createRequestLimiter(
  maxCount = LIMITS.requestLimitCount,
  windowMs = LIMITS.requestLimitWindowMs,
  waitSec = LIMITS.requestLimitWaitSec
) {
  let timestamps = [];
  let lockedUntilMs = 0;
  return {
    check(nowMs = Date.now()) {
      if (lockedUntilMs > nowMs) {
        const remaining = Math.max(1, Math.ceil((lockedUntilMs - nowMs) / 1000));
        return { allowed: false, waitSeconds: remaining };
      }
      timestamps = timestamps.filter((t) => nowMs - t < windowMs);
      if (timestamps.length >= maxCount) {
        lockedUntilMs = nowMs + waitSec * 1000;
        return { allowed: false, waitSeconds: waitSec };
      }
      timestamps.push(nowMs);
      return { allowed: true, waitSeconds: 0 };
    },
    reset() {
      timestamps = [];
      lockedUntilMs = 0;
    }
  };
}

export const requestLimiter = createRequestLimiter();

export function resetRequestLimiter() {
  requestLimiter.reset();
}

export function parseRetryAfter(headerValue, nowMs = Date.now()) {
  const minSec = LIMITS.retryAfterMinSec;
  const maxSec = LIMITS.retryAfterMaxSec;
  if (headerValue === null || headerValue === undefined || String(headerValue).trim() === '') {
    return LIMITS.requestLimitWaitSec;
  }
  const raw = String(headerValue).trim();
  if (/^\d+$/.test(raw)) {
    const secs = Number(raw);
    return Math.max(minSec, Math.min(maxSec, secs));
  }
  const parsedMs = Date.parse(raw);
  if (!Number.isNaN(parsedMs)) {
    const deltaSec = Math.ceil((parsedMs - nowMs) / 1000);
    return Math.max(minSec, Math.min(maxSec, deltaSec));
  }
  return LIMITS.requestLimitWaitSec;
}

// Login lock: allows up to LIMITS.loginMaxAttempts (5) inside LIMITS.loginWindowMs (60 s);
// the 6th attempt inside 60 s triggers a 30 s lock stored as ONE timestamp in sessionStorage['ace-login-lock'].
let loginAttempts = [];

function readLockTimestamp() {
  if (typeof sessionStorage === 'undefined') return 0;
  try {
    const val = Number(sessionStorage.getItem(LOGIN_LOCK_KEY));
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

function writeLockTimestamp(untilMs) {
  if (typeof sessionStorage === 'undefined') return;
  try {
    if (untilMs > 0) {
      sessionStorage.setItem(LOGIN_LOCK_KEY, String(untilMs));
    } else {
      sessionStorage.removeItem(LOGIN_LOCK_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function getLoginLockRemaining(nowMs = Date.now()) {
  const untilMs = readLockTimestamp();
  if (untilMs <= nowMs) {
    if (untilMs > 0) writeLockTimestamp(0);
    return 0;
  }
  return Math.max(1, Math.ceil((untilMs - nowMs) / 1000));
}

export function recordLoginAttempt(nowMs = Date.now()) {
  const existingRemaining = getLoginLockRemaining(nowMs);
  if (existingRemaining > 0) {
    return { locked: true, remainingSec: existingRemaining };
  }
  loginAttempts = loginAttempts.filter((t) => nowMs - t < LIMITS.loginWindowMs);
  loginAttempts.push(nowMs);
  if (loginAttempts.length > LIMITS.loginMaxAttempts) {
    const lockUntil = nowMs + LIMITS.loginLockSec * 1000;
    writeLockTimestamp(lockUntil);
    return { locked: true, remainingSec: LIMITS.loginLockSec };
  }
  return { locked: false, remainingSec: 0, attemptsUsed: loginAttempts.length };
}

export function clearLoginLock() {
  loginAttempts = [];
  writeLockTimestamp(0);
}
