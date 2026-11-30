import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeThemePack,
  normalizeThemePackReducedMotion,
  normalizeThemePackTone,
} from '../shared/settings-normalization.mjs';
import { setI18nLanguage, setI18nThemePack, t } from '../src/i18n/index.js';
import {
  THEME_PACK_REGISTRY,
  resolveThemePackIcon,
  resolveThemePackEvent,
} from '../src/themepacks/registry.js';
import {
  processQuotaThemePackEvents,
  triggerThemePackPreviewEvent,
} from '../src/themepacks/eventTracker.js';
import { uiStore } from '../src/store/uiStore.js';

test('Theme Pack settings normalize cleanly with safe defaults', () => {
  assert.equal(normalizeThemePack('tensei-slime'), 'tensei-slime');
  assert.equal(normalizeThemePack('unknown-pack'), 'default');
  assert.equal(normalizeThemePackTone('light'), 'light');
  assert.equal(normalizeThemePackTone('full'), 'full');
  assert.equal(normalizeThemePackTone('invalid'), 'full');
  assert.equal(normalizeThemePackReducedMotion(true), true);
  assert.equal(normalizeThemePackReducedMotion('true'), true);
  assert.equal(normalizeThemePackReducedMotion(false), false);
});

test('Tensei Slime pack overrides strings in light & full tones and falls back to vi-VN', () => {
  setI18nLanguage('vi-VN');
  setI18nThemePack('default', 'full', false);
  assert.equal(t('nav.overview'), 'Trực tiếp');
  assert.equal(t('fmt.resetSoon'), 'Sắp đặt lại');
  assert.equal(resolveThemePackIcon('pulse'), null);

  setI18nThemePack('tensei-slime', 'light', false);
  assert.equal(t('nav.overview'), 'Thẩm Định');
  assert.equal(t('fmt.resetSoon'), 'Sắp tiến hóa');
  assert.equal(t('settings.saved'), 'Đã lưu');
  assert.ok(Array.isArray(resolveThemePackIcon('pulse')), 'Slime overrides pulse icon');

  setI18nThemePack('tensei-slime', 'full', false);
  assert.equal(t('fmt.resetSoon'), 'Thông báo: Sắp tiến hóa!');
  assert.equal(t('fmt.resetMins', { m: 5 }), 'Cận kề tiến hóa: còn 5p');
  assert.ok(t('header.statusLive').includes('Ciel'));

  setI18nThemePack('default', 'full', false);
});

test('All 6 custom Theme Packs resolve strings, icons, and reset events', () => {
  setI18nLanguage('vi-VN');
  const packs = [
    ['tensei-slime', 'Ciel'],
    ['arknights-endfield', 'Endfield'],
    ['honkai-star-rail', 'Astral'],
    ['lol', 'Hextech'],
    ['dota-2', 'Dota 2'],
    ['tu-tien', 'Thiên'],
  ];
  for (const [id, keyword] of packs) {
    assert.equal(normalizeThemePack(id), id);
    setI18nThemePack(id, 'full', true);
    assert.ok(
      t('app.title').toLowerCase().includes(keyword.toLowerCase()),
      `${id} app.title includes ${keyword}`
    );
    assert.ok(Array.isArray(resolveThemePackIcon('pulse')), `${id} overrides pulse icon`);
    const ev = resolveThemePackEvent('resetDone5h', { pool: 'Gemini' });
    assert.ok(ev && ev.message.length > 5, `${id} resolves resetDone5h event`);
  }
  setI18nThemePack('default', 'full', false);
});

test('Non-Slime packs have zero Ciel/Slime leaks and Endfield uses authentic lore terms', () => {
  const nonSlimeIds = ['arknights-endfield', 'honkai-star-rail', 'lol', 'dota-2', 'tu-tien'];
  const forbidden = /(ciel|rimuru|slime|đại hiền|ma tố)/i;
  for (const id of nonSlimeIds) {
    const pack = THEME_PACK_REGISTRY[id];
    const allTexts = [
      ...Object.values(pack.strings.light),
      ...Object.values(pack.strings.full),
      ...Object.values(pack.events).flatMap((ev) => [
        ev.light.message,
        ev.light.detail,
        ev.full.message,
        ev.full.detail,
      ]),
    ];
    assert.ok(Object.keys(pack.strings.light).length >= 120, `${id} has >= 120 localized keys`);
    for (const txt of allTexts) {
      assert.equal(forbidden.test(txt), false, `${id} leaked Slime term in: ${txt}`);
    }
  }

  setI18nThemePack('arknights-endfield', 'full', true);
  assert.ok(t('nav.overview').includes('Lõi Giao Thức'));
  assert.ok(t('header.scopeAll').includes('Cán viên'));
  assert.ok(t('ctx.ch.userInput').includes('Quản Lý Viên'));
  setI18nThemePack('default', 'full', false);
});

test('Tensei Slime reset event tracker emits Ciel toast on 5h reset transition', () => {
  setI18nThemePack('tensei-slime', 'full', true);
  uiStore.setState({ toast: null });

  const ev = resolveThemePackEvent('resetDone5h', { pool: 'Gemini' });
  assert.ok(ev.message.includes('Tiến hóa hoàn tất'));

  assert.equal(triggerThemePackPreviewEvent('resetDone5h'), true);
  const previewToast = uiStore.getState().toast;
  assert.ok(previewToast && previewToast.message.includes('Tiến hóa hoàn tất'));

  uiStore.setState({ toast: null });
  const t0 = Date.now() + 60_000;
  processQuotaThemePackEvents({
    pools: [
      {
        poolKey: 'TestPool',
        poolLabel: 'Gemini',
        usedPct: 80,
        resetTime: new Date(t0).toISOString(),
      },
    ],
  });
  processQuotaThemePackEvents({
    pools: [
      {
        poolKey: 'TestPool',
        poolLabel: 'Gemini',
        usedPct: 0,
        resetTime: new Date(t0 + 5 * 3600_000).toISOString(),
      },
    ],
  });
  const resetToast = uiStore.getState().toast;
  assert.ok(resetToast && resetToast.message.includes('Gemini'));

  setI18nThemePack('default', 'full', false);
});

test('Mọi gói không còn lọt chuỗi Subagent/Swarm gốc ở live.act và quotaLow kích hoạt ở 80% đã dùng', async () => {
  const { LOW_QUOTA_USED_PCT } = await import('../src/themepacks/eventTracker.js');
  assert.equal(LOW_QUOTA_USED_PCT, 80);
  const keys = [
    'live.act.waiting_subagent', 'live.act.waiting_swarm', 'live.act.send_message',
    'live.act.manage_subagents', 'live.act.swarm_add', 'live.act.swarm_kill',
    'live.act.manage_task', 'live.act.schedule', 'live.act.ask_question',
    'live.act.mcp_tool', 'live.act.tool_call', 'live.act.starting', 'live.killedWithSteps',
  ];
  for (const id of Object.keys(THEME_PACK_REGISTRY)) {
    const pack = THEME_PACK_REGISTRY[id];
    if (!pack?.strings) continue;
    for (const tone of ['light', 'full']) {
      for (const k of keys) {
        const v = pack.strings[tone][k];
        assert.ok(v, `${id}/${tone} thiếu ${k}`);
        assert.equal(/subagent|swarm/i.test(v), false, `${id}/${tone} ${k} lọt thuật ngữ gốc: ${v}`);
      }
    }
  }
  setI18nThemePack('tu-tien', 'full', true);
  assert.equal(t('live.act.waiting_subagent'), 'Đang chờ Phân thân hồi âm');
  setI18nThemePack('default', 'full', false);
});
