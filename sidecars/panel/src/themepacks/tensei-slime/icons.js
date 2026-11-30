/**
 * @fileoverview Pure 16x16 vector SVG icon overrides for Tensei Slime theme pack.
 * Stylized generic motifs (slime droplet, magicule spark, skill crystal, Great Sage eye).
 * Zero emoji characters.
 */

export const THEME_PACK_SLIME_ICONS = Object.freeze({
  // Slime droplet silhouette with inner sheen (Overview / Live tab)
  pulse: [
    { tag: 'path', attrs: { d: 'M8 2.2C5.2 5.4 2.8 7.8 2.8 10.4a5.2 5.2 0 0 0 10.4 0C13.2 7.8 10.8 5.4 8 2.2z' } },
    { tag: 'path', attrs: { d: 'M5.6 10.2c0 1.2.9 2.1 2.1 2.1' } },
  ],
  // Magicule diamond star (Bolt / Energy)
  bolt: [
    { tag: 'path', attrs: { d: 'M8 1.6L9.8 6.2L14.4 8L9.8 9.8L8 14.4L6.2 9.8L1.6 8L6.2 6.2Z' } },
    { tag: 'circle', attrs: { cx: '8', cy: '8', r: '1.1', fill: 'currentColor', stroke: 'none' } },
  ],
  // Skill crystal pillars (Consumption / Stats tab)
  'chart-bar': [
    { tag: 'path', attrs: { d: 'M3.2 13.5V8.5L4.7 7l1.5 1.5v5' } },
    { tag: 'path', attrs: { d: 'M6.5 13.5V4.8L8 3l1.5 1.8v8.7' } },
    { tag: 'path', attrs: { d: 'M9.8 13.5V7.2L11.3 5.7l1.5 1.5v6.3' } },
    { tag: 'path', attrs: { d: 'M2 13.5h12' } },
  ],
  // Skill tome / matrix (Steps tab)
  table: [
    { tag: 'rect', attrs: { x: '2.4', y: '2.2', width: '11.2', height: '11.6', rx: '2' } },
    { tag: 'path', attrs: { d: 'M8 4.4l1.1 2.5 2.5 1.1-2.5 1.1L8 11.6 6.9 9.1 4.4 8l2.5-1.1z' } },
  ],
  // Magic circle seal (Settings tab)
  sliders: [
    { tag: 'circle', attrs: { cx: '8', cy: '8', r: '5.8' } },
    { tag: 'path', attrs: { d: 'M8 2.5l4.6 8H3.4z' } },
    { tag: 'circle', attrs: { cx: '8', cy: '8.2', r: '1.3' } },
  ],
  // Evolution spiral (Refresh / Sync)
  refresh: [
    { tag: 'path', attrs: { d: 'M13.2 7.8a5.2 5.2 0 1 1-1.6-3.7' } },
    { tag: 'path', attrs: { d: 'M13.4 2.2v2.7h-2.7' } },
    { tag: 'circle', attrs: { cx: '8', cy: '8', r: '1.6' } },
  ],
  // Great Sage alert eye (Warning / Low magicules)
  warning: [
    { tag: 'path', attrs: { d: 'M1.8 8s2.4-4 6.2-4 6.2 4 6.2 4-2.4 4-6.2 4-6.2-4-6.2-4z' } },
    { tag: 'circle', attrs: { cx: '8', cy: '8', r: '1.8' } },
  ],
  // Skill acquired checkmark inside diamond
  check: [
    { tag: 'path', attrs: { d: 'M8 1.8l5.4 6.2L8 14.2 2.6 8z' } },
    { tag: 'path', attrs: { d: 'M5.8 8.2l1.5 1.5 3-3.2' } },
  ],
  // Crown / Evolution milestone (Activity / Flame)
  flame: [
    { tag: 'path', attrs: { d: 'M2.5 11.8L3.8 5.2l2.7 2.8L8 4.2l1.5 3.8 2.7-2.8 1.3 6.6z' } },
    { tag: 'path', attrs: { d: 'M3 13.4h10' } },
  ],
});
