import { h } from './dom.js';
/** One warning line: red with an exclamation mark for broken rules, plain for things the GM decides. */
export const note = (x) => h('p', { class: x.sev === 'illegal' ? 'warn' : 'ask' }, h('b', { class: x.sev === 'illegal' ? 'bang' : 'query', 'aria-label': x.sev === 'illegal' ? 'Breaks the rules' : 'Ask your GM' }, x.sev === 'illegal' ? '!' : '?'), ' ', x.text);
export const lines = (text) => text.split('\n').map((t) => h('p', null, t));
