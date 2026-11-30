/**
 * @fileoverview Dynamic SVG icon component and incremental icon patcher.
 */

import { SVG_ICON_DEFS } from './svgRegistry.js';
import { getActiveThemePackState, resolveThemePackIcon } from '../themepacks/registry.js';

export const SVG_NS = 'http://www.w3.org/2000/svg';

export function createSvgIcon(name, { size = 14, className = '' } = {}) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  if (className) {
    svg.setAttribute('class', `svg-icon ${className}`.trim());
  } else {
    svg.setAttribute('class', 'svg-icon');
  }
  patchSvgIcon(svg, name);
  return svg;
}

export function patchSvgIcon(svgEl, name) {
  const activePack = getActiveThemePackState().packId;
  if (!svgEl || (svgEl.dataset?.iconName === name && svgEl.dataset?.iconPack === activePack)) {
    return false;
  }
  if (svgEl.dataset) {
    svgEl.dataset.iconName = name;
    svgEl.dataset.iconPack = activePack;
  }
  while (svgEl.firstChild) {
    svgEl.removeChild(svgEl.firstChild);
  }
  const shapes = resolveThemePackIcon(name) || SVG_ICON_DEFS[name] || SVG_ICON_DEFS.dot;
  for (const shape of shapes) {
    const child = document.createElementNS(SVG_NS, shape.tag);
    for (const [k, v] of Object.entries(shape.attrs)) {
      child.setAttribute(k, v);
    }
    svgEl.appendChild(child);
  }
  return true;
}

export function refreshAllSvgIcons(root = typeof document !== 'undefined' ? document : null) {
  if (!root || typeof root.querySelectorAll !== 'function') return 0;
  let updated = 0;
  const nodes = root.querySelectorAll('svg.svg-icon[data-icon-name]');
  for (const svgEl of nodes) {
    const name = svgEl.dataset?.iconName;
    if (name && patchSvgIcon(svgEl, name)) {
      updated += 1;
    }
  }
  return updated;
}
