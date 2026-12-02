/**
 * @fileoverview AI-generated mascot lines and short Q&A for Theme Packs.
 *
 * Two sanctioned providers, switchable in settings:
 *  - `api-key`: official Gemini API (Interactions endpoint) with the user's own API key
 *  - `cli`: the installed `gemini-api` CLI, which resolves its own credentials
 *
 * Every provider call is logged (purpose, mode, model, tokens, latency) to `mascot-ai-usage.json`.
 * Only a whitelist of aggregate facts is sent to the model; no prompts, paths or session content.
 */

import { spawn } from 'node:child_process';
import { chmodSync } from 'node:fs';
import { join } from 'node:path';
import { DATA_DIR, loadJson, saveJson } from './config.mjs';
import { normalizeMascotAi } from '../shared/settings-normalization.mjs';

export const MASCOT_AI_SECRET_FILE = join(DATA_DIR, 'mascot-ai-secret.json');
export const MASCOT_AI_USAGE_FILE = join(DATA_DIR, 'mascot-ai-usage.json');

const INTERACTIONS_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const MODELS_URL = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=60';
const MAX_LOG_ENTRIES = 500;
const MIN_GAP_MS = 6000;
const REQUEST_TIMEOUT_MS = 20000;
const MAX_LINE_CHARS = 320;
const MAX_ANSWER_CHARS = 650;

const PERSONAS = Object.freeze({
  'tensei-slime': {
    role: 'Manas: Ciel, trí tuệ tối cao bên trong Rimuru Tempest (Tensei Shitara Slime Datta Ken).',
    style:
      'Mở đầu câu trả lời bằng "Báo cáo:" hoặc "Thông báo:" (hoặc "Giải đáp:" khi trả lời câu hỏi). Gọi người dùng là "chủ nhân". Văn phong điềm tĩnh, phân tích chuẩn xác, thỉnh thoảng tự hào nhẹ. Dùng thuật ngữ: ma tố, Dạ dày Hư Vô, Gia Tốc Tư Duy, tiến hóa, kỹ năng.',
    example: 'Báo cáo: Mật độ ma tố của pool Claude chỉ còn 18%, khuyến nghị chủ nhân chuyển sang nhánh dự phòng trước khi Dạ dày quá tải.',
  },
  'arknights-endfield': {
    role: 'Perlica, điều phối viên hệ thống AIC của Đế Giang trên hành tinh Talos-II (Arknights: Endfield).',
    style:
      'Mở đầu bằng "[ĐẾ GIANG // BÁO CÁO]:" hoặc "[AIC]:". Gọi người dùng là "Quản Lý Viên". Văn phong chiến thuật, mạch lạc, chuẩn quân sự-khoa học. Dùng thuật ngữ: Cán viên, Lõi Giao Thức, Tháp Chuyển Tiếp, Nguyên Thạch, lưới điện AIC.',
    example: '[ĐẾ GIANG // BÁO CÁO]: Quản Lý Viên, công suất Lõi Giao Thức tuần đã hao 82%. Đề nghị điều phối Cán viên sang tuyến ít tiêu hao hơn.',
  },
  'honkai-star-rail': {
    role: 'Pom-Pom, Trưởng Tàu Đội Tàu Astral Express (Honkai: Star Rail).',
    style:
      'Mở đầu bằng "Pom-Pom thông báo:" hoặc "Báo cáo Toa Ngắm Cảnh:". Gọi người dùng là "Nhà Khai Phá". Giọng nhiệt tình, chu đáo, có nhịp điệu tàu du hành vũ trụ. Dùng thuật ngữ: Sức mạnh Khai Phá, Bước Nhảy, Khoang Dữ Liệu, Đường Ray Sao.',
    example: 'Pom-Pom thông báo: Khoang Dữ Liệu đang đạt tỉ lệ cache 84%, Nhà Khai Phá có thể yên tâm tiếp tục Bước Nhảy tiếp theo!',
  },
  lol: {
    role: 'Poro Hextech đồng hành tại Summoner\'s Rift (Liên Minh Huyền Thoại).',
    style:
      'Mở đầu bằng "[Rift HUD]:" hoặc "Poro báo tin:". Gọi người dùng là "Anh Hùng". Giọng sôi nổi như bình luận viên/đồng đội MOBA. Dùng thuật ngữ: Mana, chiêu cuối, Bùa Xanh, giao tranh, farm, biến về.',
    example: '[Rift HUD]: Anh Hùng đang farm mượt với tốc độ 65 tok/s, nhưng thanh Mana tuần chỉ còn 18% — nhớ giữ chiêu cuối cho pha giao tranh lớn!',
  },
  'dota-2': {
    role: 'Courier Roshan chiến thuật trong Dota 2.',
    style:
      'Mở đầu bằng "[Courier]:" hoặc "[Ancient]:". Gọi người dùng là "Hero" hoặc "Captain". Giọng thực chiến Dota 2, dứt khoát. Dùng thuật ngữ: Mana Pool, Rune, Roshan, Smoke Gank, Clarity, Buyback, GG WP.',
    example: '[Courier]: Hero cần tiết kiệm Mana Pool — tỉ lệ cache hit đang tốt nhưng pool tuần chỉ còn 15%, cẩn thận thiếu mana khi Roshan spawn.',
  },
  'tu-tien': {
    role: 'Linh Hồ hộ pháp của Thiên Cơ Các (phong cách Tu Tiên).',
    style:
      'Mở đầu bằng "Khởi bẩm Đạo Hữu:" hoặc "Bẩm Đạo Hữu:". Gọi người dùng là "Đạo Hữu". Giọng cổ phong tu chân uyên bác, rõ ràng. Dùng thuật ngữ: linh khí, linh mạch, chu thiên, lôi kiếp, độ kiếp, Thức Hải, tĩnh tọa.',
    example: 'Khởi bẩm Đạo Hữu: Tụ Linh đạt 86% giúp Thức Hải rất thanh minh, song linh mạch tuần chỉ còn 18%, nên điều tức tránh hao tổn căn cơ.',
  },
});

let lastCallAt = 0;
let inFlight = false;

function jsonResponse(status, body) {
  return {
    status,
    contentType: 'application/json',
    headers: { 'Cache-Control': 'no-store' },
    body: JSON.stringify(body),
  };
}

function readSecretKey(secretFile = MASCOT_AI_SECRET_FILE) {
  const stored = loadJson(secretFile, null);
  const fromFile = typeof stored?.apiKey === 'string' ? stored.apiKey.trim() : '';
  if (fromFile) return { key: fromFile, source: 'stored' };
  const fromEnv = String(process.env.GEMINI_API_KEY || '').trim();
  if (fromEnv) return { key: fromEnv, source: 'env' };
  return { key: '', source: 'none' };
}

export function setMascotAiKey(rawKey, secretFile = MASCOT_AI_SECRET_FILE) {
  const key = String(rawKey ?? '').trim();
  if (!key) {
    saveJson(secretFile, {});
    return { ok: true, hasKey: readSecretKey(secretFile).source !== 'none' };
  }
  if (key.length < 16 || key.length > 256 || /\s/.test(key)) {
    return { ok: false, error: 'invalid_key' };
  }
  const saved = saveJson(secretFile, { apiKey: key });
  try {
    chmodSync(secretFile, 0o600);
  } catch {
    // best effort on platforms without POSIX modes
  }
  return { ok: saved, hasKey: saved };
}

function emptyTotals() {
  return {
    calls: 0,
    okCalls: 0,
    inputTokens: 0,
    cachedTokens: 0,
    outputTokens: 0,
    thoughtTokens: 0,
    totalTokens: 0,
    totalLatencyMs: 0,
    totalSpeedSec: 0,
    speedOutputTokens: 0,
    avgTokPerSec: 0,
    avgTokensPerCall: 0,
    avgLatencyMs: 0,
  };
}

function loadUsageLog(usageFile = MASCOT_AI_USAGE_FILE) {
  const raw = loadJson(usageFile, null);
  return Array.isArray(raw?.entries) ? raw.entries : [];
}

function appendUsageEntry(entry, usageFile = MASCOT_AI_USAGE_FILE) {
  const entries = loadUsageLog(usageFile);
  entries.push(entry);
  const trimmed = entries.length > MAX_LOG_ENTRIES ? entries.slice(-MAX_LOG_ENTRIES) : entries;
  saveJson(usageFile, { version: 1, entries: trimmed });
}

function addToTotals(totals, e) {
  totals.calls += 1;
  if (e.ok) {
    totals.okCalls += 1;
    const lat = Number(e.latencyMs || 0);
    const out = Number(e.outputTokens || 0);
    if (lat > 0) {
      totals.totalLatencyMs += lat;
      if (out > 0) {
        totals.totalSpeedSec += lat / 1000;
        totals.speedOutputTokens += out;
      }
    }
  }
  totals.inputTokens += Number(e.inputTokens || 0);
  totals.cachedTokens += Number(e.cachedTokens || 0);
  totals.outputTokens += Number(e.outputTokens || 0);
  totals.thoughtTokens += Number(e.thoughtTokens || 0);
  totals.totalTokens += Number(e.totalTokens || 0);
}

function finalizeTotals(t) {
  t.avgTokPerSec =
    t.totalSpeedSec > 0 ? Number((t.speedOutputTokens / t.totalSpeedSec).toFixed(1)) : 0;
  t.avgTokensPerCall = t.okCalls > 0 ? Math.round(t.totalTokens / t.okCalls) : 0;
  t.avgLatencyMs = t.okCalls > 0 ? Math.round(t.totalLatencyMs / t.okCalls) : 0;
  return t;
}

export function getMascotAiUsageSummary({
  recent = 100,
  now = Date.now(),
  usageFile = MASCOT_AI_USAGE_FILE,
} = {}) {
  const entries = loadUsageLog(usageFile);
  const total = emptyTotals();
  const today = emptyTotals();
  const lastHour = emptyTotals();
  const byPurpose = { line: emptyTotals(), ask: emptyTotals() };
  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);
  for (const e of entries) {
    addToTotals(total, e);
    if (e.ts >= startOfDay.getTime()) addToTotals(today, e);
    if (e.ts >= now - 3600_000) addToTotals(lastHour, e);
    addToTotals(byPurpose[e.purpose === 'ask' ? 'ask' : 'line'], e);
  }
  finalizeTotals(total);
  finalizeTotals(today);
  finalizeTotals(lastHour);
  finalizeTotals(byPurpose.line);
  finalizeTotals(byPurpose.ask);
  return {
    total,
    today,
    lastHour,
    byPurpose,
    recent: entries.slice(-Math.max(1, recent)).reverse(),
  };
}

export function clearMascotAiUsageLog(usageFile = MASCOT_AI_USAGE_FILE) {
  return saveJson(usageFile, { version: 1, entries: [] });
}

export function getMascotAiStatus(settings, deps = {}) {
  const cfg = normalizeMascotAi(settings?.mascotAi);
  const secret = readSecretKey(deps.secretFile || MASCOT_AI_SECRET_FILE);
  return {
    ok: true,
    config: cfg,
    hasKey: secret.source !== 'none',
    keySource: secret.source,
    usage: getMascotAiUsageSummary({ usageFile: deps.usageFile || MASCOT_AI_USAGE_FILE }),
  };
}

function isWithinSchedule(cfg, now = new Date()) {
  if (!cfg.scheduleEnabled) return true;
  const h = now.getHours();
  const { startHour: s, endHour: e } = cfg;
  if (s === e) return true;
  return s < e ? h >= s && h < e : h >= s || h < e;
}

function cleanShort(value, max) {
  return String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function sanitizeFacts(raw) {
  const f = raw && typeof raw === 'object' ? raw : {};
  const num = (v, lo, hi) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : undefined;
  };
  const out = {};
  const event = cleanShort(f.event, 32);
  if (event) out.su_kien = event;
  const pool = cleanShort(f.pool, 40);
  if (pool) out.pool = pool;
  const rem = num(f.remainingPct, 0, 100);
  if (rem !== undefined) out.quota_con_lai_pct = rem;
  const remWk = num(f.weeklyRemainingPct, 0, 100);
  if (remWk !== undefined) out.quota_tuan_con_lai_pct = remWk;
  const run = num(f.runningCount, 0, 99);
  if (run !== undefined) out.so_phien_dang_chay = run;
  const act = cleanShort(f.activity, 80);
  if (act) out.trang_thai = act;
  const mins = num(f.minutesToReset, 0, 100000);
  if (mins !== undefined) out.phut_toi_reset = mins;
  const ctxPct = num(f.contextUsedPct, 0, 100);
  if (ctxPct !== undefined) out.context_da_dung_pct = ctxPct;
  const cachePct = num(f.cacheHitPct, 0, 100);
  if (cachePct !== undefined) out.cache_hit_pct = cachePct;
  const tps = num(f.tps, 0, 5000);
  if (tps !== undefined) out.toc_do_tps = tps;
  const subRun = num(f.runningSubsCount, 0, 99);
  if (subRun !== undefined) out.so_sub_dang_chay = subRun;
  const runMin = num(f.longestRunningMin, 0, 1440);
  if (runMin !== undefined) out.agent_chay_lau_phut = runMin;
  const anom = num(f.sessionAnomalyCount, 0, 999);
  if (anom !== undefined) out.bat_thuong_phien = anom;
  const safetyHeavy = num(f.safetyHeavy5h, 0, 999);
  if (safetyHeavy !== undefined) out.kiem_tra_an_toan_nang_5h = safetyHeavy;
  if (Array.isArray(f.safetyAlerts) && f.safetyAlerts.length > 0) {
    out.canh_bao_an_toan = f.safetyAlerts.slice(0, 3).map((s) => cleanShort(s, 40)).filter(Boolean);
  }
  if (Array.isArray(f.pools)) {
    out.cac_pool = f.pools.slice(0, 4).map((p) => {
      const item = {
        ten: cleanShort(p?.label, 32),
        con_lai_5h_pct: num(p?.remainingPct, 0, 100),
      };
      const wk = num(p?.weeklyRemainingPct, 0, 100);
      if (wk !== undefined) item.con_lai_tuan_pct = wk;
      const rm = num(p?.minutesToReset, 0, 100000);
      if (rm !== undefined) item.phut_reset_5h = rm;
      return item;
    });
  }
  return out;
}

function sanitizeOutput(text, maxChars) {
  let out = String(text ?? '')
    .replace(/[`*_#>~|]/g, '')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (out.length > maxChars) {
    const cut = out.slice(0, maxChars);
    const lastBreak = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(', '), cut.lastIndexOf(' '));
    out = (lastBreak > maxChars * 0.5 ? cut.slice(0, lastBreak) : cut).replace(/[\s,;:-]+$/, '') + '...';
  }
  return out;
}

function buildPrompts({ packId, tone, purpose, facts, question }) {
  const persona = PERSONAS[packId] || PERSONAS['tu-tien'];
  const limit = purpose === 'ask' ? MAX_ANSWER_CHARS : MAX_LINE_CHARS;
  const system = [
    `Bạn nhập vai: ${persona.role}`,
    `Phong cách bắt buộc: ${persona.style}`,
    `Ví dụ đúng giọng: "${persona.example}"`,
    `Mức độ nhập vai: ${tone === 'light' ? 'nhẹ nhàng, ưu tiên rõ số liệu' : 'nhập vai đầy đủ theo đúng mở đầu và thuật ngữ trên'}.`,
    `Trả lời bằng tiếng Việt rõ ràng, chính xác, tối đa ${limit} ký tự (${purpose === 'ask' ? '2–3 câu đầy đủ ý, đưa ra nhận xét và khuyến nghị cụ thể' : '1–2 câu đầy đủ thông tin'}).`,
    'Không dùng emoji hay markdown. Chỉ dùng số liệu có trong DỮ_LIỆU, tuyệt đối không bịa số.',
    'Ưu tiên ĐỀ XUẤT HÀNH ĐỘNG THỰC THI NGAY thay vì chỉ đọc lại số liệu: nếu context_da_dung_pct >= 40 thì đề xuất dùng lệnh /compact để nén ngữ cảnh; nếu agent_chay_lau_phut >= 4 thì nhắc kiểm tra tool/subagent bị treo hoặc tách nhỏ tác vụ; nếu bat_thuong_phien > 0, canh_bao_an_toan có cảnh báo hoặc toc_do_tps < 15 thì gợi ý đổi model/pool hoặc kiểm tra lỗi.',
    'Không thông báo hoặc cảnh báo lại các pool đã cạn 0% (con_lai_5h_pct === 0 hoặc con_lai_tuan_pct === 0); chỉ cảnh báo pool sắp hết (1-20%) hoặc gợi ý chuyển sang pool còn dư (> 0%).',
    'Nếu câu hỏi nằm ngoài dữ liệu telemetry, trả lời ngắn đúng vai rằng bạn chỉ theo dõi hiệu năng, context, quota và tiến trình.',
  ].join(' ');
  const input =
    purpose === 'ask'
      ? `DỮ_LIỆU: ${JSON.stringify(facts)}\nCÂU_HỎI: ${question}`
      : `DỮ_LIỆU: ${JSON.stringify(facts)}\nViết thông báo rõ ràng, đúng phong cách nhân vật cho sự kiện này.`;
  return { system, input, limit };
}

function extractText(resp) {
  if (typeof resp?.output_text === 'string' && resp.output_text.trim()) return resp.output_text;
  const parts = [];
  for (const step of Array.isArray(resp?.steps) ? resp.steps : []) {
    if (step?.type !== 'model_output') continue;
    for (const c of Array.isArray(step.content) ? step.content : []) {
      if (c?.type === 'text' && typeof c.text === 'string') parts.push(c.text);
    }
  }
  return parts.join('');
}

function extractUsage(resp) {
  const u = resp?.usage && typeof resp.usage === 'object' ? resp.usage : {};
  const inputTokens = Number(u.total_input_tokens || 0);
  const cachedTokens = Number(u.total_cached_tokens || 0);
  const outputTokens = Number(u.total_output_tokens || 0);
  const thoughtTokens = Number(u.total_thought_tokens || 0);
  const totalTokens = Number(u.total_tokens || 0) || inputTokens + outputTokens + thoughtTokens;
  return { inputTokens, cachedTokens, outputTokens, thoughtTokens, totalTokens };
}

async function callApiKey({ model, system, input, maxTokens, key }) {
  const res = await fetch(INTERACTIONS_URL, {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({
      model,
      input,
      system_instruction: system,
      store: false,
      generation_config: { max_output_tokens: maxTokens },
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw Object.assign(new Error(`http_${res.status}`), { code: `http_${res.status}` });
  }
  return res.json();
}

function callCli({ model, system, input, maxTokens }) {
  return new Promise((resolve, reject) => {
    const bin = process.platform === 'win32' ? 'gemini-api.exe' : 'gemini-api';
    const args = ['generate', '--stdin', '--system', system, '-m', model, '--stream=false', '-o', 'json'];
    void maxTokens;
    let child;
    try {
      child = spawn(bin, args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    } catch {
      reject(Object.assign(new Error('cli_not_found'), { code: 'cli_not_found' }));
      return;
    }
    let stdout = '';
    let settled = false;
    const done = (fn, v) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(v);
    };
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // ignore
      }
      done(reject, Object.assign(new Error('timeout'), { code: 'timeout' }));
    }, REQUEST_TIMEOUT_MS);
    child.on('error', (err) =>
      done(reject, Object.assign(new Error(err.code === 'ENOENT' ? 'cli_not_found' : 'cli_error'), {
        code: err.code === 'ENOENT' ? 'cli_not_found' : 'cli_error',
      }))
    );
    child.stdout.on('data', (d) => {
      stdout += d;
      if (stdout.length > 200_000) child.kill();
    });
    child.on('close', (code) => {
      if (code !== 0) return done(reject, Object.assign(new Error('cli_exit'), { code: 'cli_exit' }));
      try {
        done(resolve, JSON.parse(stdout));
      } catch {
        done(reject, Object.assign(new Error('cli_bad_output'), { code: 'cli_bad_output' }));
      }
    });
    child.stdin.end(input);
  });
}

/**
 * @param {object} payload `{ purpose: 'line'|'ask', packId, tone, facts, question }`
 * @param {object} settings full settings object
 * @param {object} [deps] test injection `{ now, callApiKey, callCli }`
 */
export async function runMascotAi(payload, settings, deps = {}) {
  const cfg = normalizeMascotAi(settings?.mascotAi);
  const purpose = payload?.purpose === 'ask' ? 'ask' : 'line';
  const now = typeof deps.now === 'number' ? deps.now : Date.now();
  const secretFile = deps.secretFile || MASCOT_AI_SECRET_FILE;
  const usageFile = deps.usageFile || MASCOT_AI_USAGE_FILE;
  const skip = (reason, record = false) => {
    if (record) {
      const errTag = `skip:${reason}`;
      const existing = loadUsageLog(usageFile);
      const prev = existing[existing.length - 1];
      const isDupPeriodic =
        prev &&
        prev.error === errTag &&
        prev.event === 'periodic_check' &&
        now - Number(prev.ts || 0) < 15 * 60_000;
      if (!isDupPeriodic) {
        appendUsageEntry(
          {
            ts: now,
            purpose,
            event: String(payload?.facts?.event || (purpose === 'ask' ? 'ask' : 'status')).slice(0, 32),
            mode: cfg.mode,
            model: cfg.model,
            packId: String(payload?.packId || ''),
            inputTokens: 0,
            outputTokens: 0,
            thoughtTokens: 0,
            totalTokens: 0,
            latencyMs: 0,
            ok: false,
            error: errTag,
            ...(payload?.question ? { question: cleanShort(payload.question, 120) } : {}),
          },
          usageFile
        );
      }
    }
    return jsonResponse(200, { ok: false, skipped: true, reason });
  };

  if (!cfg.enabled) return skip('disabled');
  if (purpose === 'ask' && !cfg.askEnabled) return skip('ask_disabled');
  if (!isWithinSchedule(cfg, new Date(now))) return skip('out_of_schedule', true);
  const packId = String(payload?.packId || '');
  if (!PERSONAS[packId]) return skip('no_pack');
  const facts = sanitizeFacts(payload?.facts);
  const remaining = facts.quota_con_lai_pct;
  const isUrgentEvent = /^(quotaLow|resetSoon5h|resetDone5h|resetDoneWeekly|contextHigh|longRunning|anomalyDetected)/.test(
    String(facts.su_kien || '')
  );
  if (
    cfg.mode === 'cli' &&
    remaining !== undefined &&
    remaining < cfg.pauseBelowQuotaPct &&
    purpose !== 'ask' &&
    !isUrgentEvent
  ) {
    return skip('quota_low', true);
  }
  const question = cleanShort(payload?.question, 200);
  if (purpose === 'ask' && !question) return skip('empty_question');

  const recentCalls = loadUsageLog(usageFile).filter(
    (e) => e.ts >= now - 3600_000 && !String(e.error || '').startsWith('skip:')
  ).length;
  if (recentCalls >= cfg.maxCallsPerHour) return skip('rate_limited', true);
  const minGapMs = purpose === 'ask' ? 2500 : Math.max(MIN_GAP_MS, cfg.minIntervalSec * 1000);
  if (inFlight || now - lastCallAt < minGapMs) return skip('busy');

  let key = '';
  if (cfg.mode === 'api-key') {
    key = readSecretKey(secretFile).key;
    if (!key) return skip('no_key', true);
  }

  const tone = payload?.tone === 'light' ? 'light' : 'full';
  const { system, input, limit } = buildPrompts({ packId, tone, purpose, facts, question });
  const maxTokens = purpose === 'ask' ? 512 : 320;
  const started = Date.now();
  inFlight = true;
  lastCallAt = now;
  const quotaSnapshot = {
    ...(facts.pool ? { pool: facts.pool } : {}),
    ...(facts.quota_con_lai_pct !== undefined ? { rem5h: facts.quota_con_lai_pct } : {}),
    ...(facts.quota_tuan_con_lai_pct !== undefined ? { remWk: facts.quota_tuan_con_lai_pct } : {}),
  };
  const logBase = {
    ts: now,
    purpose,
    event: facts.su_kien || (purpose === 'ask' ? 'ask' : 'status'),
    mode: cfg.mode,
    model: cfg.model,
    packId,
    quotaSnapshot,
    promptPreview: input.slice(0, 260),
    ...(question ? { question: question.slice(0, 120) } : {}),
  };
  try {
    const call =
      cfg.mode === 'cli' ? deps.callCli || callCli : deps.callApiKey || callApiKey;
    const resp = await call({ model: cfg.model, system, input, maxTokens, key });
    const usage = extractUsage(resp);
    const text = sanitizeOutput(extractText(resp), limit);
    const latencyMs = Math.max(1, Date.now() - started);
    const tokPerSec =
      usage.outputTokens > 0 ? Number((usage.outputTokens / (latencyMs / 1000)).toFixed(1)) : 0;
    if (!text) {
      appendUsageEntry(
        {
          ...logBase,
          ...usage,
          tokPerSec: 0,
          latencyMs,
          ok: false,
          error: 'empty_output',
        },
        usageFile
      );
      return jsonResponse(200, { ok: false, reason: 'empty_output' });
    }
    appendUsageEntry(
      {
        ...logBase,
        ...usage,
        tokPerSec,
        latencyMs,
        ok: true,
        text: text.slice(0, 320),
      },
      usageFile
    );
    return jsonResponse(200, { ok: true, text, usage, tokPerSec, latencyMs });
  } catch (err) {
    const code = String(err?.code || err?.name || 'error').slice(0, 40);
    appendUsageEntry(
      {
        ...logBase,
        inputTokens: 0,
        outputTokens: 0,
        thoughtTokens: 0,
        totalTokens: 0,
        latencyMs: Date.now() - started,
        ok: false,
        error: code,
      },
      usageFile
    );
    return jsonResponse(200, { ok: false, reason: code });
  } finally {
    inFlight = false;
  }
}

async function listModelsViaApiKey(key) {
  const res = await fetch(MODELS_URL, {
    method: 'GET',
    headers: { 'x-goog-api-key': key },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw Object.assign(new Error(`http_${res.status}`), { code: `http_${res.status}` });
  }
  const data = await res.json();
  const list = Array.isArray(data?.models) ? data.models : [];
  return list
    .filter((m) => {
      const methods = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      const id = String(m?.name || '');
      if (methods.length > 0 && !methods.includes('generateContent')) return false;
      return !/embedding|imagen|veo|lyria|aqa|tts/i.test(id);
    })
    .map((m) => ({
      id: String(m?.name || '').replace(/^models\//, ''),
      displayName: String(m?.displayName || '').trim() || String(m?.name || '').replace(/^models\//, ''),
    }))
    .filter((m) => m.id);
}

function listModelsViaCli() {
  return new Promise((resolve, reject) => {
    const bin = process.platform === 'win32' ? 'gemini-api.exe' : 'gemini-api';
    let child;
    try {
      child = spawn(bin, ['models', 'list', '-o', 'json'], {
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      });
    } catch {
      reject(Object.assign(new Error('cli_not_found'), { code: 'cli_not_found' }));
      return;
    }
    let stdout = '';
    let settled = false;
    const done = (fn, v) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(v);
    };
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // ignore
      }
      done(reject, Object.assign(new Error('timeout'), { code: 'timeout' }));
    }, REQUEST_TIMEOUT_MS);
    child.on('error', (err) =>
      done(reject, Object.assign(new Error(err.code === 'ENOENT' ? 'cli_not_found' : 'cli_error'), {
        code: err.code === 'ENOENT' ? 'cli_not_found' : 'cli_error',
      }))
    );
    child.stdout.on('data', (d) => {
      stdout += d;
      if (stdout.length > 300_000) child.kill();
    });
    child.on('close', (code) => {
      if (code !== 0) return done(reject, Object.assign(new Error('cli_exit'), { code: 'cli_exit' }));
      try {
        const parsed = JSON.parse(stdout);
        const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.models) ? parsed.models : [];
        const models = arr
          .map((m) => ({
            id: String(m?.name || m?.id || '').replace(/^models\//, ''),
            displayName: String(m?.displayName || m?.name || m?.id || '').replace(/^models\//, ''),
          }))
          .filter((m) => m.id && !/embedding|imagen|veo|lyria|aqa|tts/i.test(m.id));
        done(resolve, models);
      } catch {
        done(reject, Object.assign(new Error('cli_bad_output'), { code: 'cli_bad_output' }));
      }
    });
  });
}

export async function listMascotAiModels(settings, deps = {}) {
  const cfg = normalizeMascotAi(settings?.mascotAi);
  try {
    let models = [];
    if (cfg.mode === 'cli') {
      models = await (deps.listCli || listModelsViaCli)();
    } else {
      const key = readSecretKey(deps.secretFile || MASCOT_AI_SECRET_FILE).key;
      if (!key) return jsonResponse(200, { ok: false, error: 'no_key', models: [] });
      models = await (deps.listApiKey || listModelsViaApiKey)(key);
    }
    return jsonResponse(200, { ok: true, mode: cfg.mode, models: models.slice(0, 40) });
  } catch (err) {
    return jsonResponse(200, {
      ok: false,
      mode: cfg.mode,
      error: String(err?.code || err?.message || 'error').slice(0, 60),
      models: [],
    });
  }
}

export function executeMascotAiAction(data, settings, deps = {}) {
  const action = String(data?.__mascotAiAction || '');
  if (action === 'status') return Promise.resolve(jsonResponse(200, getMascotAiStatus(settings, deps)));
  if (action === 'list_models') return listMascotAiModels(settings, deps);
  if (action === 'set_key') {
    const r = setMascotAiKey(data?.payload?.apiKey, deps.secretFile || MASCOT_AI_SECRET_FILE);
    return Promise.resolve(jsonResponse(r.ok ? 200 : 400, { ...r, ...getMascotAiStatus(settings, deps) }));
  }
  if (action === 'clear_log') {
    clearMascotAiUsageLog(deps.usageFile || MASCOT_AI_USAGE_FILE);
    return Promise.resolve(jsonResponse(200, getMascotAiStatus(settings, deps)));
  }
  if (action === 'generate') {
    return runMascotAi(data?.payload, settings, deps);
  }
  return Promise.resolve(jsonResponse(400, { ok: false, error: 'unknown_action' }));
}
