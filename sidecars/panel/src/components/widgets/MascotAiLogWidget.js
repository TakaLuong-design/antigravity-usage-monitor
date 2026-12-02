/**
 * @fileoverview Dedicated Mascot AI request log & token/speed/quota breakdown view (`MascotAiLogWidget.js`).
 * Uses the same `.data-table` & `.table-viewport.is-step-table` design language as `StepTableWidget`.
 */

import { defineComponent } from '../../core/component.js';
import { h, patchAttr, patchText } from '../../core/domPatch.js';
import { t } from '../../i18n/index.js';
import { callMascotAiAction } from '../../store/telemetryStore.js';

function formatShortTime(ts) {
  if (!Number.isFinite(ts) || ts <= 0) return '--';
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mi}:${ss}`;
}

function formatFullDateTime(ts) {
  if (!Number.isFinite(ts) || ts <= 0) return '--';
  const d = new Date(ts);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()} ${formatShortTime(ts)}`;
}

function fmtNum(n) {
  const num = Number(n || 0);
  return Number.isFinite(num) ? num.toLocaleString() : '0';
}

function formatDuration(ms) {
  const n = Number(ms || 0);
  if (!Number.isFinite(n) || n <= 0) return '—';
  return n >= 1000 ? `${(n / 1000).toFixed(2)}s` : `${Math.round(n)}ms`;
}

function getSpeedToneClass(tps) {
  const n = Number(tps || 0);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n >= 60) return 'speed-tone-fast';
  if (n >= 25) return 'speed-tone-mid';
  return 'speed-tone-slow';
}

function formatQuotaCell(q) {
  if (!q || typeof q !== 'object') return '—';
  const parts = [];
  if (q.rem5h !== undefined) parts.push(`5g ${q.rem5h}%`);
  if (q.remWk !== undefined) parts.push(`T ${q.remWk}%`);
  if (parts.length === 0) return '—';
  return q.pool ? `${q.pool}: ${parts.join(' · ')}` : parts.join(' · ');
}

export const MascotAiLogWidget = defineComponent({
  name: 'MascotAiLogWidget',
  setup({ props, onCleanup }) {
    let destroyed = false;
    let loading = false;
    let hideSkips = true;
    let latestUsage = {};

    const todayMetaEl = h('span', { className: 'cell-value', text: '0' });
    const todaySubEl = h('span', { className: 'cell-sub', text: '0 tok' });
    const totalMetaEl = h('span', { className: 'cell-value', text: '0' });
    const totalSubEl = h('span', { className: 'cell-sub', text: '0 tok' });
    const tbodyEl = h('tbody', {});
    const emptyEl = h('div', {
      className: 'mascot-ai-log-empty',
      text: t('settings.gen.mascotAiLogEmpty'),
    });

    const toggleSkipsBtn = h('button', {
      type: 'button',
      className: 'btn-secondary',
      text: 'Ẩn skip',
      onClick: () => {
        hideSkips = !hideSkips;
        renderUsage(latestUsage);
      },
    });
    const refreshBtn = h('button', {
      type: 'button',
      className: 'btn-secondary',
      text: t('settings.gen.mascotAiLogRefresh'),
      onClick: () => void load(true),
    });
    const clearBtn = h('button', {
      type: 'button',
      className: 'btn-secondary',
      text: t('settings.gen.mascotAiLogClear'),
      onClick: async () => {
        try {
          const res = await callMascotAiAction('clear_log');
          if (!destroyed && res?.ok) renderUsage(res.usage);
        } catch {
          // ignore
        }
      },
    });

    function renderUsage(u = {}) {
      latestUsage = u || {};
      const today = u.today || {};
      const total = u.total || {};
      const lastHour = u.lastHour || {};
      patchText(
        todayMetaEl,
        `${fmtNum(today.okCalls || 0)}/${fmtNum(today.calls)} ${t('settings.gen.mascotAiCallsUnit')} · TB ${fmtNum(today.avgTokensPerCall || 0)} tok/lần · ${today.avgTokPerSec || 0} tok/s`
      );
      patchText(
        todaySubEl,
        `${fmtNum(today.totalTokens)} tok (1g qua: ${fmtNum(lastHour.totalTokens)} tok / ${fmtNum(lastHour.okCalls || 0)} lần · ${formatDuration(today.avgLatencyMs)} TB)`
      );
      patchText(
        totalMetaEl,
        `${fmtNum(total.okCalls || 0)}/${fmtNum(total.calls)} ${t('settings.gen.mascotAiCallsUnit')} · TB ${fmtNum(total.avgTokensPerCall || 0)} tok/lần · ${total.avgTokPerSec || 0} tok/s`
      );
      patchText(
        totalSubEl,
        `${fmtNum(total.totalTokens)} tok (${fmtNum(total.inputTokens)} in · ${fmtNum(total.cachedTokens)} cache · ${fmtNum(total.outputTokens)} out · ${fmtNum(total.thoughtTokens)} think)`
      );

      const allRecent = Array.isArray(u.recent) ? u.recent : [];
      const skipCount = allRecent.filter((e) => String(e.error || '').startsWith('skip:')).length;
      patchText(
        toggleSkipsBtn,
        hideSkips ? `Hiện skip (${skipCount})` : `Ẩn skip (${skipCount})`
      );
      const recent = hideSkips
        ? allRecent.filter((e) => !String(e.error || '').startsWith('skip:'))
        : allRecent;
      tbodyEl.textContent = '';
      patchAttr(emptyEl, 'hidden', recent.length > 0);
      recent.forEach((e, idx) => {
        const seqNum = recent.length - idx;
        const isSkip = String(e.error || '').startsWith('skip:');
        const purposeLabel = isSkip
          ? 'Skip'
          : e.purpose === 'ask'
            ? t('steps.mascotAiPurposeAsk')
            : t('steps.mascotAiPurposeLine');
        const speedNum = Number(e.tokPerSec || 0);
        const speedText = speedNum > 0 ? `${speedNum.toFixed(1)}` : '—';
        const tokText =
          Number(e.totalTokens || 0) > 0
            ? `${fmtNum(e.inputTokens)} / ${fmtNum(e.outputTokens)} / ${fmtNum(e.totalTokens)}`
            : '0';
        const tokTitle = `Vào: ${fmtNum(e.inputTokens)} | Cache: ${fmtNum(e.cachedTokens)} | Ra: ${fmtNum(e.outputTokens)} | Nghĩ: ${fmtNum(e.thoughtTokens)} | Tổng: ${fmtNum(e.totalTokens)}`;
        const quotaText = formatQuotaCell(e.quotaSnapshot);

        const rawSummary = e.ok
          ? e.text || 'OK'
          : `[${e.error || 'err'}]${e.question ? ` ${e.question}` : ''}`;
        const summaryText =
          rawSummary.length > 110 ? `${rawSummary.slice(0, 107).trimEnd()}...` : rawSummary;
        const fullTitle = [
          e.event ? `Sự kiện: ${e.event}` : '',
          e.question ? `Q: ${e.question}` : '',
          e.promptPreview ? `Prompt: ${e.promptPreview}` : '',
          e.text ? `A: ${e.text}` : '',
          !e.ok && e.error ? `Lỗi: ${e.error}` : '',
        ]
          .filter(Boolean)
          .join('\n');

        const tr = h('tr', { className: e.ok ? '' : 'is-err' }, [
          h('td', { className: 'mono' }, [
            h('span', { text: `#${seqNum} ` }),
            h('span', {
              className: `mascot-ai-purpose-tag${e.purpose === 'ask' ? ' is-ask' : ''}${isSkip ? ' is-skip' : ''}`,
              text: purposeLabel,
            }),
          ]),
          h('td', {
            className: 'mono',
            text: formatShortTime(e.ts),
            title: formatFullDateTime(e.ts),
          }),
          h('td', { className: 'mono' }, [
            h('span', { text: e.model || '--' }),
            h('span', {
              className: 'mascot-ai-mode-tag',
              text: e.mode === 'cli' ? 'CLI' : 'API',
            }),
          ]),
          h('td', {
            className: `is-right mono ${getSpeedToneClass(speedNum)}`,
            text: speedText,
            title: speedNum > 0 ? `${speedText} tok/s` : '',
          }),
          h('td', {
            className: 'is-right mono',
            text: formatDuration(e.latencyMs),
          }),
          h('td', {
            className: 'is-right mono',
            text: tokText,
            title: tokTitle,
          }),
          h('td', {
            className: 'mono',
            text: quotaText,
            title: quotaText,
          }),
          h('td', {
            className: 'mascot-ai-log-detail-cell',
            text: summaryText,
            title: fullTitle,
          }),
        ]);
        tbodyEl.appendChild(tr);
      });
      props.onLayoutChange?.();
    }

    async function load(force = false) {
      if (destroyed || (loading && !force)) return;
      loading = true;
      try {
        const res = await callMascotAiAction('status');
        if (!destroyed && res?.ok) {
          renderUsage(res.usage);
        }
      } catch {
        // ignore in static tests
      } finally {
        loading = false;
      }
    }

    const rootEl = h('div', { className: 'mascot-ai-log-view' }, [
      h('div', { className: 'mascot-ai-log-toolbar' }, [
        h('div', { className: 'dual-grid mascot-ai-log-cards' }, [
          h('div', { className: 'matrix-cell' }, [
            h('span', { className: 'cell-label', text: t('settings.gen.mascotAiLogToday') }),
            todayMetaEl,
            todaySubEl,
          ]),
          h('div', { className: 'matrix-cell' }, [
            h('span', { className: 'cell-label', text: t('settings.gen.mascotAiLogTotal') }),
            totalMetaEl,
            totalSubEl,
          ]),
        ]),
        h('div', { className: 'mascot-ai-inline-row' }, [toggleSkipsBtn, refreshBtn, clearBtn]),
      ]),
      h('div', { className: 'table-viewport is-step-table' }, [
        h('table', { className: 'data-table' }, [
          h('thead', {}, [
            h('tr', {}, [
              h('th', { text: t('report.colStep') }),
              h('th', { text: t('report.colTime') }),
              h('th', { text: t('report.colModel') }),
              h('th', { className: 'is-right', text: t('steps.metricTps') }),
              h('th', { className: 'is-right', text: t('steps.mascotAiColLatency') }),
              h('th', { className: 'is-right', text: `${t('steps.metricTotalTokens')} (In/Out/Tot)` }),
              h('th', { text: t('steps.mascotAiColQuota') }),
              h('th', { text: t('steps.mascotAiColContent') }),
            ]),
          ]),
          tbodyEl,
        ]),
        emptyEl,
      ]),
    ]);

    onCleanup(() => {
      destroyed = true;
    });

    return {
      el: rootEl,
      refs: {
        load,
        renderUsage,
      },
    };
  },
});
