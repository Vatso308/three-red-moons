// Small DOM helper. Text always goes in through text nodes, so imported characters can't inject markup.
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (['value', 'checked', 'open', 'selected', 'disabled'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids); return el;
}
function add(el, kids) { for (const k of kids.flat(Infinity)) if (k != null && k !== false && k !== '') el.append(k instanceof Node ? k : document.createTextNode(String(k))); }
export const $ = (s) => document.querySelector(s);

export function toast(text) {
  const t = $('#toast'); t.textContent = text; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3500);
}
/** A button that needs a second press, for anything that can't be undone. */
export function sure(label, ask, fn, cls = 'plain') {
  let armed = false;
  const b = h('button', { type: 'button', class: cls, onclick: () => { if (armed) return fn(); armed = true; b.textContent = ask; b.classList.add('armed'); setTimeout(() => { armed = false; b.textContent = label; b.classList.remove('armed'); }, 4000); } }, label);
  return b;
}
export async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done); } catch { modal('Copy this', () => [h('textarea', { class: 'copybox', rows: 6, readonly: true, onfocus: (e) => e.target.select() }, text)]); }
}
export function download(name, text) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function pickFiles(fn) {
  const i = h('input', { type: 'file', accept: '.json,application/json', multiple: true, hidden: true, onchange: async () => { const fs = [...i.files]; i.remove(); for (const f of fs) { if (f.size > 2e6) { toast(`${f.name} is too big to be a character.`); continue; } await fn(await f.text(), f.name); } } });
  document.body.append(i); i.click();
}
// A window, and a side panel that can open on top of it.
const open = { modal: null, drawer: null };
export function closeModal() { closeDrawer(); if (open.modal) open.modal.close(); }
export function closeDrawer() { if (open.drawer) open.drawer.close(); }
function dialog(kind, title, body, action) {
  const box = h('div', { class: 'modal-body' }), draw = () => box.replaceChildren(...[body(draw)].flat(Infinity).filter(Boolean));
  const d = h('dialog', { class: kind, 'aria-label': typeof title === 'string' ? title : title[0], onclick: (e) => { if (e.target === d) d.close(); }, onclose: () => { d.remove(); if (open[kind] === d) open[kind] = null; } },
    h('div', { class: 'modal-head' }, h('h2', null, title), action || null, h('button', { type: 'button', class: 'round sm', 'aria-label': 'Close', onclick: () => d.close() }, '×')), box);
  document.body.append(d); open[kind] = d; draw(); d.showModal(); return d;
}
/** body(redraw) returns the contents. */
export function modal(title, body) { closeModal(); return dialog('modal', title, body); }
export function drawer(title, body, action) { closeDrawer(); return dialog('drawer', title, body, action); }
