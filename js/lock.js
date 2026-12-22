// Small lock meters. One pin for each step; a pin level with the red line is a step done.
import { s } from './dom.js';

export function pinRow(total, isSet, cls = '') {
  const w = 14, svg = s('svg', { class: 'pinrow ' + cls, viewBox: `0 0 ${total * w} 34`, width: total * w, height: 34, 'aria-hidden': 'true' });
  for (let i = 0; i < total; i++) svg.append(s('g', { class: isSet(i) ? 'on' : '' }, s('rect', { class: 'pr-d', x: i * w + 3, y: 4, width: 8, height: 12 }), s('path', { class: 'pr-k', d: `M${i * w + 3} 18h8v${5 + ((i * 7) % 4) * 2}l-2.500 4h-3l-2.500-4z` })));
  svg.append(s('rect', { class: 'pr-l', x: 0, y: 16.4, width: total * w, height: 1.2 }));
  return svg;
}
