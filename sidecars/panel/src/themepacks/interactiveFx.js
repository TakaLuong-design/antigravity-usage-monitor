/**
 * @fileoverview Interactive visual micro-effects & floating mascot companion for Theme Packs.
 * - Click magicule ripple + radial sparkle burst (auto-cleaned, GPU-composited)
 * - Floating interactive mascot companion button (squish/bounce + voice-line toast on click)
 * - Automatically pauses/disables animations when `themePackReducedMotion` is enabled
 */

import { showUiToast } from '../store/uiStore.js';
import { getActiveThemePackState } from './registry.js';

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
