import { h } from './dom.js?v=1798820401';
/** One warning line: red with an exclamation mark for broken rules, plain for things the GM decides. */
export const note = (x) => h('p', { class: x.sev === 'illegal' ? 'warn' : 'ask' }, h('b', { class: x.sev === 'illegal' ? 'bang' : 'query', 'aria-label': x.sev === 'illegal' ? 'Breaks the rules' : 'Ask your GM' }, x.sev === 'illegal' ? '!' : '?'), ' ', x.text);
/** Rules text: one paragraph a line, **bold** lead-ins, and lists for lines that start with a bullet. */
const inline = (t) => t.split('**').map((x, i) => (i % 2 ? h('b', null, x) : x));
export function lines(text, cls) {
  const out = []; let ul = null;
  for (const t of text.split('\n')) if (t.startsWith('• ')) { if (!ul) out.push(ul = h('ul', { class: 'rules' })); ul.append(h('li', null, inline(t.slice(2)))); } else { ul = null; out.push(h('p', { class: cls }, inline(t))); }
  return out;
}
/** The short version first, with the book's full text behind a click. */
export const brief = (x, key) => (x.short ? [lines(x.short), h('details', { class: 'full', 'data-k': 'full' + key }, h('summary', null, 'Full rules text'), lines(x.text))] : lines(x.text));
