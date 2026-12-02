/**
 * @fileoverview Tracks quota pool transitions (reset soon, 5h reset done, weekly reset done, low quota)
 * and emits themed toast notifications + short-lived CSS burst effects for the active Theme Pack.
 */

import { showUiToast } from '../store/uiStore.js';
import { getActiveThemePackState, resolveThemePackEvent } from './registry.js';

const RESET_SOON_5H_MS = 10 * 60 * 1000;
export const LOW_QUOTA_USED_PCT = 80;

const lastPoolSnapshot = new Map();
const emittedCooldown = new Map();
const eventListeners = new Set();
let burstTimer = null;

export function subscribeThemePackEvents(listener) {
  if (typeof listener !== 'function') return () => {};
  eventListeners.add(listener);
  return () => {
    eventListeners.delete(listener);
  };
}

function notifyThemePackEventListeners(payload) {
  for (const listener of eventListeners) {
    try {
      listener(payload);
    } catch {
      // ignore listener errors
    }
  }
}

function parseResetMs(raw) {
  if (!raw) return 0;
  const n = typeof raw === 'number' ? raw : Date.parse(String(raw));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function formatShortWait(ms) {
  const mins = Math.max(1, Math.ceil(ms / 60000));
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}g ${m}p` : `${h}g`;
  }
  return `${mins}p`;
}

export function triggerThemePackBurstEffect(doc = typeof document !== 'undefined' ? document : null) {
  const { packId, reducedMotion } = getActiveThemePackState();
  if (packId === 'default' || reducedMotion || !doc?.documentElement) return;
  const root = doc.documentElement;
  root.classList.remove('tp-burst-active');
  void root.offsetWidth;
  root.classList.add('tp-burst-active');
  if (burstTimer) clearTimeout(burstTimer);
  burstTimer = setTimeout(() => {
    burstTimer = null;
    root.classList.remove('tp-burst-active');
  }, 1500);
}

function emitEventOnce(cooldownKey, cooldownMs, eventKey, vars, withBurst = false, extraMeta = null) {
  const now = Date.now();
  const prev = emittedCooldown.get(cooldownKey) || 0;
  if (now - prev < cooldownMs) return false;
  const resolved = resolveThemePackEvent(eventKey, vars);
  if (!resolved) return false;
  emittedCooldown.set(cooldownKey, now);
  showUiToast({
    message: resolved.message,
    detail: resolved.detail,
    tone: resolved.tone,
    durationMs: 5600,
  });
  notifyThemePackEventListeners({
    eventKey,
    message: resolved.message,
    detail: resolved.detail,
    tone: resolved.tone,
    durationMs: 6500,
    ...(extraMeta || {}),
  });
  if (withBurst) {
    triggerThemePackBurstEffect();
  }
  return true;
}

export function processQuotaThemePackEvents(quotas) {
  const { packId } = getActiveThemePackState();
  if (packId === 'default' || !quotas || !Array.isArray(quotas.pools)) return;
  const now = Date.now();

  for (const pool of quotas.pools) {
    const poolKey = String(pool?.poolKey || pool?.family || pool?.poolLabel || 'Pool');
    const poolLabel = String(pool?.poolLabel || pool?.family || poolKey);
    const used5h = Number(pool?.usedPct);
    const reset5hMs = parseResetMs(pool?.resetTime);
    const usedWk = Number(pool?.weeklyUsedPct ?? pool?.weekly?.usedPct);
    const resetWkMs = parseResetMs(pool?.weeklyResetTime ?? pool?.weekly?.resetTime);

    const prev = lastPoolSnapshot.get(poolKey);
    if (prev) {
      // 1. Detect 5h reset completion (resetTime moved forward significantly OR usedPct dropped >= 15%)
      const reset5hJumped = prev.reset5hMs > 0 && reset5hMs > prev.reset5hMs + 60 * 1000;
      const usage5hReset = Number.isFinite(prev.used5h) && Number.isFinite(used5h) && prev.used5h - used5h >= 15;
      if (reset5hJumped || (usage5hReset && prev.reset5hMs > 0 && prev.reset5hMs <= now + 120000)) {
        emitEventOnce(`done5h:${poolKey}`, 10 * 60 * 1000, 'resetDone5h', { pool: poolLabel }, true);
      }

      // 2. Detect weekly reset completion
      const resetWkJumped = prev.resetWkMs > 0 && resetWkMs > prev.resetWkMs + 5 * 60 * 1000;
      if (resetWkJumped) {
        emitEventOnce(`doneWk:${poolKey}`, 30 * 60 * 1000, 'resetDoneWeekly', { pool: poolLabel }, true);
      }

      // 3. Detect 5h reset soon (within 10 mins)
      const rem5hMs = reset5hMs - now;
      if (rem5hMs > 0 && rem5hMs <= RESET_SOON_5H_MS && Number.isFinite(used5h) && used5h >= 10) {
        emitEventOnce(
          `soon5h:${poolKey}:${reset5hMs}`,
          20 * 60 * 1000,
          'resetSoon5h',
          { pool: poolLabel, time: formatShortWait(rem5hMs) },
          false
        );
      }

      // 4. Detect crossing into low quota (80% <= used < 100%, skip already-exhausted 0% pools) for 5h pool
      if (
        Number.isFinite(used5h) &&
        used5h >= LOW_QUOTA_USED_PCT &&
        used5h < 100 &&
        prev.used5h < LOW_QUOTA_USED_PCT
      ) {
        const rem5h = Math.max(1, Math.round(100 - used5h));
        emitEventOnce(
          `low5h:${poolKey}`,
          15 * 60 * 1000,
          'quotaLow',
          { pool: poolLabel, used: Math.round(used5h), remaining: rem5h },
          false,
          { windowType: '5h', pool: poolLabel, usedPct: Math.round(used5h), remainingPct: rem5h }
        );
      }

      // 5. Detect crossing into low quota (80% <= used < 100%, skip already-exhausted 0% pools) for weekly pool
      if (
        Number.isFinite(usedWk) &&
        usedWk >= LOW_QUOTA_USED_PCT &&
        usedWk < 100 &&
        prev.usedWk < LOW_QUOTA_USED_PCT
      ) {
        const remWk = Math.max(1, Math.round(100 - usedWk));
        const wkLabel = `${poolLabel} (Tuần)`;
        emitEventOnce(
          `lowWk:${poolKey}`,
          30 * 60 * 1000,
          'quotaLow',
          { pool: wkLabel, used: Math.round(usedWk), remaining: remWk },
          false,
          { windowType: 'weekly', pool: wkLabel, usedPct: Math.round(usedWk), remainingPct: remWk }
        );
      }
    } else {
      // Initial snapshot already at 1%..20% remaining: alert once per cooldown (skip 0% exhausted)
      if (Number.isFinite(used5h) && used5h >= LOW_QUOTA_USED_PCT && used5h < 100) {
        const rem5h = Math.max(1, Math.round(100 - used5h));
        emitEventOnce(
          `low5h:${poolKey}`,
          15 * 60 * 1000,
          'quotaLow',
          { pool: poolLabel, used: Math.round(used5h), remaining: rem5h },
          false,
          { windowType: '5h', pool: poolLabel, usedPct: Math.round(used5h), remainingPct: rem5h }
        );
      }
      if (Number.isFinite(usedWk) && usedWk >= LOW_QUOTA_USED_PCT && usedWk < 100) {
        const remWk = Math.max(1, Math.round(100 - usedWk));
        const wkLabel = `${poolLabel} (Tuần)`;
        emitEventOnce(
          `lowWk:${poolKey}`,
          30 * 60 * 1000,
          'quotaLow',
          { pool: wkLabel, used: Math.round(usedWk), remaining: remWk },
          false,
          { windowType: 'weekly', pool: wkLabel, usedPct: Math.round(usedWk), remainingPct: remWk }
        );
      }
    }

    lastPoolSnapshot.set(poolKey, {
      used5h: Number.isFinite(used5h) ? used5h : 0,
      reset5hMs,
      usedWk: Number.isFinite(usedWk) ? usedWk : 0,
      resetWkMs,
    });
  }
}

export function triggerThemePackPreviewEvent(eventKey = 'resetDone5h') {
  const resolved = resolveThemePackEvent(eventKey, {
    pool: 'Gemini 5g',
    time: '5p',
    used: 84,
    remaining: 16,
  });
  if (!resolved) return false;
  showUiToast({
    message: resolved.message,
    detail: resolved.detail,
    tone: resolved.tone,
    durationMs: 4800,
  });
  notifyThemePackEventListeners({
    eventKey,
    message: resolved.message,
    detail: resolved.detail,
    tone: resolved.tone,
    durationMs: 5600,
  });
  triggerThemePackBurstEffect();
  return true;
}
