/**
 * @fileoverview Interactive visual micro-effects & floating mascot companion for Theme Packs.
 * - Click magicule ripple + radial sparkle burst (auto-cleaned, GPU-composited)
 * - Floating interactive mascot companion button (squish/bounce + voice-line toast on click)
 * - Automatically pauses/disables animations when `themePackReducedMotion` is enabled
 */

import { formatLiveActivityLabel } from '../core/formatters.js';
import { t } from '../i18n/index.js';
import { callMascotAiAction } from '../store/telemetryStore.js';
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
    const baseLabel = String(pool?.poolLabel || pool?.family || pool?.poolKey || 'Pool');
    const baseKey = String(pool?.poolKey || pool?.family || pool?.poolLabel || 'Pool');
    const used5h = Number(pool?.usedPct);
    if (Number.isFinite(used5h) && used5h >= LOW_QUOTA_USED_PCT && used5h < 100) {
      if (!worst || used5h > worst.used) {
        worst = {
          poolKey: `${baseKey}:5h`,
          poolLabel: baseLabel,
          used: Math.round(used5h),
          remaining: Math.max(1, Math.round(100 - used5h)),
          windowType: '5h',
        };
      }
    }
    const usedWk = Number(pool?.weeklyUsedPct ?? pool?.weekly?.usedPct);
    if (Number.isFinite(usedWk) && usedWk >= LOW_QUOTA_USED_PCT && usedWk < 100) {
      if (!worst || usedWk > worst.used) {
        worst = {
          poolKey: `${baseKey}:wk`,
          poolLabel: `${baseLabel} (Tuần)`,
          used: Math.round(usedWk),
          remaining: Math.max(1, Math.round(100 - usedWk)),
          windowType: 'weekly',
        };
      }
    }
  }
  return worst;
}

const MASCOT_QUICK_QUESTIONS = Object.freeze([
  {
    id: 'compact',
    label: 'Nên /compact chưa?',
    question:
      'Dựa trên context_da_dung_pct và cache_hit_pct hiện tại, có nên chạy lệnh /compact ngay bây giờ không và lợi ích cụ thể là gì?',
  },
  {
    id: 'stalled',
    label: 'Agent có bị kẹt?',
    question:
      'Kiểm tra các phiên và subagent đang chạy (agent_chay_lau_phut, bat_thuong_phien, trang_thai): có dấu hiệu chạy lâu hay kẹt tool không và nên xử lý thế nào?',
  },
  {
    id: 'optimize',
    label: 'Hành động tối ưu ngay',
    question:
      'Từ các chỉ số bất thường, context, tốc độ và kiểm tra an toàn hiện tại, đề xuất 1-2 hành động thực thi ngay để tránh nghẽn hoặc tốn token. Bỏ qua các pool đã hết 0%.',
  },
  {
    id: 'switch',
    label: 'Đổi pool/model nào?',
    question:
      'Chỉ xét các pool vẫn còn quota (> 0%) cả 5g lẫn tuần, nên chuyển sang pool/model nào ngay lúc này để chạy mượt và an toàn nhất?',
  },
]);

function computeLongestRunningMin(rawRunningList, now = Date.now()) {
  if (!Array.isArray(rawRunningList) || rawRunningList.length === 0) return 0;
  let maxMs = 0;
  for (const item of rawRunningList) {
    const mainStart = Number(item?.mainActivity?.startedAtMs || 0);
    if (mainStart > 0 && now > mainStart) maxMs = Math.max(maxMs, now - mainStart);
    for (const sub of Array.isArray(item?.subagents) ? item.subagents : []) {
      if (!sub?.isRunning) continue;
      const subStart = Number(sub?.liveActivity?.startedAtMs || 0);
      if (subStart > 0 && now > subStart) maxMs = Math.max(maxMs, now - subStart);
    }
  }
  return maxMs > 0 ? Math.floor(maxMs / 60_000) : 0;
}

function buildTelemetryFacts(telemetry, rawRunningList, extra = {}) {
  const now = Date.now();
  const pools = Array.isArray(telemetry?.quotas?.pools)
    ? telemetry.quotas.pools.slice(0, 4).map((p) => {
        const used5h = Number(p?.usedPct);
        const usedWk = Number(p?.weeklyUsedPct ?? p?.weekly?.usedPct);
        const resetMs = p?.resetTime ? Date.parse(String(p.resetTime)) : 0;
        return {
          label: String(p?.poolLabel || p?.family || p?.poolKey || 'Pool'),
          remainingPct: Number.isFinite(used5h) ? Math.max(0, Math.round(100 - used5h)) : undefined,
          weeklyRemainingPct: Number.isFinite(usedWk) ? Math.max(0, Math.round(100 - usedWk)) : undefined,
          minutesToReset: Number.isFinite(resetMs) && resetMs > now ? Math.ceil((resetMs - now) / 60000) : undefined,
        };
      })
    : [];
  const lowest = findLowestRemainingPool(telemetry?.quotas);
  const nonExhaustedPool = pools.find((p) => (p.remainingPct ?? 0) > 0) || pools[0];
  const workingText = resolveChatbarWorkingStatus(rawRunningList);
  const activeConv = telemetry?.activeConversation || {};
  const runningSubsCount = Array.isArray(rawRunningList)
    ? rawRunningList.reduce((acc, item) => acc + Number(item?.runningSubagentCount || 0), 0)
    : 0;
  const safety = telemetry?.safetyMonitor || {};
  const safetyAlerts = Array.isArray(safety.alerts)
    ? safety.alerts.map((a) => String(a?.code || a?.type || a || '')).filter(Boolean).slice(0, 3)
    : [];
  return {
    event: extra.eventKey || 'status',
    pool: extra.pool || lowest?.poolLabel || nonExhaustedPool?.label || '',
    remainingPct: extra.remainingPct ?? lowest?.remaining ?? nonExhaustedPool?.remainingPct,
    weeklyRemainingPct: nonExhaustedPool?.weeklyRemainingPct,
    runningCount: Array.isArray(rawRunningList) ? rawRunningList.length : 0,
    runningSubsCount,
    longestRunningMin: computeLongestRunningMin(rawRunningList, now),
    activity: workingText || '',
    contextUsedPct: Number.isFinite(Number(activeConv.contextUsedPct))
      ? Math.round(Number(activeConv.contextUsedPct))
      : undefined,
    cacheHitPct: Number.isFinite(Number(activeConv.cacheHitRate))
      ? Math.round(Number(activeConv.cacheHitRate) * 100)
      : Number.isFinite(Number(activeConv.cacheHitPct))
        ? Math.round(Number(activeConv.cacheHitPct))
        : undefined,
    tps: Number.isFinite(Number(activeConv.latestTokPerSec))
      ? Math.round(Number(activeConv.latestTokPerSec))
      : undefined,
    sessionAnomalyCount: Number.isFinite(Number(activeConv.sessionAnomalyCount))
      ? Math.round(Number(activeConv.sessionAnomalyCount))
      : undefined,
    safetyHeavy5h: Number.isFinite(Number(safety.window5h?.heavyCalls))
      ? Math.round(Number(safety.window5h.heavyCalls))
      : undefined,
    safetyAlerts,
    pools,
  };
}

function buildLocalQuickAnswer(questionId, telemetry, rawRunningList) {
  const pools = Array.isArray(telemetry?.quotas?.pools) ? telemetry.quotas.pools : [];
  const activeConv = telemetry?.activeConversation || {};
  const ctx = Number(activeConv.contextUsedPct);
  const tps = Number(activeConv.latestTokPerSec);
  const cacheRate = Number.isFinite(Number(activeConv.cacheHitRate))
    ? Number(activeConv.cacheHitRate) * 100
    : Number(activeConv.cacheHitPct);
  const longestMin = computeLongestRunningMin(rawRunningList);
  const anomCount = Number(activeConv.sessionAnomalyCount || 0);

  if (questionId === 'compact') {
    if (Number.isFinite(ctx) && ctx >= 40) {
      return `Context đã đạt ${Math.round(ctx)}% — nên chạy /compact ngay để giảm chi phí token và giữ tốc độ phản hồi.`;
    }
    if (Number.isFinite(ctx)) {
      return `Context mới ở mức ${Math.round(ctx)}% (< 40%), chưa cần /compact ngay.`;
    }
    return 'Chưa có dữ liệu Context ở phiên hiện tại để đánh giá /compact.';
  }
  if (questionId === 'stalled') {
    const runCount = Array.isArray(rawRunningList) ? rawRunningList.length : 0;
    const subCount = Array.isArray(rawRunningList)
      ? rawRunningList.reduce((acc, item) => acc + Number(item?.runningSubagentCount || 0), 0)
      : 0;
    const act = resolveChatbarWorkingStatus(rawRunningList);
    if (runCount === 0) return 'Không có agent nào đang chạy.';
    if (longestMin >= 4) {
      return `Có ${runCount} phiên (${subCount} subagent) đã chạy ${longestMin}p${act ? ` (${act})` : ''} — nên kiểm tra xem có tool bị kẹt hoặc tách nhỏ tác vụ.`;
    }
    return `Đang chạy ${runCount} phiên (${subCount} subagent, lâu nhất ${longestMin}p)${act ? `: ${act}` : ''}, chưa có dấu hiệu treo.`;
  }
  if (questionId === 'switch') {
    const ranked = pools
      .map((p) => {
        const u5 = Number(p?.usedPct);
        const uw = Number(p?.weeklyUsedPct ?? p?.weekly?.usedPct);
        const r5 = Number.isFinite(u5) ? Math.max(0, Math.round(100 - u5)) : 100;
        const rw = Number.isFinite(uw) ? Math.max(0, Math.round(100 - uw)) : 100;
        return { label: String(p?.poolLabel || p?.family || p?.poolKey || 'Pool'), r5, rw, score: Math.min(r5, rw) };
      })
      .filter((p) => p.r5 > 0 && p.rw > 0)
      .sort((a, b) => b.score - a.score);
    if (ranked.length === 0) return 'Không còn pool nào có quota > 0% ở cả 5g và tuần.';
    const best = ranked[0];
    return `Nên chuyển sang ${best.label} (5g còn ${best.r5}%, tuần còn ${best.rw}%).`;
  }
  // 'optimize'
  const actions = [];
  if (Number.isFinite(ctx) && ctx >= 40) actions.push(`chạy /compact (Context ${Math.round(ctx)}%)`);
  if (longestMin >= 4) actions.push(`kiểm tra agent chạy ${longestMin}p`);
  if (anomCount > 0) actions.push(`kiểm tra ${anomCount} bất thường phiên`);
  if (Number.isFinite(tps) && tps > 0 && tps < 15) actions.push(`đổi model nhanh hơn (${Math.round(tps)} tok/s)`);
  if (Number.isFinite(cacheRate) && cacheRate < 30 && Number.isFinite(ctx) && ctx >= 30) {
    actions.push(`tối ưu cache hit (${Math.round(cacheRate)}%)`);
  }
  const lowest = findLowestRemainingPool(telemetry?.quotas);
  if (lowest) actions.push(`tiết kiệm ${lowest.poolLabel} (còn ${lowest.remaining}%)`);
  return actions.length > 0
    ? `Đề xuất ngay: ${actions.join('; ')}.`
    : 'Các chỉ số Context, tốc độ và tiến trình đều ổn định, chưa cần can thiệp.';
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
  const qaChipsRow = doc.createElement('div');
  qaChipsRow.className = 'tp-chatbar-qa-chips';
  qaChipsRow.hidden = true;
  const bubbleCloseBtn = doc.createElement('button');
  bubbleCloseBtn.type = 'button';
  bubbleCloseBtn.className = 'tp-chatbar-bubble-close';
  bubbleCloseBtn.textContent = '×';
  bubbleCloseBtn.title = 'Ẩn thông báo (tạm ẩn 5 phút)';
  bubbleCloseBtn.setAttribute('aria-label', 'Ẩn thông báo');
  bubbleBody.appendChild(bubbleText);
  bubbleBody.appendChild(bubbleMeta);
  bubbleBody.appendChild(qaChipsRow);
  bubbleEl.appendChild(bubbleDot);
  bubbleEl.appendChild(bubbleBody);
  bubbleEl.appendChild(bubbleCloseBtn);

  const askBtn = doc.createElement('button');
  askBtn.type = 'button';
  askBtn.className = 'tp-chatbar-ask-btn';
  askBtn.textContent = '?';
  askBtn.title = 'Hỏi nhanh linh vật';
  askBtn.setAttribute('aria-label', 'Hỏi nhanh linh vật');

  root.appendChild(mascotBtn);
  root.appendChild(askBtn);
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
  let dismissedWorkingText = '';
  let suppressAutoAlertsUntil = 0;
  let qaMenuOpen = false;
  let aiSeq = 0;
  let lastAutoNotifyAt = 0;
  let lastProactiveAiAt = 0;
  const proactiveCooldowns = new Map();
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
    if (!workingText) dismissedWorkingText = '';
    const isLowQuota = Boolean(lowPool);
    const isWorking = Boolean(workingText);
    const showWorking = isWorking && workingText !== dismissedWorkingText;

    mascotBtn.classList.toggle('is-low-quota', isLowQuota);
    mascotBtn.classList.toggle('is-working', isWorking);
    alertDot.hidden = (!isLowQuota && !activeAlert) || Date.now() < suppressAutoAlertsUntil;
    const askAllowed = lastSyncPayload.telemetry?.settings?.mascotAi?.askEnabled !== false;
    askBtn.hidden = !askAllowed;
    askBtn.classList.toggle('is-open', qaMenuOpen);
    qaChipsRow.hidden = !qaMenuOpen;

    let displayMessage = '';
    let displayTone = 'info';
    let isStatusWorking = false;

    if (activeAlert?.message) {
      displayMessage = activeAlert.message;
      displayTone = activeAlert.tone || 'info';
    } else if (showWorking) {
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
    } else if (qaMenuOpen) {
      displayMessage = 'Chọn câu hỏi nhanh:';
    }

    if (!displayMessage && !qaMenuOpen) {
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
      const rem5h = Math.max(0, Math.round(100 - used));
      const usedWk = Number(pool?.weeklyUsedPct ?? pool?.weekly?.usedPct);
      const wkSuffix =
        Number.isFinite(usedWk) && usedWk >= LOW_QUOTA_USED_PCT
          ? ` / Tuần ${Math.max(0, Math.round(100 - usedWk))}%`
          : '';
      metaParts.push(`${label} ${t('capsule.quotaLeft', { pct: rem5h })}${wkSuffix}`);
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

  async function askQuickQuestion(item) {
    qaMenuOpen = false;
    suppressAutoAlertsUntil = 0;
    const { packId, tone } = getActiveThemePackState();
    const localReply = buildLocalQuickAnswer(
      item.id,
      lastSyncPayload.telemetry,
      lastSyncPayload.rawRunningList
    );
    const aiCfg = lastSyncPayload.telemetry?.settings?.mascotAi;
    if (!aiCfg?.enabled) {
      showTemporaryAlert({
        message: `${localReply} [Chế độ cục bộ · Chưa bật AI Linh vật]`,
        tone: 'info',
        durationMs: 8000,
      });
      return;
    }
    const seq = ++aiSeq;
    showTemporaryAlert({ message: `${item.label} ...`, tone: 'info', durationMs: 9000 });
    try {
      const res = await callMascotAiAction('generate', {
        purpose: 'ask',
        packId,
        tone,
        question: item.question,
        facts: buildTelemetryFacts(lastSyncPayload.telemetry, lastSyncPayload.rawRunningList, {
          eventKey: `ask_${item.id}`,
        }),
      });
      if (seq !== aiSeq) return;
      if (res?.ok && res.text) {
        showTemporaryAlert({ message: res.text, tone: 'info', durationMs: 10000 });
      } else {
        const reasonTag = res?.reason ? ` (${res.reason})` : '';
        showTemporaryAlert({
          message: `${localReply} [Cục bộ${reasonTag}]`,
          tone: 'info',
          durationMs: 8500,
        });
      }
    } catch {
      if (seq === aiSeq) {
        showTemporaryAlert({
          message: `${localReply} [Cục bộ · Lỗi kết nối backend]`,
          tone: 'info',
          durationMs: 8500,
        });
      }
    }
  }

  for (const item of MASCOT_QUICK_QUESTIONS) {
    const chip = doc.createElement('button');
    chip.type = 'button';
    chip.className = 'tp-chatbar-qa-chip';
    chip.textContent = item.label;
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      void askQuickQuestion(item);
    });
    qaChipsRow.appendChild(chip);
  }

  const onAskBtnClick = (e) => {
    e?.stopPropagation?.();
    suppressAutoAlertsUntil = 0;
    qaMenuOpen = !qaMenuOpen;
    render();
  };

  const onMascotClick = (e) => {
    e?.stopPropagation?.();
    suppressAutoAlertsUntil = 0;
    dismissedWorkingText = '';
    const { packId, tone } = getActiveThemePackState();
    if (packId === 'default') return;
    const line = pickMascotLine(packId, tone);
    if (line) {
      showTemporaryAlert({ message: line.message, tone: 'info', durationMs: 4400 });
    } else {
      triggerMascotJump();
      render();
    }
  };

  function dismissBubble({ snoozeMs = 5 * 60_000 } = {}) {
    if (alertTimer) {
      clearTimeout(alertTimer);
      alertTimer = null;
    }
    activeAlert = null;
    qaMenuOpen = false;
    aiSeq += 1;
    const workingNow = resolveChatbarWorkingStatus(lastSyncPayload.rawRunningList);
    if (workingNow) {
      dismissedWorkingText = workingNow;
    }
    const { packId } = getActiveThemePackState();
    const lowPool = findLowestRemainingPool(lastSyncPayload.telemetry?.quotas);
    if (lowPool) {
      dismissedLowQuotaKey = `${packId}:${lowPool.poolKey}:${lowPool.used}`;
    }
    suppressAutoAlertsUntil = Date.now() + Math.max(0, Number(snoozeMs) || 0);
    render();
  }

  const onBubbleCloseClick = (e) => {
    e?.stopPropagation?.();
    dismissBubble();
  };

  const onBubbleClick = (e) => {
    e?.stopPropagation?.();
    dismissBubble();
  };

  const unsubEvents = subscribeThemePackEvents((ev) => {
    if (!ev?.message) return;
    if (Date.now() < suppressAutoAlertsUntil) return;
    showTemporaryAlert({
      message: ev.message,
      tone: ev.tone || 'info',
      durationMs: ev.durationMs || 6500,
    });
    const aiCfg = lastSyncPayload.telemetry?.settings?.mascotAi;
    if (!aiCfg?.enabled) return;
    const { packId, tone } = getActiveThemePackState();
    const seq = ++aiSeq;
    void callMascotAiAction('generate', {
      purpose: 'line',
      packId,
      tone,
      facts: buildTelemetryFacts(lastSyncPayload.telemetry, lastSyncPayload.rawRunningList, ev),
    })
      .then((res) => {
        if (seq === aiSeq && Date.now() >= suppressAutoAlertsUntil && res?.ok && res.text) {
          showTemporaryAlert({
            message: res.text,
            tone: ev.tone || 'info',
            durationMs: 7500,
          });
        }
      })
      .catch(() => {});
  });

  mascotBtn.addEventListener('click', onMascotClick);
  askBtn.addEventListener('click', onAskBtnClick);
  bubbleCloseBtn.addEventListener('click', onBubbleCloseClick);
  bubbleEl.addEventListener('click', onBubbleClick);

  function sync(payload = {}) {
    lastSyncPayload = {
      telemetry: payload.telemetry ?? lastSyncPayload.telemetry,
      rawRunningList: Array.isArray(payload.rawRunningList)
        ? payload.rawRunningList
        : lastSyncPayload.rawRunningList,
    };
    const aiCfg = lastSyncPayload.telemetry?.settings?.mascotAi;
    const autoMin = Number(aiCfg?.autoNotifyIntervalMin || 0);
    const { packId, tone } = getActiveThemePackState();
    const now = Date.now();
    const isSuppressed = now < suppressAutoAlertsUntil;
    let firedAutoThisTick = false;

    // Proactive anomaly / action triggers (context >= 40%, long-running agent, telemetry anomalies)
    if (!isSuppressed && packId !== 'default' && lastSyncPayload.telemetry) {
      const ac = lastSyncPayload.telemetry.activeConversation || {};
      const ctxPct = Number(ac.contextUsedPct);
      const longestMin = computeLongestRunningMin(lastSyncPayload.rawRunningList, now);
      const anomCount = Number(ac.sessionAnomalyCount || 0);
      const tps = Number(ac.latestTokPerSec || 0);
      const safetyAlerts = Array.isArray(lastSyncPayload.telemetry?.safetyMonitor?.alerts)
        ? lastSyncPayload.telemetry.safetyMonitor.alerts
        : [];

      let trigger = null;
      if (Number.isFinite(ctxPct) && ctxPct >= 40) {
        trigger = {
          key: `ctx:${Math.floor(ctxPct / 15)}`,
          cooldownMs: 12 * 60_000,
          eventKey: 'contextHigh',
          localMsg: `Context đã đạt ${Math.round(ctxPct)}% — nên chạy /compact để nén ngữ cảnh.`,
          tone: ctxPct >= 70 ? 'warn' : 'info',
        };
      } else if (longestMin >= 4) {
        trigger = {
          key: `long:${Math.floor(longestMin / 4)}`,
          cooldownMs: 10 * 60_000,
          eventKey: 'longRunning',
          localMsg: `Agent đang chạy liên tục ${longestMin}p — kiểm tra xem có tool bị treo hoặc cần tách nhỏ.`,
          tone: 'warn',
        };
      } else if (anomCount > 0 || safetyAlerts.length > 0 || (tps > 0 && tps < 15)) {
        trigger = {
          key: `anom:${anomCount}:${safetyAlerts.length}:${tps > 0 && tps < 15 ? 'slow' : 'ok'}`,
          cooldownMs: 10 * 60_000,
          eventKey: 'anomalyDetected',
          localMsg:
            anomCount > 0
              ? `Phát hiện ${anomCount} bất thường phiên — kiểm tra lỗi hoặc đổi model/pool.`
              : safetyAlerts.length > 0
                ? 'Cảnh báo kiểm tra an toàn/429 tăng — cân nhắc đổi model hoặc giảm tải.'
                : `Tốc độ giảm còn ${Math.round(tps)} tok/s — cân nhắc đổi model nhanh hơn.`,
          tone: 'warn',
        };
      }

      if (trigger) {
        const prevAt = proactiveCooldowns.get(trigger.key) || 0;
        if (now - prevAt >= trigger.cooldownMs) {
          proactiveCooldowns.set(trigger.key, now);
          firedAutoThisTick = true;
          showTemporaryAlert({ message: trigger.localMsg, tone: trigger.tone, durationMs: 7500 });
          const minGapMs = Math.max(60_000, Number(aiCfg?.minIntervalSec || 60) * 1000);
          if (aiCfg?.enabled && now - lastProactiveAiAt >= minGapMs) {
            lastProactiveAiAt = now;
            const seq = ++aiSeq;
            void callMascotAiAction('generate', {
              purpose: 'line',
              packId,
              tone,
              facts: buildTelemetryFacts(lastSyncPayload.telemetry, lastSyncPayload.rawRunningList, {
                eventKey: trigger.eventKey,
              }),
            })
              .then((res) => {
                if (seq === aiSeq && Date.now() >= suppressAutoAlertsUntil && res?.ok && res.text) {
                  showTemporaryAlert({ message: res.text, tone: trigger.tone, durationMs: 8500 });
                }
              })
              .catch(() => {});
          }
        }
      }
    }

    if (aiCfg?.enabled && autoMin > 0 && packId !== 'default') {
      if (now - lastAutoNotifyAt >= autoMin * 60_000) {
        lastAutoNotifyAt = now;
        if (!isSuppressed && !firedAutoThisTick) {
          const seq = ++aiSeq;
          void callMascotAiAction('generate', {
            purpose: 'line',
            packId,
            tone,
            facts: buildTelemetryFacts(lastSyncPayload.telemetry, lastSyncPayload.rawRunningList, {
              eventKey: 'periodic_check',
            }),
          })
            .then((res) => {
              if (seq === aiSeq && Date.now() >= suppressAutoAlertsUntil && res?.ok && res.text) {
                showTemporaryAlert({ message: res.text, tone: 'info', durationMs: 8000 });
              }
            })
            .catch(() => {});
        }
      }
    }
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
      askBtn.removeEventListener('click', onAskBtnClick);
      bubbleCloseBtn.removeEventListener('click', onBubbleCloseClick);
      bubbleEl.removeEventListener('click', onBubbleClick);
      root.remove();
    },
  };
}
