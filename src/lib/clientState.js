import { APP_CONFIG } from '../config.js';

export function triggerHaptic(pattern = 12) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported devices
  }
}

export function getReportedPostIds() {
  try {
    const raw = localStorage.getItem(APP_CONFIG.storageKeys.reportedPosts);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markPostReportedLocally(postId) {
  try {
    const current = getReportedPostIds();
    if (!current.includes(postId)) {
      localStorage.setItem(
        APP_CONFIG.storageKeys.reportedPosts,
        JSON.stringify([...current, postId])
      );
    }
  } catch {
    // Ignore quota errors
  }
}

export function getPostCooldownRemainingMs() {
  try {
    const raw = Number(localStorage.getItem(APP_CONFIG.storageKeys.lastPostedAt) || '0');
    if (!raw || Number.isNaN(raw)) return 0;
    const remaining = APP_CONFIG.postCooldownMs - (Date.now() - raw);
    return remaining > 0 ? remaining : 0;
  } catch {
    return 0;
  }
}

export function recordPostTimestamp() {
  try {
    localStorage.setItem(APP_CONFIG.storageKeys.lastPostedAt, String(Date.now()));
  } catch {
    // Ignore quota errors
  }
}
