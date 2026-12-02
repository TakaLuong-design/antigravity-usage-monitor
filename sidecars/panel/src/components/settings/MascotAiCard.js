/**
 * @fileoverview Mascot AI settings card (`MascotAiCard.js`).
 * Manages dual-provider switching (`api-key` vs `cli`), token-saving schedule/caps,
 * quick Q&A toggle, and dedicated per-feature token/call usage logs.
 */

import {
  DEFAULT_MASCOT_AI,
  normalizeMascotAi,
} from '../../../shared/settings-normalization.mjs';
import { defineComponent } from '../../core/component.js';
import { h, patchAttr, patchClasses, patchText } from '../../core/domPatch.js';
import { t } from '../../i18n/index.js';
import { createSvgIcon } from '../../icons/SvgIcon.js';
import { callMascotAiAction, saveSettingsPatch } from '../../store/telemetryStore.js';
import { uiStore } from '../../store/uiStore.js';

function formatTok(n) {
  const num = Number(n || 0);
  if (!Number.isFinite(num) || num <= 0) return '0';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}k`;
  return String(Math.round(num));
}

export const MascotAiCard = defineComponent({
  name: 'MascotAiCard',
  setup({ props, onCleanup }) {
    let draftCfg = { ...DEFAULT_MASCOT_AI };
    let statusData = null;
    let hasLoaded = false;
    let destroyed = false;
    let feedbackTimer = null;

    const titleEl = h('span', { text: t('settings.gen.mascotAiTitle') });
    const statusBadgeEl = h('span', { className: 'mascot-ai-badge', text: t('settings.str.off') });
    const feedbackEl = h('span', { className: 'settings-feedback', text: '' });

    function showFeedback(msg, ms = 1800) {
      if (feedbackTimer) clearTimeout(feedbackTimer);
      patchText(feedbackEl, msg);
      if (ms > 0) {
        feedbackTimer = setTimeout(() => {
          feedbackTimer = null;
          if (!destroyed) patchText(feedbackEl, '');
        }, ms);
      }
    }

    async function persistConfig(patch) {
      const next = normalizeMascotAi({ ...draftCfg, ...patch });
      draftCfg = next;
      renderConfig();
      showFeedback(t('settings.saving'), 0);
      try {
        await saveSettingsPatch({ mascotAi: next });
        showFeedback(t('settings.saved'), 1500);
        void loadStatus(true);
      } catch {
        showFeedback(t('settings.saveFailed'), 2400);
      }
    }

    // Enable AI toggle
    const enableLabelEl = h('span', { className: 'form-label', text: t('settings.gen.mascotAiEnable') });
    const enableToggleBtn = h('button', {
      type: 'button',
      className: 'mascot-ai-toggle-btn',
      text: t('settings.str.off'),
      onClick: () => void persistConfig({ enabled: !draftCfg.enabled }),
    });

    // Q&A toggle
    const askLabelEl = h('span', { className: 'form-label', text: t('settings.gen.mascotAiAskEnable') });
    const askToggleBtn = h('button', {
      type: 'button',
      className: 'mascot-ai-toggle-btn',
      text: t('settings.str.on'),
      onClick: () => void persistConfig({ askEnabled: !draftCfg.askEnabled }),
    });

    // Dual-mode switcher (api-key vs cli)
    const modeLabelEl = h('span', { className: 'form-label', text: t('settings.gen.mascotAiMode') });
    const modeApiKeyBtn = h('button', {
      type: 'button',
      className: 'mascot-ai-pill-btn',
      text: t('settings.gen.mascotAiModeApiKey'),
      onClick: () => void persistConfig({ mode: 'api-key' }),
    });
    const modeCliBtn = h('button', {
      type: 'button',
      className: 'mascot-ai-pill-btn',
      text: t('settings.gen.mascotAiModeCli'),
      onClick: () => void persistConfig({ mode: 'cli' }),
    });

    // API Key input row
    const keyLabelEl = h('span', { className: 'form-label', text: t('settings.gen.mascotAiKeyLabel') });
    const keyInputEl = h('input', {
      type: 'password',
      className: 'mascot-ai-input',
      placeholder: 'AIza...',
      autocomplete: 'off',
    });
    const keyStatusEl = h('span', { className: 'settings-hint-text', text: '' });
    const saveKeyBtn = h('button', {
      type: 'button',
      className: 'btn-secondary',
      text: t('settings.gen.mascotAiSaveKey'),
      onClick: async () => {
        const val = String(keyInputEl.value || '').trim();
        if (!val) return;
        showFeedback(t('settings.saving'), 0);
        try {
          const res = await callMascotAiAction('set_key', { apiKey: val });
          if (res?.ok) {
            keyInputEl.value = '';
            statusData = res;
            renderStatus();
            showFeedback(t('settings.saved'), 1500);
          } else {
            showFeedback(t('settings.saveFailed'), 2400);
          }
        } catch {
          showFeedback(t('settings.saveFailed'), 2400);
        }
      },
    });
    const clearKeyBtn = h('button', {
      type: 'button',
      className: 'btn-secondary',
      text: t('settings.gen.mascotAiClearKey'),
      onClick: async () => {
        try {
          const res = await callMascotAiAction('set_key', { apiKey: '' });
          statusData = res;
          renderStatus();
          showFeedback(t('settings.saved'), 1500);
        } catch {
          showFeedback(t('settings.saveFailed'), 2400);
        }
      },
    });
    const apiKeyRow = h('div', { className: 'form-row' }, [
      keyLabelEl,
      h('div', { className: 'mascot-ai-inline-row' }, [keyInputEl, saveKeyBtn, clearKeyBtn]),
      keyStatusEl,
    ]);
    const cliHintEl = h('span', { className: 'settings-hint-text', text: t('settings.gen.mascotAiCliHint') });
    const cliHintRow = h('div', { className: 'form-row', hidden: true }, [cliHintEl]);

    // Model + rate/quota guardrails
    const modelLabelEl = h('span', { className: 'form-label', text: t('settings.gen.mascotAiModel') });
    const modelInputEl = h('input', {
      type: 'text',
      className: 'mascot-ai-input',
      value: DEFAULT_MASCOT_AI.model,
      onChange: () => void persistConfig({ model: modelInputEl.value }),
    });
    const modelPresets = ['gemini-4-hydrogen', 'gemini-3.8-flash-n'].map((m) =>
      h('button', {
        type: 'button',
        className: 'mascot-ai-chip-btn',
        text: m,
        onClick: () => {
          modelInputEl.value = m;
          void persistConfig({ model: m });
        },
      })
    );
    const modelDropdownEl = h('select', {
      className: 'mascot-ai-select',
      hidden: true,
      'aria-label': t('settings.gen.mascotAiModel'),
      onChange: () => {
        const val = String(modelDropdownEl.value || '').trim();
        if (!val) return;
        modelInputEl.value = val;
        void persistConfig({ model: val });
      },
    });
    const loadModelsStatusEl = h('span', { className: 'settings-hint-text', text: '' });
    const loadModelsBtn = h('button', {
      type: 'button',
      className: 'btn-secondary',
      text: t('settings.gen.mascotAiLoadModels'),
      onClick: async () => {
        patchAttr(loadModelsBtn, 'disabled', true);
        patchText(loadModelsStatusEl, t('quota.loading'));
        try {
          const res = await callMascotAiAction('list_models');
          modelDropdownEl.textContent = '';
          const models = Array.isArray(res?.models) ? res.models : [];
          if (res?.ok && models.length > 0) {
            for (const m of models) {
              const opt = h('option', {
                value: m.id,
                text: m.displayName && m.displayName !== m.id ? `${m.id} (${m.displayName})` : m.id,
              });
              if (m.id === draftCfg.model) opt.selected = true;
              modelDropdownEl.appendChild(opt);
            }
            patchAttr(modelDropdownEl, 'hidden', false);
            patchText(
              loadModelsStatusEl,
              t('settings.gen.mascotAiModelsLoaded', { count: models.length })
            );
          } else {
            patchAttr(modelDropdownEl, 'hidden', true);
            patchText(
              loadModelsStatusEl,
              res?.error === 'no_key'
                ? t('settings.gen.mascotAiKeyMissing')
                : t('settings.gen.mascotAiModelsFailed', { reason: res?.error || 'empty' })
            );
          }
        } catch {
          patchAttr(modelDropdownEl, 'hidden', true);
          patchText(loadModelsStatusEl, t('settings.gen.mascotAiModelsFailed', { reason: 'error' }));
        } finally {
          patchAttr(loadModelsBtn, 'disabled', false);
          props.onLayoutChange?.();
        }
      },
    });

    const limitLabelEl = h('span', { className: 'form-label', text: t('settings.gen.mascotAiCaps') });
    const maxCallsInput = h('input', {
      type: 'number',
      className: 'mascot-ai-num-input',
      min: 1,
      max: 120,
      value: String(DEFAULT_MASCOT_AI.maxCallsPerHour),
      onChange: () => void persistConfig({ maxCallsPerHour: maxCallsInput.value }),
    });
    const pausePctInput = h('input', {
      type: 'number',
      className: 'mascot-ai-num-input',
      min: 0,
      max: 90,
      value: String(DEFAULT_MASCOT_AI.pauseBelowQuotaPct),
      onChange: () => void persistConfig({ pauseBelowQuotaPct: pausePctInput.value }),
    });

    const timingLabelEl = h('span', { className: 'form-label', text: t('settings.gen.mascotAiTiming') });
    const minIntervalInput = h('input', {
      type: 'number',
      className: 'mascot-ai-num-input',
      min: 5,
      max: 3600,
      value: String(DEFAULT_MASCOT_AI.minIntervalSec),
      onChange: () => void persistConfig({ minIntervalSec: minIntervalInput.value }),
    });
    const autoNotifyInput = h('input', {
      type: 'number',
      className: 'mascot-ai-num-input',
      min: 0,
      max: 240,
      value: String(DEFAULT_MASCOT_AI.autoNotifyIntervalMin),
      onChange: () => void persistConfig({ autoNotifyIntervalMin: autoNotifyInput.value }),
    });

    // Schedule row
    const scheduleLabelEl = h('span', { className: 'form-label', text: t('settings.gen.mascotAiSchedule') });
    const scheduleToggleBtn = h('button', {
      type: 'button',
      className: 'mascot-ai-toggle-btn',
      text: t('settings.str.off'),
      onClick: () => void persistConfig({ scheduleEnabled: !draftCfg.scheduleEnabled }),
    });
    const startHourInput = h('input', {
      type: 'number',
      className: 'mascot-ai-num-input',
      min: 0,
      max: 23,
      value: String(DEFAULT_MASCOT_AI.startHour),
      onChange: () => void persistConfig({ startHour: startHourInput.value }),
    });
    const endHourInput = h('input', {
      type: 'number',
      className: 'mascot-ai-num-input',
      min: 0,
      max: 23,
      value: String(DEFAULT_MASCOT_AI.endHour),
      onChange: () => void persistConfig({ endHour: endHourInput.value }),
    });

    // Usage log section
    const usageTodayValEl = h('strong', { className: 'cell-value', text: '0' });
    const usageTodaySubEl = h('span', { className: 'cell-sub', text: '0 tok' });
    const usageTotalValEl = h('strong', { className: 'cell-value', text: '0' });
    const usageTotalSubEl = h('span', { className: 'cell-sub', text: '0 tok' });
    const usageTodayLabelEl = h('span', { className: 'cell-label', text: t('settings.gen.mascotAiLogToday') });
    const usageTotalLabelEl = h('span', { className: 'cell-label', text: t('settings.gen.mascotAiLogTotal') });
    const openLogTabBtn = h('button', {
      type: 'button',
      className: 'btn-secondary',
      text: t('settings.gen.mascotAiOpenLogTab'),
      onClick: () => uiStore.setState({ activeView: 'steps', stepsSubTab: 'mascotAi' }),
    });
    const refreshLogBtn = h('button', {
      type: 'button',
      className: 'btn-secondary',
      text: t('settings.gen.mascotAiLogRefresh'),
      onClick: () => void loadStatus(true),
    });
    const clearLogBtn = h('button', {
      type: 'button',
      className: 'btn-secondary',
      text: t('settings.gen.mascotAiLogClear'),
      onClick: async () => {
        try {
          statusData = await callMascotAiAction('clear_log');
          renderStatus();
        } catch {
          // ignore
        }
      },
    });

    function renderConfig() {
      patchText(
        statusBadgeEl,
        !draftCfg.enabled
          ? t('settings.str.off')
          : draftCfg.mode === 'cli'
            ? 'CLI'
            : 'API Key'
      );
      patchClasses(statusBadgeEl, { 'is-active': draftCfg.enabled });
      patchText(enableToggleBtn, draftCfg.enabled ? t('settings.str.on') : t('settings.str.off'));
      patchClasses(enableToggleBtn, { 'is-on': draftCfg.enabled });
      patchText(askToggleBtn, draftCfg.askEnabled ? t('settings.str.on') : t('settings.str.off'));
      patchClasses(askToggleBtn, { 'is-on': draftCfg.askEnabled });
      patchClasses(modeApiKeyBtn, { 'is-active': draftCfg.mode === 'api-key' });
      patchClasses(modeCliBtn, { 'is-active': draftCfg.mode === 'cli' });
      patchAttr(apiKeyRow, 'hidden', draftCfg.mode !== 'api-key');
      patchAttr(cliHintRow, 'hidden', draftCfg.mode !== 'cli');
      modelInputEl.value = draftCfg.model;
      maxCallsInput.value = String(draftCfg.maxCallsPerHour);
      pausePctInput.value = String(draftCfg.pauseBelowQuotaPct);
      minIntervalInput.value = String(draftCfg.minIntervalSec);
      autoNotifyInput.value = String(draftCfg.autoNotifyIntervalMin);
      patchText(
        scheduleToggleBtn,
        draftCfg.scheduleEnabled ? t('settings.str.on') : t('settings.str.off')
      );
      patchClasses(scheduleToggleBtn, { 'is-on': draftCfg.scheduleEnabled });
      startHourInput.value = String(draftCfg.startHour);
      endHourInput.value = String(draftCfg.endHour);
      patchAttr(startHourInput, 'disabled', !draftCfg.scheduleEnabled);
      patchAttr(endHourInput, 'disabled', !draftCfg.scheduleEnabled);
    }

    function renderStatus() {
      if (!statusData) return;
      const keySrc = statusData.keySource || 'none';
      patchText(
        keyStatusEl,
        keySrc === 'stored'
          ? t('settings.gen.mascotAiKeyStored')
          : keySrc === 'env'
            ? t('settings.gen.mascotAiKeyEnv')
            : t('settings.gen.mascotAiKeyMissing')
      );
      const u = statusData.usage || {};
      const today = u.today || { calls: 0, totalTokens: 0 };
      const total = u.total || { calls: 0, inputTokens: 0, outputTokens: 0, thoughtTokens: 0, totalTokens: 0 };
      patchText(usageTodayValEl, `${today.calls} ${t('settings.gen.mascotAiCallsUnit')}`);
      patchText(usageTodaySubEl, `${formatTok(today.totalTokens)} tok`);
      patchText(usageTotalValEl, `${total.calls} ${t('settings.gen.mascotAiCallsUnit')}`);
      patchText(
        usageTotalSubEl,
        `${formatTok(total.totalTokens)} tok (${formatTok(total.inputTokens)} in / ${formatTok(total.outputTokens)} out)`
      );
      props.onLayoutChange?.();
    }

    async function loadStatus(force = false) {
      if (destroyed || (hasLoaded && !force)) return;
      hasLoaded = true;
      try {
        const res = await callMascotAiAction('status');
        if (!destroyed && res?.ok) {
          statusData = res;
          renderStatus();
        }
      } catch {
        // ignore in static/test environments without backend
      }
    }

    const rootEl = h('section', { className: 'panel mascot-ai-card' }, [
      h('div', { className: 'panel-header' }, [
        h('span', { className: 'panel-title' }, [
          createSvgIcon('sparkles', { size: 13 }),
          titleEl,
          statusBadgeEl,
        ]),
        feedbackEl,
      ]),
      h('div', { className: 'form-row' }, [
        enableLabelEl,
        h('div', { className: 'mascot-ai-inline-row' }, [enableToggleBtn, askLabelEl, askToggleBtn]),
      ]),
      h('div', { className: 'form-row' }, [
        modeLabelEl,
        h('div', { className: 'mascot-ai-inline-row' }, [modeApiKeyBtn, modeCliBtn]),
      ]),
      apiKeyRow,
      cliHintRow,
      h('div', { className: 'form-row' }, [
        modelLabelEl,
        h('div', { className: 'mascot-ai-inline-row' }, [modelInputEl, loadModelsBtn, ...modelPresets]),
        modelDropdownEl,
        loadModelsStatusEl,
      ]),
      h('div', { className: 'form-row' }, [
        timingLabelEl,
        h('div', { className: 'mascot-ai-inline-row' }, [
          h('span', { className: 'settings-hint-text', text: t('settings.gen.mascotAiMinGap') }),
          minIntervalInput,
          h('span', { className: 'settings-hint-text', text: 's ·' }),
          h('span', { className: 'settings-hint-text', text: t('settings.gen.mascotAiAutoMin') }),
          autoNotifyInput,
          h('span', { className: 'settings-hint-text', text: 'p' }),
        ]),
      ]),
      h('div', { className: 'form-row' }, [
        limitLabelEl,
        h('div', { className: 'mascot-ai-inline-row' }, [
          maxCallsInput,
          h('span', { className: 'settings-hint-text', text: '/h · <' }),
          pausePctInput,
          h('span', { className: 'settings-hint-text', text: '% quota' }),
        ]),
      ]),
      h('div', { className: 'form-row' }, [
        scheduleLabelEl,
        h('div', { className: 'mascot-ai-inline-row' }, [
          scheduleToggleBtn,
          startHourInput,
          h('span', { className: 'settings-hint-text', text: 'h →' }),
          endHourInput,
          h('span', { className: 'settings-hint-text', text: 'h' }),
        ]),
      ]),
      h('div', { className: 'dual-grid' }, [
        h('div', { className: 'mascot-ai-stat-cell' }, [usageTodayLabelEl, usageTodayValEl, usageTodaySubEl]),
        h('div', { className: 'mascot-ai-stat-cell' }, [usageTotalLabelEl, usageTotalValEl, usageTotalSubEl]),
      ]),
      h('div', { className: 'cloud-actions-row' }, [openLogTabBtn, refreshLogBtn, clearLogBtn]),
    ]);

    renderConfig();
    onCleanup(() => {
      destroyed = true;
      if (feedbackTimer) clearTimeout(feedbackTimer);
    });

    return {
      el: rootEl,
      refs: {
        loadStatus,
        renderSettings(settings) {
          draftCfg = normalizeMascotAi(settings?.mascotAi);
          renderConfig();
        },
        refreshLabels() {
          patchText(titleEl, t('settings.gen.mascotAiTitle'));
          patchText(enableLabelEl, t('settings.gen.mascotAiEnable'));
          patchText(askLabelEl, t('settings.gen.mascotAiAskEnable'));
          patchText(modeLabelEl, t('settings.gen.mascotAiMode'));
          patchText(modeApiKeyBtn, t('settings.gen.mascotAiModeApiKey'));
          patchText(modeCliBtn, t('settings.gen.mascotAiModeCli'));
          patchText(keyLabelEl, t('settings.gen.mascotAiKeyLabel'));
          patchText(saveKeyBtn, t('settings.gen.mascotAiSaveKey'));
          patchText(clearKeyBtn, t('settings.gen.mascotAiClearKey'));
          patchText(cliHintEl, t('settings.gen.mascotAiCliHint'));
          patchText(modelLabelEl, t('settings.gen.mascotAiModel'));
          patchText(loadModelsBtn, t('settings.gen.mascotAiLoadModels'));
          patchText(timingLabelEl, t('settings.gen.mascotAiTiming'));
          patchText(limitLabelEl, t('settings.gen.mascotAiCaps'));
          patchText(openLogTabBtn, t('settings.gen.mascotAiOpenLogTab'));
          patchText(scheduleLabelEl, t('settings.gen.mascotAiSchedule'));
          patchText(usageTodayLabelEl, t('settings.gen.mascotAiLogToday'));
          patchText(usageTotalLabelEl, t('settings.gen.mascotAiLogTotal'));
          patchText(refreshLogBtn, t('settings.gen.mascotAiLogRefresh'));
          patchText(clearLogBtn, t('settings.gen.mascotAiLogClear'));
          renderConfig();
          renderStatus();
        },
      },
    };
  },
});
