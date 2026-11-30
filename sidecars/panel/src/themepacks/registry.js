/**
 * @fileoverview Central Theme Pack Registry.
 * Manages active theme pack, roleplay tone (`light` | `full`), reduced motion flag,
 * and resolves pack overrides for strings, SVG icons, and quota milestone events.
 */

import {
  DEFAULT_THEME_PACK,
  DEFAULT_THEME_PACK_TONE,
  normalizeThemePack,
  normalizeThemePackReducedMotion,
  normalizeThemePackTone,
} from '../../shared/settings-normalization.mjs';
import { THEME_PACK_SLIME_STRINGS } from './tensei-slime/strings.js';
import { THEME_PACK_SLIME_ICONS } from './tensei-slime/icons.js';
import { THEME_PACK_SLIME_EVENTS } from './tensei-slime/events.js';
import { THEME_PACK_ENDFIELD_STRINGS } from './arknights-endfield/strings.js';
import { THEME_PACK_ENDFIELD_ICONS } from './arknights-endfield/icons.js';
import { THEME_PACK_ENDFIELD_EVENTS } from './arknights-endfield/events.js';
import { THEME_PACK_HSR_STRINGS } from './honkai-star-rail/strings.js';
import { THEME_PACK_HSR_ICONS } from './honkai-star-rail/icons.js';
import { THEME_PACK_HSR_EVENTS } from './honkai-star-rail/events.js';
import { THEME_PACK_LOL_STRINGS } from './lol/strings.js';
import { THEME_PACK_LOL_ICONS } from './lol/icons.js';
import { THEME_PACK_LOL_EVENTS } from './lol/events.js';
import { THEME_PACK_DOTA2_STRINGS } from './dota-2/strings.js';
import { THEME_PACK_DOTA2_ICONS } from './dota-2/icons.js';
import { THEME_PACK_DOTA2_EVENTS } from './dota-2/events.js';
import { THEME_PACK_TUTIEN_STRINGS } from './tu-tien/strings.js';
import { THEME_PACK_TUTIEN_ICONS } from './tu-tien/icons.js';
import { THEME_PACK_TUTIEN_EVENTS } from './tu-tien/events.js';

export const THEME_PACK_REGISTRY = Object.freeze({
  default: Object.freeze({
    id: 'default',
    labelKey: 'settings.gen.themePackDefault',
    strings: null,
    icons: null,
    events: null,
  }),
  'tensei-slime': Object.freeze({
    id: 'tensei-slime',
    labelKey: 'settings.gen.themePackSlime',
    strings: THEME_PACK_SLIME_STRINGS,
    icons: THEME_PACK_SLIME_ICONS,
    events: THEME_PACK_SLIME_EVENTS,
  }),
  'arknights-endfield': Object.freeze({
    id: 'arknights-endfield',
    labelKey: 'settings.gen.themePackEndfield',
    strings: THEME_PACK_ENDFIELD_STRINGS,
    icons: THEME_PACK_ENDFIELD_ICONS,
    events: THEME_PACK_ENDFIELD_EVENTS,
  }),
  'honkai-star-rail': Object.freeze({
    id: 'honkai-star-rail',
    labelKey: 'settings.gen.themePackHsr',
    strings: THEME_PACK_HSR_STRINGS,
    icons: THEME_PACK_HSR_ICONS,
    events: THEME_PACK_HSR_EVENTS,
  }),
  lol: Object.freeze({
    id: 'lol',
    labelKey: 'settings.gen.themePackLol',
    strings: THEME_PACK_LOL_STRINGS,
    icons: THEME_PACK_LOL_ICONS,
    events: THEME_PACK_LOL_EVENTS,
  }),
  'dota-2': Object.freeze({
    id: 'dota-2',
    labelKey: 'settings.gen.themePackDota2',
    strings: THEME_PACK_DOTA2_STRINGS,
    icons: THEME_PACK_DOTA2_ICONS,
    events: THEME_PACK_DOTA2_EVENTS,
  }),
  'tu-tien': Object.freeze({
    id: 'tu-tien',
    labelKey: 'settings.gen.themePackTuTien',
    strings: THEME_PACK_TUTIEN_STRINGS,
    icons: THEME_PACK_TUTIEN_ICONS,
    events: THEME_PACK_TUTIEN_EVENTS,
  }),
});

let activeThemePackId = DEFAULT_THEME_PACK;
let activeThemePackTone = DEFAULT_THEME_PACK_TONE;
let activeThemePackReducedMotion = false;

export function getActiveThemePackState() {
  return {
    packId: activeThemePackId,
    tone: activeThemePackTone,
    reducedMotion: activeThemePackReducedMotion,
  };
}

export function setActiveThemePackState(
  packId,
  tone = activeThemePackTone,
  reducedMotion = activeThemePackReducedMotion
) {
  const nextPack = normalizeThemePack(packId);
  const nextTone = normalizeThemePackTone(tone);
  const nextReduced = normalizeThemePackReducedMotion(reducedMotion);
  const changed =
    nextPack !== activeThemePackId ||
    nextTone !== activeThemePackTone ||
    nextReduced !== activeThemePackReducedMotion;
  activeThemePackId = nextPack;
  activeThemePackTone = nextTone;
  activeThemePackReducedMotion = nextReduced;
  return changed;
}

export function resolveThemePackString(key) {
  if (!key || activeThemePackId === 'default') return null;
  const pack = THEME_PACK_REGISTRY[activeThemePackId];
  if (!pack || !pack.strings) return null;
  const toneDict = pack.strings[activeThemePackTone] || pack.strings.light;
  if (toneDict && Object.prototype.hasOwnProperty.call(toneDict, key)) {
    return toneDict[key];
  }
  return null;
}

export function resolveThemePackIcon(name) {
  if (!name || activeThemePackId === 'default') return null;
  const pack = THEME_PACK_REGISTRY[activeThemePackId];
  if (!pack || !pack.icons) return null;
  return pack.icons[name] || null;
}

export function resolveThemePackEvent(eventKey, vars = undefined) {
  if (!eventKey || activeThemePackId === 'default') return null;
  const pack = THEME_PACK_REGISTRY[activeThemePackId];
  const ev = pack?.events?.[eventKey];
  if (!ev) return null;
  const copy = ev[activeThemePackTone] || ev.light;
  if (!copy) return null;
  const interpolate = (str) => {
    if (!vars || typeof str !== 'string') return str || '';
    return str.replace(/\{(\w+)\}/g, (_, k) =>
      vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
    );
  };
  return {
    message: interpolate(copy.message),
    detail: interpolate(copy.detail),
    tone: ev.tone || 'info',
    effectClass: ev.effectClass || '',
  };
}
