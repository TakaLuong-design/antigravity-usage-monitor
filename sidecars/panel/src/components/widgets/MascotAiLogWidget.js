/**
 * @fileoverview Dedicated Mascot AI request log & token breakdown view (`MascotAiLogWidget.js`).
 * Mounted inside `StepsDetailView` as the `mascotAi` sub-tab so Mascot AI requests have
 * the same structured visibility (time, model, in/out/think/total tokens, latency, content)
 * as main chat steps.
 */

import { defineComponent } from '../../core/component.js';
import { h, patchAttr, patchText } from '../../core/domPatch.js';
import { t } from '../../i18n/index.js';
import { callMascotAiAction } from '../../store/telemetryStore.js';

function formatFullTime(ts) {
  if (!Number.isFinite(ts) || ts <= 0) return '--';
  const d = new Date(ts);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${mi}:${ss}`;
}

function fmtNum(n) {
  const num = Number(n || 0);
  return Number.isFinite(num) ? num.toLocaleString() : '0';
}

export const MascotAiLogWidget = defineComponent({
  name: 'MascotAiLogWidget',
  setup({ props, onCleanup }) {
    let destroyed = false;
    let loading = false;

    const todayMetaEl = h('span', { className: 'cell-value', text: '0' });
    const todaySubEl = h('span', { className: 'cell-sub', text: '0 tok' });
    const totalMetaEl = h('span', { className: 'cell-value', text: '0' });
    const totalSubEl = h('span', { className: 'cell-sub', text: '0 tok' });
    const tbodyEl = h('tbody', {});
    const emptyEl = h('div', { className: 'mascot-ai-log-empty', text: t('settings.gen.mascotAiLogEmpty') });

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
      const today = u.today || {};
      const total = u.total || {};
      patchText(todayMetaEl, `${fmtNum(today.calls)} ${t('settings.gen.mascotAiCallsUnit')}`);
      patchText(
        todaySubEl,
        `${fmtNum(today.totalTokens)} tok (${fmtNum(today.inputTokens)} in · ${fmtNum(today.outputTokens)} out · ${fmtNum(today.thoughtTokens)} think)`
      );
      patchText(totalMetaEl, `${fmtNum(total.calls)} ${t('settings.gen.mascotAiCallsUnit')}`);
      patchText(
        totalSubEl,
        `${fmtNum(total.totalTokens)} tok (${fmtNum(total.inputTokens)} in · ${fmtNum(total.outputTokens)} out · ${fmtNum(total.thoughtTokens)} think)`
      );

      const recent = Array.isArray(u.recent) ? u.recent : [];
      tbodyEl.textContent = '';
      patchAttr(emptyEl, 'hidden', recent.length > 0);
      for (const e of recent) {
        const purposeLabel =
          e.purpose === 'ask'
            ? t('steps.mascotAiPurposeAsk')
            : `${t('steps.mascotAiPurposeLine')}${e.event ? ` (${e.event})` : ''}`;
        const detailParts = [];
        if (e.question) detailParts.push(`Q: ${e.question}`);
        if (e.promptPreview) detailParts.push(`Prompt: ${e.promptPreview}`);
        if (e.text) detailParts.push(`A: ${e.text}`);
        if (!e.ok && e.error) detailParts.push(`[${e.error}]`);
        const tr = h('tr', { className: e.ok ? '' : 'is-err' }, [
          h('td', { className: 'mono', text: formatFullTime(e.ts) }),
          h('td', { text: purposeLabel }),
          h('td', { text: e.mode === 'cli' ? 'CLI' : 'API Key' }),
          h('td', { className: 'mono', text: e.model || '--' }),
          h('td', { className: 'mono num', text: fmtNum(e.inputTokens) }),
          h('td', { className: 'mono num', text: fmtNum(e.outputTokens) }),
          h('td', { className: 'mono num', text: fmtNum(e.thoughtTokens) }),
          h('td', { className: 'mono num', text: fmtNum(e.totalTokens) }),
          h('td', { className: 'mono num', text: `${fmtNum(e.latencyMs)}ms` }),
          h('td', {
            className: 'mascot-ai-log-detail-cell',
            text: detailParts.join(' — ') || (e.ok ? 'OK' : 'Error'),
          }),
        ]);
        tbodyEl.appendChild(tr);
      }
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
        h('div', { className: 'mascot-ai-inline-row' }, [refreshBtn, clearBtn]),
      ]),
      h('div', { className: 'mascot-ai-table-wrap' }, [
        h('table', { className: 'mascot-ai-table' }, [
          h('thead', {}, [
            h('tr', {}, [
              h('th', { text: t('report.colTime') }),
              h('th', { text: t('report.colType') }),
              h('th', { text: t('settings.gen.mascotAiMode') }),
              h('th', { text: t('report.colModel') }),
              h('th', { className: 'num', text: t('steps.tokSeg.in.th') }),
              h('th', { className: 'num', text: t('steps.tokSeg.out.th') }),
              h('th', { className: 'num', text: t('steps.tokSeg.think.th') }),
              h('th', { className: 'num', text: t('steps.tokSeg.total.th') }),
              h('th', { className: 'num', text: t('steps.mascotAiColLatency') }),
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
