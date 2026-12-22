// Everything the learner does is kept in this browser. No account, no server.
const KEY = 'shearline-progress';
const PREFIX = 'SHEARLINE1.';
const blank = () => ({ lessons: {}, quiz: {}, labs: {}, bounty: { found: {}, reports: {}, penalties: 0 }, checks: {}, last: '' });
let state = blank();
let saving = true;
const subs = new Set();

// Only copies known shapes, so a hand-edited import cannot inject anything odd.
export function clean(x) {
  const out = blank();
  const id = k => /^[a-z0-9:_-]{1,60}$/i.test(k);
  const obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o).filter(([k]) => id(k)) : []);
  if (!x || typeof x !== 'object') return out;
  for (const [k, v] of obj(x.lessons)) if (Number.isFinite(v)) out.lessons[k] = v;
  for (const [k, v] of obj(x.quiz)) if (v === true) out.quiz[k] = true;
  for (const [k, v] of obj(x.checks)) if (v === true) out.checks[k] = true;
  for (const [k, v] of obj(x.labs)) if (Array.isArray(v)) out.labs[k] = [...new Set(v.filter(n => Number.isInteger(n) && n >= 0 && n < 12))];
  const b = x.bounty || {};
  for (const [k, v] of obj(b.found)) if (v === true) out.bounty.found[k] = true;
  for (const [k, v] of obj(b.reports)) if (Number.isFinite(v)) out.bounty.reports[k] = Math.max(0, Math.min(1000, v));
  if (Number.isFinite(b.penalties)) out.bounty.penalties = Math.max(0, Math.min(1e5, b.penalties));
  if (typeof x.last === 'string' && id(x.last)) out.last = x.last;
  return out;
}
try { state = clean(JSON.parse(localStorage.getItem(KEY))); } catch { state = blank(); }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); saving = true; } catch { saving = false; }
  subs.forEach(f => f());
}
export const onChange = f => { subs.add(f); return () => subs.delete(f); };
export const canSave = () => saving;
export const get = () => state;

export const lessonDone = id => !!state.lessons[id];
export function setLesson(id, on = true) { if (on) state.lessons[id] ||= Date.now(); else delete state.lessons[id]; save(); }
export const quizDone = k => !!state.quiz[k];
export function setQuiz(k) { state.quiz[k] = true; save(); }
export const labSteps = id => state.labs[id] || [];
export function setLabStep(id, i) { const a = (state.labs[id] ||= []); if (!a.includes(i)) a.push(i); save(); }
export function resetLab(id) { delete state.labs[id]; save(); }
export const checked = k => !!state.checks[k];
export function setCheck(k, on) { if (on) state.checks[k] = true; else delete state.checks[k]; save(); }
export function setLast(id) { if (state.last !== id) { state.last = id; save(); } }
export const bounty = () => state.bounty;
export function setFound(k) { state.bounty.found[k] = true; save(); }
export function setReport(k, pts) { state.bounty.reports[k] = Math.max(pts, state.bounty.reports[k] || 0); save(); }
export function penalise(n) { state.bounty.penalties += n; save(); }
export function resetBounty() { state.bounty = blank().bounty; save(); }
export function resetAll() { state = blank(); save(); }

export const exportText = () => PREFIX + btoa(JSON.stringify(state));
export function importText(t) {
  const x = String(t).trim();
  if (!x.startsWith(PREFIX)) throw new Error('That text is not a Shearline export. It should start with ' + PREFIX);
  let data;
  try { data = JSON.parse(atob(x.slice(PREFIX.length))); } catch { throw new Error('The export text is damaged or cut short. Copy all of it and try again.'); }
  state = clean(data); save();
}
