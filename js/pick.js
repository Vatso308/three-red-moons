// The "Select a ..." window: search, a list, and a side panel with the full text.
import { h, modal, closeModal, drawer } from './dom.js?v=1798824194';
import { icon, glyph } from './icons.js?v=1798824194';
import { note } from './marks.js?v=1798824194';
export const badge = (t, cls = '') => h('span', { class: 'badge ' + cls }, t);
/** A searchable text box that keeps its place when the list redraws. */
export function search(label, get, set) {
  return h('div', { class: 'search' }, icon('search'), h('input', { type: 'search', placeholder: label, 'aria-label': label, value: get(), oninput: (e) => set(e.target.value) }));
}
/**
 * rows: [{ id, name, lv, act, tags, problems, text, detail() }]. Rows with a broken rule stay hidden until asked for.
 * tabs: [[name, filter(row)]]. extra(query) can add a row, such as a new Lore.
 */
export function pick({ title, what, rows, onPick, tabs, extra, selected }) {
  let q = '', all = false, tab = 0; const broken = (r) => (r.problems || []).some((p) => p.sev === 'illegal');
  const take = (r) => { closeModal(); onPick(r.id, r); };
  const list = h('ul', { class: 'picks' }), tools = h('div', { class: 'pick-tools' });
  const draw = () => {
    const pool = (tabs ? rows.filter(tabs[tab][1]) : rows), hidden = pool.filter(broken).length, lq = q.toLowerCase().trim();
    const seen = pool.filter((r) => (all || !broken(r)) && `${r.name} ${r.text || ''}`.toLowerCase().includes(lq)).sort((a, b) => (lq ? b.name.toLowerCase().includes(lq) - a.name.toLowerCase().includes(lq) : 0));
    const more = extra && q.trim() ? extra(q.trim()) : null;
    list.replaceChildren(...[...seen.slice(0, 200), ...(more ? [more] : [])].map((r) => {
      const bad = broken(r), name = [r.lv != null ? h('small', { class: 'lv' }, r.lv + '.') : null, h('span', null, r.name), glyph(r.act)];
      const tags = h('span', { class: 'tags' }, (r.tags || []).map((t) => (t instanceof Node ? t : badge(t))), (r.problems || []).length ? h('b', { class: bad ? 'bang' : 'query', title: r.problems.map((p) => p.text).join(' ') }, bad ? '!' : '?') : null);
      const show = () => (r.detail ? drawer([r.name, ' ', glyph(r.act)], () => [(r.problems || []).map(note), r.detail()], h('button', { type: 'button', class: 'btn sm', onclick: () => take(r) }, `Select ${what}`)) : take(r));
      return h('li', { class: (bad ? 'bad' : '') + (r.id === selected ? ' on' : '') }, h('button', { type: 'button', class: 'pick-row', onclick: show }, h('span', { class: 'pick-name' }, name), tags), r.detail ? h('button', { type: 'button', class: 'pick-take', 'aria-label': `Select ${r.name}`, onclick: () => take(r) }, 'Select') : null);
    }));
    if (!list.children.length) list.append(h('li', { class: 'dim pad0' }, 'Nothing matches.'));
    tools.replaceChildren(...(hidden ? [h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: all, onchange: (e) => { all = e.target.checked; draw(); } }), h('span', null, `Show ${hidden} that break the rules`))] : []));
  };
  const tabBar = tabs ? h('div', { class: 'tabs', role: 'tablist' }, tabs.map(([n], i) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(i === 0), onclick: (e) => { tab = i; [...tabBar.children].forEach((b, j) => b.setAttribute('aria-selected', String(j === i))); draw(); } }, n))) : null;
  draw();
  modal(title, () => [tabBar, search('Search ' + what.toLowerCase().replace(/y$/, 'ie').replace(/s$/, 'se') + 's', () => q, (v) => { q = v; draw(); }), tools, list]);
}
/** A choice: a blue button while it is empty, and the name with "change" and "clear" once it is made. */
export function slot({ label, value, act, onPick, onClear, onShow, bad }) {
  if (!value) return h('div', { class: 'pill' }, h('button', { type: 'button', class: 'empty', onclick: onPick }, label));
  return h('div', { class: 'pill full' + (bad ? ' bad' : '') }, h('button', { type: 'button', class: 'pill-name', onclick: onShow || onPick }, bad ? h('b', { class: 'bang' }, '!') : null, value, glyph(act)),
    h('button', { type: 'button', 'aria-label': `Change ${value}`, title: 'Change', onclick: onPick }, icon('swap')), h('button', { type: 'button', 'aria-label': `Clear ${value}`, title: 'Clear', onclick: onClear }, icon('x')));
}
