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
let current = null;
export function closeModal() { if (current) current.close(); }
/** body(redraw) returns the contents. */
export function modal(title, body) {
  closeModal();
  const box = h('div', { class: 'modal-body' }); const draw = () => box.replaceChildren(...[body(draw)].flat(Infinity).filter(Boolean));
  const d = h('dialog', { class: 'paper', 'aria-label': title, onclick: (e) => { if (e.target === d) d.close(); }, onclose: () => { d.remove(); if (current === d) current = null; } },
    h('div', { class: 'modal-head' }, h('h2', null, title), h('button', { type: 'button', class: 'plain', onclick: () => d.close() }, 'Close')), box);
  document.body.append(d); current = d; draw(); d.showModal(); return d;
}
