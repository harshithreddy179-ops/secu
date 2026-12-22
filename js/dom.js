// Small DOM helpers. Text always goes in as text nodes, never as HTML.
const SVG = 'http://www.w3.org/2000/svg';

function build(node, props, kids) {
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'on') for (const [e, f] of Object.entries(v)) node.addEventListener(e, f);
    else if (k === 'css') for (const [p, x] of Object.entries(v)) node.style.setProperty(p, x);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'htmlFor') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  add(node, kids);
  return node;
}
function add(node, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false) continue;
    node.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}
export const h = (tag, props, ...kids) => build(document.createElement(tag), props, kids);
export const s = (tag, props, ...kids) => build(document.createElementNS(SVG, tag), props, kids);
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const clear = (n, ...kids) => { n.replaceChildren(); add(n, kids); return n; };
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const say = t => { const l = $('#live'); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = t; }, 30); } };

const ICONS = {
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 21 21',
  sun: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.500 10.500z',
  right: 'M4 12h15M13 6l6 6-6 6', left: 'M20 12H5M11 6l-6 6 6 6',
  check: 'M4 12.5l5.500 5.500L20 7', x: 'M5 5l14 14M19 5 5 19',
  book: 'M4 5.500c3-1.500 6-1 8 .8 2-1.800 5-2.300 8-.8V19c-3-1.500-6-1-8 .8-2-1.800-5-2.300-8-.8zM12 6.300V19.800',
  flask: 'M9 3h6M10 3v6L4.500 18.500A1.700 1.700 0 0 0 6 21h12a1.700 1.700 0 0 0 1.500-2.500L14 9V3M7.500 15h9',
  flag: 'M5 21V4M5 4.500h13l-3 4.500 3 4.500H5',
  key: 'M8 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 12h9M18 12v3.500M15 12v2.500',
  tool: 'M14.500 6.500a4.500 4.500 0 0 1 5.800-1L17 8.500 18 11l2.900.6a4.500 4.500 0 0 1-6.200 2.600L8 21l-4-4 6.800-6.600a4.500 4.500 0 0 1 3.700-3.900z',
  sound: 'M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11',
  mute: 'M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5',
  menu: 'M4 7h16M4 12h16M4 17h10', out: 'M9 5H5v14h14v-4M13 4h7v7M20 4l-9 9',
};
export const icon = (n, cls = '') => s('svg', { class: 'ico ' + cls, viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: ICONS[n] }));
