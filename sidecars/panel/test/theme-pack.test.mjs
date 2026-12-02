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

test('Cảnh báo quota tuần (<= 20% còn lại) và Mascot AI 2 cơ chế + log tiêu hao riêng', async () => {
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { normalizeMascotAi } = await import('../shared/settings-normalization.mjs');
  const {
    runMascotAi,
    setMascotAiKey,
    getMascotAiUsageSummary,
    clearMascotAiUsageLog,
  } = await import('../backend/mascot-ai.mjs');

  const tmpDir = mkdtempSync(join(tmpdir(), 'um-mascot-ai-'));
  const secretFile = join(tmpDir, 'mascot-ai-secret.json');
  const usageFile = join(tmpDir, 'mascot-ai-usage.json');

  try {
    // 1. Exhausted (100% used / 0% remaining) pool MUST NOT emit low-quota toast; 82% used (18% remaining) MUST emit
    setI18nThemePack('tu-tien', 'full', true);
    uiStore.setState({ toast: null });
    processQuotaThemePackEvents({
      pools: [
        {
          poolKey: 'ExhaustedTestPool',
          poolLabel: 'ExhaustedPool',
          usedPct: 100,
          weeklyUsedPct: 100,
        },
      ],
    });
    assert.equal(uiStore.getState().toast, null, 'Exhausted 0% pool does not emit low quota toast');

    processQuotaThemePackEvents({
      pools: [
        {
          poolKey: 'WeeklyTestPool',
          poolLabel: 'Claude',
          usedPct: 10,
          weeklyUsedPct: 82,
        },
      ],
    });
    const wkToast = uiStore.getState().toast;
    assert.ok(wkToast && wkToast.message.includes('Claude (Tuần)'), 'Weekly low quota toast emitted');
    setI18nThemePack('default', 'full', false);

    // 2. Mascot AI normalization, dual-mode switch, schedule/quota guards & dedicated usage log
    const cfg = normalizeMascotAi({ enabled: true, mode: 'cli', startHour: 9, endHour: 18, maxCallsPerHour: 10 });
    assert.equal(cfg.enabled, true);
    assert.equal(cfg.mode, 'cli');

    clearMascotAiUsageLog(usageFile);
    setMascotAiKey('AIzaTestKey1234567890', secretFile);
    const baseTs = new Date(2026, 10, 30, 14, 0, 0).getTime();

    const apiRes = await runMascotAi(
      {
        purpose: 'line',
        packId: 'tu-tien',
        tone: 'full',
        facts: { event: 'quotaLow', pool: 'Claude (Tuần)', remainingPct: 45, weeklyRemainingPct: 18 },
      },
      { mascotAi: { enabled: true, mode: 'api-key', model: 'gemini-4-hydrogen', scheduleEnabled: true, startHour: 8, endHour: 22 } },
      {
        now: baseTs,
        secretFile,
        usageFile,
        callApiKey: async () => ({
          output_text: 'Linh mạch tuần sắp cạn, Đạo Hữu nên tiết kiệm linh lực.',
          usage: { total_input_tokens: 120, total_output_tokens: 24, total_thought_tokens: 0, total_tokens: 144 },
        }),
      }
    );
    const apiBody = JSON.parse(apiRes.body);
    assert.equal(apiBody.ok, true);
    assert.equal(apiBody.usage.totalTokens, 144);

    const cliRes = await runMascotAi(
      {
        purpose: 'ask',
        packId: 'tu-tien',
        tone: 'light',
        question: 'Tình trạng quota?',
        facts: { remainingPct: 45, weeklyRemainingPct: 18 },
      },
      { mascotAi: { enabled: true, mode: 'cli', model: 'gemini-4-hydrogen' } },
      {
        now: baseTs + 10_000,
        secretFile,
        usageFile,
        callCli: async () => ({
          steps: [{ type: 'model_output', content: [{ type: 'text', text: '5g còn 45%, tuần còn 18%.' }] }],
          usage: { total_input_tokens: 90, total_output_tokens: 15, total_tokens: 105 },
        }),
      }
    );
    const cliBody = JSON.parse(cliRes.body);
    assert.equal(cliBody.ok, true);

    // Out of schedule guard
    const offHoursRes = await runMascotAi(
      { purpose: 'line', packId: 'tu-tien', facts: { remainingPct: 50 } },
      { mascotAi: { enabled: true, mode: 'cli', scheduleEnabled: true, startHour: 8, endHour: 12 } },
      {
        now: baseTs + 20_000,
        secretFile,
        usageFile,
        callCli: async () => { throw new Error('should not call'); },
      }
    );
    assert.equal(JSON.parse(offHoursRes.body).reason, 'out_of_schedule');

    // Dedicated usage log captures both real calls + recorded skip & token breakdown
    const summary = getMascotAiUsageSummary({ now: baseTs + 20_000, usageFile });
    assert.equal(summary.total.calls, 3);
    assert.equal(summary.total.okCalls, 2);
    assert.equal(summary.total.inputTokens, 210);
    assert.equal(summary.total.outputTokens, 39);
    assert.equal(summary.total.totalTokens, 249);
    assert.equal(summary.byPurpose.line.calls, 2);
    assert.equal(summary.byPurpose.ask.calls, 1);
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('custom-profile.json lưu nhẹ và tự động khôi phục themePack + mascotAi khi settings.json mất key custom', async () => {
  const { mkdtempSync, rmSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { loadSettings, saveCustomProfile } = await import('../backend/config.mjs');

  const dir = mkdtempSync(join(tmpdir(), 'um-profile-'));
  try {
    const sPath = join(dir, 'settings.json');
    const pPath = join(dir, 'custom-profile.json');
    saveCustomProfile(
      {
        themePack: 'tu-tien',
        themePackTone: 'full',
        themePackReducedMotion: true,
        windowMountMode: 'composer-top',
        mascotAi: { enabled: true, mode: 'cli', autoNotifyIntervalMin: 5 },
      },
      pPath
    );
    // Giả lập settings.json bị bản chính chủ ghi đè mất các key custom
    writeFileSync(sPath, JSON.stringify({ language: 'vi-VN' }), 'utf8');
    const restored = loadSettings(sPath, pPath);
    assert.equal(restored.themePack, 'tu-tien');
    assert.equal(restored.themePackReducedMotion, true);
    assert.equal(restored.windowMountMode, 'composer-top');
    assert.equal(restored.mascotAi.enabled, true);
    assert.equal(restored.mascotAi.mode, 'cli');
    assert.equal(restored.mascotAi.autoNotifyIntervalMin, 5);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('listMascotAiModels tải danh sách model cho cả api-key và cli', async () => {
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { listMascotAiModels, setMascotAiKey } = await import('../backend/mascot-ai.mjs');

  const tmpDir = mkdtempSync(join(tmpdir(), 'um-mascot-models-'));
  const secretFile = join(tmpDir, 'mascot-ai-secret.json');
  try {
    setMascotAiKey('AIzaTestKey1234567890', secretFile);
    const apiRes = await listMascotAiModels(
      { mascotAi: { mode: 'api-key' } },
      {
        secretFile,
        listApiKey: async () => [{ id: 'gemini-4-hydrogen', displayName: 'Gemini 4 Hydrogen' }],
      }
    );
    const apiBody = JSON.parse(apiRes.body);
    assert.equal(apiBody.ok, true);
    assert.equal(apiBody.models[0].id, 'gemini-4-hydrogen');

    const cliRes = await listMascotAiModels(
      { mascotAi: { mode: 'cli' } },
      {
        secretFile,
        listCli: async () => [{ id: 'gemini-3.8-flash-n', displayName: 'Gemini 3.8 Flash' }],
      }
    );
    const cliBody = JSON.parse(cliRes.body);
    assert.equal(cliBody.ok, true);
    assert.equal(cliBody.models[0].id, 'gemini-3.8-flash-n');
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});
