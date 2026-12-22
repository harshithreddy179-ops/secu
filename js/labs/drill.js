// Builds a lab from evidence and questions. A step has text to study (`show`) and one task:
//   ask:  { label, accept: [string | RegExp], say, near: [[RegExp, message]] }
//   pick: [{ id, text, code, right, say }]
//   tick: { list: [{ id, text, right, say }], say }
//   bench: (ctx) => nodes        for steps with their own simulator, which must give answer and wrong
// The official answer and one wrong answer are worked out here, so the tests can play every step.
import { h, clear } from '../dom.js';
import { answerForm, choices, checks } from './index.js';

const norm = t => t.trim().replace(/\s+/g, ' ');
const fits = (rule, t) => rule instanceof RegExp ? rule.test(norm(t)) : norm(rule).toLowerCase() === norm(t).toLowerCase();
export const code = (text, cap) => h('figure', { class: 'code' }, cap ? h('figcaption', {}, cap) : null, h('pre', { tabindex: 0 }, h('code', {}, text)));

export function drill(steps) {
  for (const x of steps) {
    x.hints ||= [];
    if (x.ask) { x.answer ||= [['fill', 'answer', x.ask.is], ['click', 'answer-go']]; x.wrong ||= [['fill', 'answer', x.ask.not || 'nothing at all'], ['click', 'answer-go']]; }
    if (x.pick) { x.answer ||= [['click', x.pick.find(c => c.right).id]]; x.wrong ||= [['click', x.pick.find(c => !c.right).id]]; }
    if (x.tick) { x.answer ||= [...x.tick.list.map(c => [c.right ? 'check' : 'uncheck', c.id]), ['click', 'apply']]; x.wrong ||= [['check', x.tick.list.find(c => !c.right).id], ['click', 'apply']]; }
  }
  return {
    steps,
    mount(ctx) {
      const panel = h('div', { class: 'panel' }); ctx.bench.append(panel);
      return { step: i => {
        const x = steps[i], show = (x.show || []).map(([cap, text]) => code(text, cap));
        if (x.bench) return clear(panel, show, x.bench(ctx, code));
        if (x.ask) return clear(panel, show, answerForm({ label: x.ask.label, placeholder: x.ask.placeholder || '', onSubmit: t => {
          if ([x.ask.is, ...(x.ask.accept || [])].some(r => fits(r, t))) return ctx.pass(x.ask.say);
          const near = (x.ask.near || []).find(([r]) => r.test(t)); ctx.no(near ? near[1] : x.ask.no || 'Not that. Go back to the evidence and follow it one step at a time.');
        } }));
        if (x.pick) return clear(panel, show, choices(x.pick, c => c.right ? ctx.pass(c.say) : ctx.no(c.say)));
        return clear(panel, show, checks(x.tick.list, on => {
          const bad = x.tick.list.find(c => on.includes(c.id) && !c.right), miss = x.tick.list.filter(c => c.right && !on.includes(c.id));
          if (bad) return ctx.no(bad.say); if (miss.length) return ctx.no(`${miss.length === 1 ? 'One thing is' : miss.length + ' things are'} still missing. ${miss[0].say}`); ctx.pass(x.tick.say);
        }, x.tick.button || 'Apply these'));
      } };
    },
  };
}
