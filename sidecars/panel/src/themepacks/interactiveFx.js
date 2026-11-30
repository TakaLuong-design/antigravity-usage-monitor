/**
 * @fileoverview Interactive visual micro-effects & floating mascot companion for Theme Packs.
 * - Click magicule ripple + radial sparkle burst (auto-cleaned, GPU-composited)
 * - Floating interactive mascot companion button (squish/bounce + voice-line toast on click)
 * - Automatically pauses/disables animations when `themePackReducedMotion` is enabled
 */

import { formatLiveActivityLabel } from '../core/formatters.js';
import { t } from '../i18n/index.js';
import { showUiToast } from '../store/uiStore.js';
import { LOW_QUOTA_USED_PCT, subscribeThemePackEvents } from './eventTracker.js';
import { getActiveThemePackState, resolveThemePackEvent } from './registry.js';

const MASCOT_VOICES = Object.freeze({
  'tensei-slime': {
    title: 'Ciel · Bấm để tương tác',
    subtitleLight: 'Tensei Slime · Ciel',
    subtitleFull: 'Manas: Ciel · Tempest HUD',
    light: [
      'Ciel: Mật độ ma tố hiện đang ổn định.',
      'Ciel: Dạ dày Hư Vô vẫn còn đủ không gian.',
      'Rimuru: Mọi tiến trình đang vận hành trơn tru!',
      'Ciel: Sẵn sàng hỗ trợ chủ nhân thi triển kỹ năng.',
    ],
    full: [
      'Thông báo: Manas Ciel xác nhận mật độ ma tố hoàn toàn ổn định.',
      'Ciel: Đã kích hoạt Gia Tốc Tư Duy, tối ưu hóa tốc độ suy luận cho chủ nhân.',
      'Rimuru: Cứ giao phần tính toán ma tố cho Ciel lo nhé!',
      'Giải đáp: Mọi phân thân và kỹ năng đều nằm trong tầm kiểm soát của chủ nhân.',
    ],
  },
  'arknights-endfield': {
    title: 'Drone Đế Giang · Bấm để quét Lõi Giao Thức',
    subtitleLight: 'Arknights: Endfield · Lõi Giao Thức',
    subtitleFull: 'Đế Giang // Perlica & Cán viên AIC',
    light: [
      'Lõi Giao Thức và Lưới Điện AIC đang vận hành ổn định.',
      'Toàn bộ Cán viên tại phân khu đang sẵn sàng nhận chỉ thị.',
      'Tín hiệu từ các Tháp Chuyển Tiếp trên Talos-II hoàn toàn thông suốt.',
    ],
    full: [
      '[ĐẾ GIANG] Perlica báo cáo Quản Lý Viên: Công suất Lõi Giao Thức đạt chuẩn tối ưu.',
      '[AIC] Không phát hiện dị thường Nguyên Thạch trên các tuyến khai hoang.',
      '[ENDFIELD] Tiểu đội Cán viên đã vào vị trí, chờ chỉ lệnh tiếp theo của Quản Lý Viên.',
    ],
  },
  'honkai-star-rail': {
    title: 'Pom-Pom · Bấm để trò chuyện',
    subtitleLight: 'Đội Tàu Astral · Pom-Pom',
    subtitleFull: 'Trưởng Tàu Pom-Pom · Astral Express',
    light: [
      'Pom-Pom: Đường ray sao hôm nay rất thông thoáng!',
      'Pom-Pom: Nhớ kiểm tra Sức mạnh Khai Phá trước khi Bước Nhảy nhé!',
      'Pom-Pom: Toa ngắm cảnh luôn có trà nóng chờ Nhà Khai Phá.',
    ],
    full: [
      'Pom-Pom thông báo: Đội Tàu Astral đang vận hành ở hiệu suất cao nhất!',
      'Nhà Khai Phá ơi, hành trình này có thể dẫn chúng ta tới những vì sao!',
      'Pom-Pom vừa lau dọn Khoang Dữ Liệu sạch bong kin kít rồi đó!',
    ],
  },
  lol: {
    title: 'Poro Hextech · Bấm để tương tác',
    subtitleLight: 'Liên Minh Huyền Thoại · Hextech',
    subtitleFull: 'Summoner\'s Rift · Poro Hextech',
    light: [
      'Poro Hextech: Thanh Mana vẫn còn rất ổn định!',
      'Đã cắm mắt kiểm soát tầm nhìn toàn bản đồ.',
      'Sẵn sàng tung chuỗi combo quyết định!',
    ],
    full: [
      'Chào mừng đến với Summoner\'s Rift! Poro đã sẵn sàng cổ vũ!',
      'Kỹ năng đã sẵn sàng — hãy kêu gọi một pha giao tranh tổng mãn nhãn!',
      'Anh Hùng đang giữ nhịp farm cực mượt, tiếp tục phát huy!',
    ],
  },
  'dota-2': {
    title: 'Courier Roshan · Bấm để gọi tiếp tế',
    subtitleLight: 'Dota 2 · Ancient HUD',
    subtitleFull: 'Dota 2 Announcer · Courier',
    light: [
      'Courier đang túc trực sẵn sàng giao tiếp tế!',
      'Mana Pool đang ổn định, có thể tiếp tục combat.',
      'Đừng quên kiểm tra thời điểm Arcane Rune xuất hiện.',
    ],
    full: [
      'Courier đang trên đường mang Clarity và tangos tới cho bạn!',
      'Roshan đang theo dõi — hãy giữ Mana Pool sẵn sàng cho pha Smoke Gank!',
      'GG WP! Nhịp độ cast phép của Hero đang đạt phong độ đỉnh cao!',
    ],
  },
  'tu-tien': {
    title: 'Linh Hồ · Bấm để cảm ứng linh khí',
    subtitleLight: 'Tu Tiên · Thiên Cơ Các',
    subtitleFull: 'Kiếm Linh Hộ Pháp · Động Phủ',
    light: [
      'Linh mạch động phủ đang vận chuyển vô cùng thuận lợi.',
      'Thức Hải thanh minh, thích hợp tiếp tục tham ngộ công pháp.',
      'Linh khí thiên địa đang tụ về không ngừng.',
    ],
    full: [
      'Khởi bẩm Đạo Hữu: Linh lực chu thiên ổn định, sắp tới thời cơ đột phá!',
      'Kiếm Linh hộ pháp xác nhận không có tâm ma quấy nhiễu, cứ yên tâm tu luyện!',
      'Thiên địa linh khí hội tụ, chúc Đạo Hữu sớm ngày độ kiếp thành công!',
    ],
  },
});

let voiceLineIdx = 0;

function pickMascotLine(packId, tone) {
  const cfg = MASCOT_VOICES[packId];
  if (!cfg) return null;
  const pool = cfg[tone] || cfg.light;
  const msg = pool[voiceLineIdx % pool.length];
  voiceLineIdx += 1;
  return {
    message: msg,
    detail: tone === 'full' ? cfg.subtitleFull : cfg.subtitleLight,
  };
}

export function mountThemePackInteractiveFx(targetHost, { isShadowHost = false } = {}) {
  if (!targetHost || typeof document === 'undefined') {
    return { sync() {}, destroy() {} };
  }
  const doc = targetHost.ownerDocument || document;

  // FX layer for click ripples & sparks
  const fxLayer = doc.createElement('div');
  fxLayer.className = 'tp-fx-layer';
  fxLayer.setAttribute('aria-hidden', 'true');

  // Floating interactive mascot button
  const mascotBtn = doc.createElement('button');
  mascotBtn.type = 'button';
  mascotBtn.className = 'tp-mascot-companion';
  mascotBtn.title = '';
  mascotBtn.setAttribute('aria-label', 'Theme Pack Mascot');
  mascotBtn.hidden = true;

  const mascotRing = doc.createElement('span');
  mascotRing.className = 'tp-mascot-ring';
  const mascotAvatar = doc.createElement('span');
  mascotAvatar.className = 'tp-mascot-avatar';
  mascotBtn.appendChild(mascotRing);
  mascotBtn.appendChild(mascotAvatar);

  targetHost.appendChild(fxLayer);
  targetHost.appendChild(mascotBtn);

  function spawnClickBurst(clientX, clientY) {
    const { packId, reducedMotion } = getActiveThemePackState();
    if (packId === 'default' || reducedMotion) return;

    let x = clientX;
    let y = clientY;
    if (isShadowHost && typeof targetHost.getBoundingClientRect === 'function') {
      const rect = targetHost.getBoundingClientRect();
      x = clientX - rect.left;
      y = clientY - rect.top;
    }

    const burst = doc.createElement('span');
    burst.className = 'tp-click-burst';
    burst.dataset.fxPack = packId;
    burst.style.left = `${Math.round(x)}px`;
    burst.style.top = `${Math.round(y)}px`;

    const ring = doc.createElement('span');
    ring.className = 'tp-click-ring';
    burst.appendChild(ring);

    const sparkCount =
      packId === 'honkai-star-rail' ? 8 : packId === 'arknights-endfield' ? 4 : 6;
    for (let i = 0; i < sparkCount; i += 1) {
      const spark = doc.createElement('span');
      spark.className = 'tp-click-spark';
      let angle;
      let dist;
      if (packId === 'arknights-endfield') {
        // Crisp 45-degree tactical crosshair ticks
        angle = Math.PI / 4 + (Math.PI / 2) * i;
        dist = 24;
      } else if (packId === 'dota-2') {
        // Rising fiery embers biased upward
        angle = -Math.PI / 2 + ((i - (sparkCount - 1) / 2) * 0.55) + (Math.random() * 0.2 - 0.1);
        dist = 20 + Math.round(Math.random() * 18);
      } else if (packId === 'honkai-star-rail') {
        // Symmetrical 8-point starlight burst
        angle = (Math.PI * 2 * i) / sparkCount;
        dist = i % 2 === 0 ? 28 : 16;
      } else {
        angle = (Math.PI * 2 * i) / sparkCount + (Math.random() * 0.4 - 0.2);
        dist = 16 + Math.round(Math.random() * 14);
      }
      spark.style.setProperty('--tx', `${Math.round(Math.cos(angle) * dist)}px`);
      spark.style.setProperty('--ty', `${Math.round(Math.sin(angle) * dist)}px`);
      spark.style.setProperty('--rot', `${Math.round((angle * 180) / Math.PI)}deg`);
      burst.appendChild(spark);
    }

    fxLayer.appendChild(burst);
    setTimeout(() => {
      burst.remove();
    }, 620);
  }

  const onPointerDown = (e) => {
    if (!e || (typeof e.button === 'number' && e.button !== 0)) return;
    if (typeof e.clientX !== 'number' || typeof e.clientY !== 'number') return;
    spawnClickBurst(e.clientX, e.clientY);
  };

  let jumpTimer = null;
  const onMascotClick = (e) => {
    e?.stopPropagation?.();
    const { packId, tone, reducedMotion } = getActiveThemePackState();
    if (packId === 'default') return;
    if (!reducedMotion) {
      mascotBtn.classList.remove('is-jumping');
      void mascotBtn.offsetWidth;
      mascotBtn.classList.add('is-jumping');
      if (jumpTimer) clearTimeout(jumpTimer);
      jumpTimer = setTimeout(() => {
        jumpTimer = null;
        mascotBtn.classList.remove('is-jumping');
      }, 620);
      if (typeof e?.clientX === 'number' && typeof e?.clientY === 'number') {
        spawnClickBurst(e.clientX, e.clientY);
      }
    }
    const line = pickMascotLine(packId, tone);
    if (line) {
      showUiToast({
        message: line.message,
        detail: line.detail,
        tone: 'info',
        durationMs: 4200,
      });
    }
  };

  targetHost.addEventListener('pointerdown', onPointerDown, true);
  mascotBtn.addEventListener('click', onMascotClick);

  function sync() {
    const { packId } = getActiveThemePackState();
    mascotBtn.hidden = packId === 'default';
    const cfg = MASCOT_VOICES[packId];
    if (cfg?.title) {
      mascotBtn.title = cfg.title;
    }
  }

  sync();

  return {
    sync,
    destroy() {
      if (jumpTimer) clearTimeout(jumpTimer);
      targetHost.removeEventListener('pointerdown', onPointerDown, true);
      mascotBtn.removeEventListener('click', onMascotClick);
      fxLayer.remove();
      mascotBtn.remove();
    },
  };
}

function findLowestRemainingPool(quotas) {
  if (!quotas || !Array.isArray(quotas.pools)) return null;
  let worst = null;
  for (const pool of quotas.pools) {
    const used = Number(pool?.usedPct);
    if (!Number.isFinite(used) || used < LOW_QUOTA_USED_PCT) continue;
    if (!worst || used > worst.used) {
      worst = {
        poolKey: String(pool?.poolKey || pool?.family || pool?.poolLabel || 'Pool'),
        poolLabel: String(pool?.poolLabel || pool?.family || pool?.poolKey || 'Pool'),
        used: Math.round(used),
        remaining: Math.max(0, Math.round(100 - used)),
      };
    }
  }
  return worst;
}

function resolveChatbarWorkingStatus(rawRunningList) {
  if (!Array.isArray(rawRunningList) || rawRunningList.length === 0) return '';
  const active =
    rawRunningList.find((item) => item?.isCurrentSelected && item?.isRunning) ||
    rawRunningList.find((item) => item?.isRunning) ||
    rawRunningList[0];
  if (!active) return '';
  const act = active.mainActivity;
  const mainLabel = act ? formatLiveActivityLabel(act) : '';
  if (mainLabel) return mainLabel;
  if (Array.isArray(active.subagents)) {
    const runningSub = active.subagents.find((s) => s?.isRunning && s?.liveActivity);
    if (runningSub) {
      const subLabel = formatLiveActivityLabel(runningSub.liveActivity);
      if (subLabel) return subLabel;
    }
  }
  return '';
}

/**
 * Mounts an animated floating mascot + speech-bubble companion directly inside the
 * WindowOverlay capsule Shadow DOM (right above the chat input bar in composer-top/composer mode).
 * Displays low-quota alerts (<= 20% remaining), reset notifications, and live AI processing states.
 */
export function mountChatbarMascotCompanion(capsuleShadow, { insertBefore = null } = {}) {
  if (!capsuleShadow || typeof document === 'undefined') {
    return { sync() {}, destroy() {} };
  }
  const doc = capsuleShadow.ownerDocument || document;

  const root = doc.createElement('div');
  root.className = 'tp-chatbar-companion';
  root.hidden = true;

  const mascotBtn = doc.createElement('button');
  mascotBtn.type = 'button';
  mascotBtn.className = 'tp-mascot-companion tp-chatbar-mascot';
  mascotBtn.title = '';
  mascotBtn.setAttribute('aria-label', 'Theme Pack Mascot');

  const mascotRing = doc.createElement('span');
  mascotRing.className = 'tp-mascot-ring';
  const mascotAvatar = doc.createElement('span');
  mascotAvatar.className = 'tp-mascot-avatar';
  const alertDot = doc.createElement('span');
  alertDot.className = 'tp-chatbar-alert-dot';
  alertDot.hidden = true;
  mascotBtn.appendChild(mascotRing);
  mascotBtn.appendChild(mascotAvatar);
  mascotBtn.appendChild(alertDot);

  const bubbleEl = doc.createElement('div');
  bubbleEl.className = 'tp-chatbar-bubble';
  bubbleEl.setAttribute('role', 'status');
  bubbleEl.setAttribute('aria-live', 'polite');
  bubbleEl.hidden = true;

  const bubbleDot = doc.createElement('span');
  bubbleDot.className = 'tp-chatbar-bubble-dot';
  const bubbleText = doc.createElement('span');
  bubbleText.className = 'tp-chatbar-bubble-text';
  const bubbleBody = doc.createElement('span');
  bubbleBody.className = 'tp-chatbar-bubble-body';
  const bubbleMeta = doc.createElement('span');
  bubbleMeta.className = 'tp-chatbar-bubble-meta';
  bubbleBody.appendChild(bubbleText);
  bubbleBody.appendChild(bubbleMeta);
  bubbleEl.appendChild(bubbleDot);
  bubbleEl.appendChild(bubbleBody);

  root.appendChild(mascotBtn);
  root.appendChild(bubbleEl);

  if (insertBefore && insertBefore.parentNode === capsuleShadow) {
    capsuleShadow.insertBefore(root, insertBefore);
  } else {
    capsuleShadow.appendChild(root);
  }

  let activeAlert = null;
  let alertTimer = null;
  let jumpTimer = null;
  let dismissedLowQuotaKey = '';
  let lastSyncPayload = { telemetry: null, rawRunningList: [] };

  function triggerMascotJump() {
    const { packId, reducedMotion } = getActiveThemePackState();
    if (packId === 'default' || reducedMotion) return;
    mascotBtn.classList.remove('is-jumping');
    void mascotBtn.offsetWidth;
    mascotBtn.classList.add('is-jumping');
    if (jumpTimer) clearTimeout(jumpTimer);
    jumpTimer = setTimeout(() => {
      jumpTimer = null;
      mascotBtn.classList.remove('is-jumping');
    }, 620);
  }

  function showTemporaryAlert({ message, tone = 'info', durationMs = 6000 }) {
    if (!message) return;
    activeAlert = { message: String(message), tone: String(tone || 'info') };
    if (alertTimer) clearTimeout(alertTimer);
    alertTimer = setTimeout(() => {
      alertTimer = null;
      activeAlert = null;
      render();
    }, Math.max(2000, Number(durationMs) || 6000));
    triggerMascotJump();
    render();
  }

  function render() {
    const { packId } = getActiveThemePackState();
    if (packId === 'default') {
      root.hidden = true;
      return;
    }
    root.hidden = false;
    const cfg = MASCOT_VOICES[packId];
    if (cfg?.title) {
      mascotBtn.title = cfg.title;
    }

    const lowPool = findLowestRemainingPool(lastSyncPayload.telemetry?.quotas);
    const workingText = resolveChatbarWorkingStatus(lastSyncPayload.rawRunningList);
    const isLowQuota = Boolean(lowPool);
    const isWorking = Boolean(workingText);

    mascotBtn.classList.toggle('is-low-quota', isLowQuota);
    mascotBtn.classList.toggle('is-working', isWorking);
    alertDot.hidden = !isLowQuota && !activeAlert;

    let displayMessage = '';
    let displayTone = 'info';
    let isStatusWorking = false;

    if (activeAlert?.message) {
      displayMessage = activeAlert.message;
      displayTone = activeAlert.tone || 'info';
    } else if (isWorking) {
      displayMessage = workingText;
      displayTone = isLowQuota ? 'warn' : 'info';
      isStatusWorking = true;
    } else if (lowPool) {
      const lowKey = `${packId}:${lowPool.poolKey}:${lowPool.used}`;
      if (dismissedLowQuotaKey !== lowKey) {
        const resolved = resolveThemePackEvent('quotaLow', {
          pool: lowPool.poolLabel,
          used: lowPool.used,
          remaining: lowPool.remaining,
        });
        displayMessage =
          resolved?.message ||
          `${lowPool.poolLabel}: còn ${lowPool.remaining}%`;
        displayTone = 'warn';
      }
    }

    if (!displayMessage) {
      bubbleEl.hidden = true;
      return;
    }

    bubbleEl.hidden = false;
    bubbleText.textContent = displayMessage;
    const metaParts = [];
    const pools = Array.isArray(lastSyncPayload.telemetry?.quotas?.pools)
      ? lastSyncPayload.telemetry.quotas.pools
      : [];
    for (const pool of pools.slice(0, 3)) {
      const used = Number(pool?.usedPct);
      if (!Number.isFinite(used)) continue;
      const label = String(pool?.poolLabel || pool?.family || pool?.poolKey || '');
      metaParts.push(
        `${label} ${t('capsule.quotaLeft', { pct: Math.max(0, Math.round(100 - used)) })}`
      );
    }
    const runCount = lastSyncPayload.rawRunningList.length;
    if (runCount > 0) {
      metaParts.push(t('capsule.multiRunning', { count: runCount }));
    }
    const metaText = metaParts.join(' · ');
    bubbleMeta.textContent = metaText;
    bubbleMeta.hidden = !metaText;
    bubbleEl.title = metaText ? `${displayMessage}\n${metaText}` : displayMessage;
    bubbleEl.classList.toggle('tone-warn', displayTone === 'warn' || displayTone === 'danger');
    bubbleEl.classList.toggle('tone-success', displayTone === 'success');
    bubbleEl.classList.toggle('is-working', isStatusWorking);
  }

  const onMascotClick = (e) => {
    e?.stopPropagation?.();
    const { packId, tone } = getActiveThemePackState();
    if (packId === 'default') return;
    const line = pickMascotLine(packId, tone);
    if (line) {
      showTemporaryAlert({ message: line.message, tone: 'info', durationMs: 4400 });
    } else {
      triggerMascotJump();
    }
  };

  const onBubbleClick = (e) => {
    e?.stopPropagation?.();
    if (activeAlert) {
      if (alertTimer) {
        clearTimeout(alertTimer);
        alertTimer = null;
      }
      activeAlert = null;
    } else {
      const { packId } = getActiveThemePackState();
      const lowPool = findLowestRemainingPool(lastSyncPayload.telemetry?.quotas);
      if (lowPool) {
        dismissedLowQuotaKey = `${packId}:${lowPool.poolKey}:${lowPool.used}`;
      }
    }
    render();
  };

  const unsubEvents = subscribeThemePackEvents((ev) => {
    if (!ev?.message) return;
    showTemporaryAlert({
      message: ev.message,
      tone: ev.tone || 'info',
      durationMs: ev.durationMs || 6500,
    });
  });

  mascotBtn.addEventListener('click', onMascotClick);
  bubbleEl.addEventListener('click', onBubbleClick);

  function sync(payload = {}) {
    lastSyncPayload = {
      telemetry: payload.telemetry ?? lastSyncPayload.telemetry,
      rawRunningList: Array.isArray(payload.rawRunningList)
        ? payload.rawRunningList
        : lastSyncPayload.rawRunningList,
    };
    render();
  }

  render();

  return {
    sync,
    destroy() {
      unsubEvents();
      if (alertTimer) clearTimeout(alertTimer);
      if (jumpTimer) clearTimeout(jumpTimer);
      mascotBtn.removeEventListener('click', onMascotClick);
      bubbleEl.removeEventListener('click', onBubbleClick);
      root.remove();
    },
  };
}
