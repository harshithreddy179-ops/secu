// One small drawing per lab. Classes a, b and c are what CSS moves on hover.
import { s } from './dom.js';
const r = (x, y, w, ht, c, o = {}) => s('rect', { x, y, width: w, height: ht, class: c, ...o }), p = (d, c) => s('path', { d, class: c });
const G = {
  terminal: () => [p('M20 34l16 14-16 14', 'ln'), r(44, 58, 28, 6, 'f a'), r(20, 76, 70, 5, 'd'), r(20, 88, 44, 5, 'd')],
  subnet: () => Array.from({ length: 24 }, (_, i) => r(14 + (i % 8) * 16, 28 + (i / 8 | 0) * 24, 12, 18, i < 13 ? 'f' : 'o', { 'data-i': i })).concat(p('M94 44v32M14 0', 'red a')),
  packets: () => [0, 1, 2, 3, 4].map(i => r(14, 24 + i * 16, 112, 10, i === 2 ? 'f a' : 'd')).concat(s('circle', { cx: 98, cy: 62, r: 20, class: 'ln b' }), p('M112 77l16 16', 'ln b')),
  sqli: () => [s('ellipse', { cx: 70, cy: 30, rx: 40, ry: 12, class: 'ln' }), p('M30 30v54c0 7 18 12 40 12s40-5 40-12V30M30 57c0 7 18 12 40 12s40-5 40-12', 'ln'), s('text', { x: 62, y: 66, class: 'q a' }, "'")],
  xss: () => [p('M46 34L20 60l26 26M94 34l26 26-26 26', 'ln'), p('M80 26L60 94', 'red a')],
  request: () => [r(14, 26, 78, 26, 'ln'), p('M92 39h28m-9-8l9 8-9 8', 'red a'), r(48, 66, 78, 26, 'f'), p('M48 79H20m9-8l-9 8 9 8', 'ln b')],
  crypto: () => Array.from({ length: 35 }, (_, i) => { const x = i % 7, y = i / 7 | 0, on = [2, 3, 4, 8, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34].includes(i); return r(22 + x * 14, 24 + y * 14, 12, 12, on ? 'f' : 'd', { 'data-i': i % 5 }); }),
  passwords: () => [0, 1, 2, 3].map(i => s('circle', { cx: 28 + i * 28, cy: 42, r: 8, class: 'f' })).concat(r(14, 70, 112, 8, 'd'), r(14, 70, 34, 8, 'red-f a'), r(14, 84, 112, 8, 'd')),
  stack: () => [r(38, 20, 64, 16, 'ln'), r(38, 40, 64, 16, 'ln'), r(38, 60, 64, 16, 'f a'), r(38, 80, 64, 16, 'f'), p('M118 92V28m-7 9l7-9 7 9', 'red b')],
  reverse: () => [s('circle', { cx: 70, cy: 60, r: 18, class: 'ln' }), s('circle', { cx: 70, cy: 60, r: 6, class: 'f' }), p('M70 22v14M70 84v14M32 60h14M94 60h14M43 33l10 10M87 77l10 10M97 33L87 43M53 77L43 87', 'ln a')],
  logs: () => [0, 1, 2, 3, 4, 5].map(i => r(14, 22 + i * 13, [90, 70, 104, 60, 96, 80][i], 6, i === 3 ? 'red-f a' : 'd')).concat(p('M84 61l8 0m-4-4l4 4-4 4', 'red')),
  'web-server': () => [r(40, 20, 64, 16, 'ln'), r(40, 40, 64, 16, 'ln'), r(40, 60, 64, 16, 'ln'), s('circle', { cx: 24, cy: 48, r: 7, class: 'f a' }), p('M31 48h9', 'red a'), p('M104 32h24m-9-7l9 7-9 7', 'red b')],
  'binary': () => [r(30, 22, 80, 14, 'ln'), r(30, 40, 80, 14, 'ln'), r(30, 58, 80, 14, 'f a'), r(30, 76, 80, 14, 'ln'), p('M70 58 L70 96', 'red b'), s('text', { x: 44, y: 70, class: 'q a' }, 'ret')],
  'web-state': () => [r(24, 30, 36, 20, 'ln'), r(80, 30, 36, 20, 'ln'), p('M60 40h20m-7-6l7 6-7 6', 'red a'), p('M60 68h20', 'ln b'), s('circle', { cx: 42, cy: 74, r: 7, class: 'f b' }), s('circle', { cx: 98, cy: 74, r: 7, class: 'f b' })],
  'crypto-attacks': () => [p('M40 44a20 20 0 1 1 0 40', 'ln'), p('M40 44a20 20 0 1 0 0 40', 'ln b'), r(62, 54, 36, 20, 'red'), p('M70 54v-6a10 10 0 0 1 20 0', 'ln a')],
  'ad': () => [r(30, 30, 24, 24, 'ln'), r(66, 30, 24, 24, 'ln'), r(48, 60, 24, 24, 'red'), p('M42 54l12 6m24-6l-12 6', 'ln b')],
  'cloud': () => [p('M34 64a16 16 0 0 1 2-31 20 20 0 0 1 38 4 12 12 0 0 1-4 27z', 'ln'), r(54, 50, 16, 14, 'red a'), p('M58 50v-5a5 5 0 0 1 10 0', 'ln b')],
  'siem': () => [r(16, 20, 108, 8, 'd'), r(16, 34, 108, 8, 'd'), r(16, 48, 72, 8, 'f a'), p('M18 66h104l-38 26v18h-28v-18z', 'ln'), s('circle', { cx: 70, cy: 86, r: 6, class: 'red-f b' })],
  'triage': () => [r(20, 18, 62, 84, 'ln'), r(30, 32, 42, 6, 'd'), r(30, 46, 42, 6, 'f a'), r(30, 60, 28, 6, 'd'), s('circle', { cx: 92, cy: 82, r: 18, class: 'ln b' }), p('M105 95l16 16', 'ln b')],
  'fuzzing': () => Array.from({ length: 12 }, (_, i) => r(14 + (i % 6) * 18, 26 + (i / 6 | 0) * 20, 12, 12, [2, 5, 7].includes(i) ? 'f a' : 'd')).concat(r(14, 74, 112, 12, 'red-f b'), p('M30 90h80', 'ln')),
  'prompt': () => [p('M20 22h100v54H72l-16 16v-16H20z', 'ln'), r(32, 38, 64, 6, 'd'), r(32, 52, 44, 6, 'f a'), s('circle', { cx: 104, cy: 30, r: 9, class: 'red-f b' })],
  'design': () => [r(20, 24, 40, 30, 'ln'), r(80, 24, 40, 30, 'f a'), r(50, 72, 40, 30, 'ln'), p('M40 54v9h60v9M70 72v-9', 'ln b'), p('M100 20l6 0m-3-3v6', 'red')],
  'log4shell': () => [r(16, 24, 108, 7, 'd'), r(16, 38, 70, 7, 'd'), r(16, 52, 108, 7, 'f a'), r(16, 66, 54, 7, 'd'), s('text', { x: 92, y: 60, class: 'q a' }, '${}'), p('M96 80l16 16M112 80l-16 16', 'red b')],
  'capstone': () => [s('circle', { cx: 28, cy: 34, r: 12, class: 'ln' }), s('circle', { cx: 112, cy: 34, r: 12, class: 'f a' }), s('circle', { cx: 70, cy: 92, r: 12, class: 'ln' }), p('M40 34h60M34 46l28 38M106 46l-28 38', 'ln b'), s('circle', { cx: 70, cy: 34, r: 7, class: 'red-f b' })],
  spot: () => [0, 1, 2, 3, 4].map(i => r(26, 24 + i * 16, [60, 84, 72, 90, 44][i], 7, 'd')).concat(r(14, 51, 112, 17, 'ln a'), p('M14 59h6', 'red')),
};
export const glyph = id => s('svg', { class: 'glyph g-' + id, viewBox: '0 0 140 118', 'aria-hidden': 'true' }, G[id]());
