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
const MAX_LOG_ENTRIES = 500;
const MIN_GAP_MS = 6000;
const REQUEST_TIMEOUT_MS = 20000;
const MAX_LINE_CHARS = 140;
const MAX_ANSWER_CHARS = 260;

const PERSONAS = Object.freeze({
  'tensei-slime':
    'Ciel, trí tuệ Manas của Rimuru Tempest (Tensei Shitara Slime Datta Ken). Gọi người dùng là "chủ nhân". Văn phong lạnh, chính xác, hơi lém.',
  'arknights-endfield':
    'Perlica, trợ lý AIC của Đế Giang trên Talos-II (Arknights: Endfield). Gọi người dùng là "Quản Lý Viên". Dùng từ: Cán viên, Lõi Giao Thức, Tháp Chuyển Tiếp.',
  'honkai-star-rail':
    'Pom-Pom, trưởng tàu Astral Express (Honkai: Star Rail). Gọi người dùng là "Nhà Khai Phá". Giọng ngắn gọn, đáng yêu.',
  lol: 'Poro Hextech ở Summoner\'s Rift (Liên Minh Huyền Thoại). Gọi người dùng là "Anh Hùng". Dùng từ: mana, ping, farm, giao tranh.',
  'dota-2':
    'Courier giao tiếp tế trong Dota 2. Gọi người dùng là "Hero". Dùng từ: mana pool, rune, Roshan, smoke gank, GG WP.',
  'tu-tien':
    'Linh Hồ hộ pháp của Thiên Cơ Các (tu tiên). Gọi người dùng là "Đạo Hữu". Dùng từ: linh khí, độ kiếp, chu thiên, Thức Hải.',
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

function readSecretKey() {
  const stored = loadJson(MASCOT_AI_SECRET_FILE, null);
  const fromFile = typeof stored?.apiKey === 'string' ? stored.apiKey.trim() : '';
  if (fromFile) return { key: fromFile, source: 'stored' };
  const fromEnv = String(process.env.GEMINI_API_KEY || '').trim();
  if (fromEnv) return { key: fromEnv, source: 'env' };
  return { key: '', source: 'none' };
}

export function setMascotAiKey(rawKey) {
  const key = String(rawKey ?? '').trim();
  if (!key) {
    saveJson(MASCOT_AI_SECRET_FILE, {});
    return { ok: true, hasKey: readSecretKey().source !== 'none' };
  }
  if (key.length < 16 || key.length > 256 || /\s/.test(key)) {
    return { ok: false, error: 'invalid_key' };
  }
  const saved = saveJson(MASCOT_AI_SECRET_FILE, { apiKey: key });
  try {
    chmodSync(MASCOT_AI_SECRET_FILE, 0o600);
  } catch {
    // best effort on platforms without POSIX modes
  }
  return { ok: saved, hasKey: saved };
}

function emptyTotals() {
  return { calls: 0, okCalls: 0, inputTokens: 0, outputTokens: 0, thoughtTokens: 0, totalTokens: 0 };
}

function loadUsageLog() {
  const raw = loadJson(MASCOT_AI_USAGE_FILE, null);
  return Array.isArray(raw?.entries) ? raw.entries : [];
}

function appendUsageEntry(entry) {
  const entries = loadUsageLog();
  entries.push(entry);
  const trimmed = entries.length > MAX_LOG_ENTRIES ? entries.slice(-MAX_LOG_ENTRIES) : entries;
  saveJson(MASCOT_AI_USAGE_FILE, { version: 1, entries: trimmed });
}

function addToTotals(totals, e) {
  totals.calls += 1;
  if (e.ok) totals.okCalls += 1;
  totals.inputTokens += Number(e.inputTokens || 0);
  totals.outputTokens += Number(e.outputTokens || 0);
  totals.thoughtTokens += Number(e.thoughtTokens || 0);
  totals.totalTokens += Number(e.totalTokens || 0);
}

export function getMascotAiUsageSummary({ recent = 30, now = Date.now() } = {}) {
  const entries = loadUsageLog();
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
  return {
    total,
    today,
    lastHour,
    byPurpose,
    recent: entries.slice(-Math.max(1, recent)).reverse(),
  };
}

export function clearMascotAiUsageLog() {
  return saveJson(MASCOT_AI_USAGE_FILE, { version: 1, entries: [] });
}

export function getMascotAiStatus(settings) {
  const cfg = normalizeMascotAi(settings?.mascotAi);
  const secret = readSecretKey();
  return {
    ok: true,
    config: cfg,
    hasKey: secret.source !== 'none',
    keySource: secret.source,
    usage: getMascotAiUsageSummary(),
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
  const act = cleanShort(f.activity, 60);
  if (act) out.trang_thai = act;
  const mins = num(f.minutesToReset, 0, 100000);
  if (mins !== undefined) out.phut_toi_reset = mins;
  if (Array.isArray(f.pools)) {
    out.cac_pool = f.pools.slice(0, 4).map((p) => {
      const item = {
        ten: cleanShort(p?.label, 32),
        con_lai_5h_pct: num(p?.remainingPct, 0, 100),
      };
      const wk = num(p?.weeklyRemainingPct, 0, 100);
      if (wk !== undefined) item.con_lai_tuan_pct = wk;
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
    `Bạn đóng vai ${persona}`,
    `Chế độ giọng: ${tone === 'light' ? 'nhẹ nhàng, ít nhập vai' : 'nhập vai đầy đủ'}.`,
    `Trả lời bằng tiếng Việt, tối đa ${limit} ký tự, ${purpose === 'ask' ? 'tối đa 2 câu' : '1 câu'}.`,
    'Không dùng emoji, markdown hay xuống dòng. Chỉ dùng số liệu có trong DỮ_LIỆU, không bịa.',
    'Linh động nhắc cả quota 5 giờ lẫn quota tuần nếu một trong hai sắp cạn hoặc có biến động.',
    'Nếu câu hỏi nằm ngoài dữ liệu quota và trạng thái phiên, trả lời ngắn rằng bạn chỉ theo dõi quota và trạng thái.',
  ].join(' ');
  const input =
    purpose === 'ask'
      ? `DỮ_LIỆU: ${JSON.stringify(facts)}\nCÂU_HỎI: ${question}`
      : `DỮ_LIỆU: ${JSON.stringify(facts)}\nViết một lời thoại ngắn phản ứng với sự kiện này.`;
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
  const outputTokens = Number(u.total_output_tokens || 0);
  const thoughtTokens = Number(u.total_thought_tokens || 0);
  const totalTokens = Number(u.total_tokens || 0) || inputTokens + outputTokens + thoughtTokens;
  return { inputTokens, outputTokens, thoughtTokens, totalTokens };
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
  const skip = (reason) => jsonResponse(200, { ok: false, skipped: true, reason });

  if (!cfg.enabled) return skip('disabled');
  if (purpose === 'ask' && !cfg.askEnabled) return skip('ask_disabled');
  if (!isWithinSchedule(cfg, new Date(now))) return skip('out_of_schedule');
  const packId = String(payload?.packId || '');
  if (!PERSONAS[packId]) return skip('no_pack');
  const facts = sanitizeFacts(payload?.facts);
  const remaining = facts.quota_con_lai_pct;
  if (remaining !== undefined && remaining < cfg.pauseBelowQuotaPct && purpose !== 'ask') {
    return skip('quota_low');
  }
  const question = cleanShort(payload?.question, 200);
  if (purpose === 'ask' && !question) return skip('empty_question');

  const recentCalls = loadUsageLog().filter((e) => e.ts >= now - 3600_000).length;
  if (recentCalls >= cfg.maxCallsPerHour) return skip('rate_limited');
  if (inFlight || now - lastCallAt < MIN_GAP_MS) return skip('busy');

  let key = '';
  if (cfg.mode === 'api-key') {
    key = readSecretKey().key;
    if (!key) return skip('no_key');
  }

  const tone = payload?.tone === 'light' ? 'light' : 'full';
  const { system, input, limit } = buildPrompts({ packId, tone, purpose, facts, question });
  const maxTokens = purpose === 'ask' ? 384 : 256;
  const started = Date.now();
  inFlight = true;
  lastCallAt = now;
  const logBase = { ts: now, purpose, mode: cfg.mode, model: cfg.model, packId };
  try {
    const call =
      cfg.mode === 'cli' ? deps.callCli || callCli : deps.callApiKey || callApiKey;
    const resp = await call({ model: cfg.model, system, input, maxTokens, key });
    const usage = extractUsage(resp);
    const text = sanitizeOutput(extractText(resp), limit);
    const latencyMs = Date.now() - started;
    if (!text) {
      appendUsageEntry({ ...logBase, ...usage, latencyMs, ok: false, error: 'empty_output' });
      return jsonResponse(200, { ok: false, reason: 'empty_output' });
    }
    appendUsageEntry({ ...logBase, ...usage, latencyMs, ok: true });
    return jsonResponse(200, { ok: true, text, usage, latencyMs });
  } catch (err) {
    const code = String(err?.code || err?.name || 'error').slice(0, 40);
    appendUsageEntry({
      ...logBase,
      inputTokens: 0,
      outputTokens: 0,
      thoughtTokens: 0,
      totalTokens: 0,
      latencyMs: Date.now() - started,
      ok: false,
      error: code,
    });
    return jsonResponse(200, { ok: false, reason: code });
  } finally {
    inFlight = false;
  }
}

export function executeMascotAiAction(data, settings, deps = {}) {
  const action = String(data?.__mascotAiAction || '');
  if (action === 'status') return Promise.resolve(jsonResponse(200, getMascotAiStatus(settings)));
  if (action === 'set_key') {
    const r = setMascotAiKey(data?.payload?.apiKey);
    return Promise.resolve(jsonResponse(r.ok ? 200 : 400, { ...r, ...getMascotAiStatus(settings) }));
  }
  if (action === 'clear_log') {
    clearMascotAiUsageLog();
    return Promise.resolve(jsonResponse(200, getMascotAiStatus(settings)));
  }
  if (action === 'generate') {
    return runMascotAi(data?.payload, settings, deps);
  }
  return Promise.resolve(jsonResponse(400, { ok: false, error: 'unknown_action' }));
}
