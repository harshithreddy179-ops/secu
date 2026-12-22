// A small Markdown renderer. All text is escaped first; only the tags written
// here can ever reach the page. No raw HTML passes through.
export const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function inline(src) {
  const keep = [];
  const hold = html => `\u0000${keep.push(html) - 1}\u0000`;
  let t = String(src).replace(/\u0000/g, '');
  t = t.replace(/(`+)(.+?)\1/g, (_, f, c) => hold(`<code>${esc(c.trim())}</code>`));
  t = t.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, term, label) =>
    hold(`<button type="button" class="term" data-term="${esc(term.toLowerCase())}">${esc(label || term)}</button>`));
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    if (/^#[\w-]+$/.test(url)) return hold(`<a href="${esc(url)}">${esc(label)}</a>`);
    if (/^https:\/\//.test(url)) return hold(`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`);
    return hold(esc(label));
  });
  t = esc(t)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>');
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[+i]);
}

// [title, look]. The look is one of the box styles in the stylesheet.
const LOOK = { before: 'note', incident: 'note', detect: 'spot', weak: 'warn', guided: 'try', hinted: 'try', blind: 'try', challenge: 'try', sources: 'note', local: 'try' };
const BOX = { before: 'Before you start', incident: 'It really happened', detect: 'What the logs show', weak: 'How the defence gets weakened', guided: 'Lab, guided', hinted: 'Lab, with a hint', blind: 'Lab, blind', challenge: 'Open challenge', sources: 'Sources', local: 'On your own machine', worked: 'Worked example', fix: 'How to fix it', spot: 'How to spot it', try: 'Try this', warn: 'Careful', note: 'Note', law: 'Stay legal' };

function list(lines, ordered) {
  const items = [];
  for (const l of lines) {
    const m = l.match(/^(?:[-*]|\d+\.)\s+(.*)$/);
    if (m) items.push([m[1]]); else items[items.length - 1].push(l.replace(/^\s{2,4}/, ''));
  }
  const tag = ordered ? 'ol' : 'ul';
  return `<${tag}>${items.map(([a, ...rest]) => `<li>${inline(a)}${rest.length ? render(rest.join('\n')) : ''}</li>`).join('')}</${tag}>`;
}

export function render(src) {
  const L = String(src).replace(/\r/g, '').split('\n');
  let out = '', i = 0;
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^```(\w*)\s*(.*)$/))) {
      const buf = []; i++;
      while (i < L.length && !L[i].startsWith('```')) buf.push(L[i++]);
      i++;
      const body = esc(buf.join('\n')).replace(/^(\s*(?:#|\/\/|--)\s.*)$/gm, '<span class="c">$1</span>');
      out += `<figure class="code">${m[2] ? `<figcaption>${esc(m[2])}</figcaption>` : ''}<pre tabindex="0"><code>${body}</code></pre></figure>`;
      continue;
    }
    if ((m = l.match(/^:::(\w+)\s*(.*)$/))) {
      const kind = BOX[m[1]] ? m[1] : 'note', buf = []; i++;
      while (i < L.length && L[i].trim() !== ':::') buf.push(L[i++]);
      i++;
      const title = BOX[kind] + (m[2] ? `: ${m[2]}` : '');
      out += `<section class="box ${LOOK[kind] || kind}"><h3 id="${slug(title)}">${inline(title)}</h3>${render(buf.join('\n'))}</section>`;
      continue;
    }
    if ((m = l.match(/^\{\{(\w+):([\w-]+)\}\}$/))) { out += `<div data-embed="${m[1]}" data-id="${m[2]}"></div>`; i++; continue; }
    if ((m = l.match(/^(#{2,4})\s+(.*)$/))) { const n = m[1].length; out += `<h${n} id="${slug(m[2])}">${inline(m[2])}</h${n}>`; i++; continue; }
    if (/^\|/.test(l)) {
      const rows = [];
      while (i < L.length && /^\|/.test(L[i])) rows.push(L[i++].replace(/^\||\|\s*$/g, '').split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|')));
      const [head, , ...body] = rows;
      out += `<div class="tbl" tabindex="0"><table><thead><tr>${head.map(c => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      continue;
    }
    if (/^>\s?/.test(l)) { const b = []; while (i < L.length && /^>\s?/.test(L[i])) b.push(L[i++].replace(/^>\s?/, '')); out += `<blockquote>${render(b.join('\n'))}</blockquote>`; continue; }
    if (/^([-*]|\d+\.)\s+/.test(l)) {
      const ordered = /^\d/.test(l), b = [];
      while (i < L.length && (/^([-*]|\d+\.)\s+/.test(L[i]) || /^\s{2,}\S/.test(L[i]))) b.push(L[i++]);
      out += list(b, ordered); continue;
    }
    const p = [];
    while (i < L.length && L[i].trim() && !/^(```|:::|\{\{|#{2,4}\s|\||>\s?|([-*]|\d+\.)\s)/.test(L[i])) p.push(L[i++]);
    if (!p.length) p.push(L[i++]);
    out += `<p>${inline(p.join(' '))}</p>`;
  }
  return out;
}
