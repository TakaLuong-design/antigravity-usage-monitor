/**
 * @fileoverview Pure 16x16 Aegis / Rune / Portal vector SVG icons for Dota 2.
 */

export const THEME_PACK_DOTA2_ICONS = Object.freeze({
  pulse: [
    { tag: 'path', attrs: { d: 'M8 1.5l5.5 2.5v4.5c0 3.2-2.4 5.2-5.5 6-3.1-.8-5.5-2.8-5.5-6V4z' } },
    { tag: 'path', attrs: { d: 'M8 4.8L10.5 8 8 11.2 5.5 8z' } },
  ],
  bolt: [
    { tag: 'path', attrs: { d: 'M8 1.5l4.2 6.5L8 14.5 3.8 8z' } },
    { tag: 'circle', attrs: { cx: '8', cy: '8', r: '1.3', fill: 'currentColor', stroke: 'none' } },
  ],
  'chart-bar': [
    { tag: 'rect', attrs: { x: '2.2', y: '2.2', width: '11.6', height: '11.6', rx: '1.5' } },
    { tag: 'path', attrs: { d: 'M4.5 11.5L11.5 4.5M4.5 5.5h2M9.5 10.5h2' } },
  ],
  table: [
    { tag: 'path', attrs: { d: 'M2.5 3h11v10h-11zM2.5 6.5h11M6.5 6.5V13' } },
  ],
  sliders: [
    { tag: 'circle', attrs: { cx: '8', cy: '8', r: '5.5' } },
    { tag: 'path', attrs: { d: 'M5 11L11 5M5 5.5h1.5M9.5 10.5H11' } },
  ],
  flame: [
    { tag: 'path', attrs: { d: 'M8 1.8c2.6 2.6 4.5 4.9 4.5 7.7a4.5 4.5 0 1 1-9 0c0-2.8 1.9-5.1 4.5-7.7z' } },
    { tag: 'path', attrs: { d: 'M8 7v4.2' } },
  ],
});
