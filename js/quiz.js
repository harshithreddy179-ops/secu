import { h, clear, icon, say } from './dom.js';
import { inline } from './markdown.js';
import * as P from './progress.js';
import { sparksAt } from './motion.js';

const md = (tag, t, cls) => { const n = h(tag, { class: cls }); n.innerHTML = inline(t); return n; };

// One question at a time stays open; a wrong pick explains nothing away, it just says try again.
export function quizView(lesson, onAll) {
  const box = h('section', { class: 'quiz', 'aria-labelledby': 'quiz-h' }, h('h2', { id: 'quiz-h' }, 'Check yourself'));
  lesson.quiz.forEach((q, qi) => {
    const key = `${lesson.id}:${qi}`;
    const out = h('div', { class: 'q-out', role: 'status' });
    const opts = q.options.map((o, oi) => h('button', { type: 'button', class: 'opt', 'data-right': null, 'data-o': oi }, h('span', { class: 'opt-pin', 'aria-hidden': 'true' }), md('span', o.text)));
    const reveal = () => {
      opts.forEach((b, i) => { b.disabled = true; b.classList.toggle('right', q.options[i].right); });
      clear(out, h('p', { class: 'ok' }, icon('check'), 'Right.'), md('p', q.why));
    };
    opts.forEach((b, i) => b.addEventListener('click', () => {
      if (q.options[i].right) {
        P.setQuiz(key); reveal(); sparksAt(b, { at: 0.06, n: 34 }); say('Right. ' + q.why);
        if (lesson.quiz.every((_, n) => P.quizDone(`${lesson.id}:${n}`))) onAll?.();
      } else {
        b.classList.add('wrong'); b.disabled = true;
        clear(out, h('p', { class: 'no' }, 'Not that one. Read the question again and pick another.'));
      }
    }));
    box.append(h('div', { class: 'q', 'data-q': qi }, md('h3', q.q), h('div', { class: 'opts' }, opts), out));
    if (P.quizDone(key)) reveal();
  });
  return box;
}
