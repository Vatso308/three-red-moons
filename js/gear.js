// The gear editor, shared by the builder and the player card.
import * as E from './engine.js?v=1798820556';
import { h, modal, closeModal, sure } from './dom.js?v=1798820556';
import { note } from './marks.js?v=1798820556';

const TYPES = [['gun', 'Guns'], ['round', 'Ammunition'], ['melee', 'Melee weapons'], ['bow', 'Bows'], ['explosive', 'Explosives'], ['armor', 'Armor'], ['gear', 'Other gear']];
const KIND = { handgun: 'Handgun', rifle: 'Rifle', shotgun: 'Shotgun', special: 'Special' };
export function facts(b) {
  if (b.t === 'gun') return [`1d${b.die} ${b.dt}`, `${b.range} ft`, `${b.shots} shot${b.shots > 1 ? 's' : ''}`, `${b.hands} hand${b.hands > 1 ? 's' : ''}`, E.cap(b.prof), ...b.traits];
  if (b.t === 'melee') return [`1d${b.die} ${b.dt}`, `${b.hands} hand${b.hands > 1 ? 's' : ''}`, E.cap(b.prof), E.cap(b.group), ...b.traits];
  if (b.t === 'bow') return [`1d${b.die} ${b.dt}`, `${b.range} ft`, `${b.hands} hands`, E.cap(b.prof), ...b.traits];
  if (b.t === 'armor') return [E.cap(b.kind), `AC +${b.ac}`, `Dex cap +${b.dex}`, b.check ? `Check ${E.signed(b.check)}` : null, b.speed ? `Speed ${E.signed(b.speed)} ft` : null, `Strength +${b.str}`, b.level ? `Level ${b.level}` : null].filter(Boolean);
  if (b.t === 'round') return [b.guns === 'All' ? 'Any gun' : b.guns];
  return [b.level ? `Level ${b.level}` : null].filter(Boolean);
}
export function traitNotes(R, traits) {
  const seen = new Set();
  return traits.map((t) => [t, E.traitKey(t)]).filter(([, k]) => R.armory.traits[k] && !seen.has(k) && seen.add(k)).map(([t, k]) => h('p', { class: 'small' }, h('b', null, t + '. '), R.armory.traits[k]));
}
export const priceText = (p) => (p == null ? 'No price set' : p === 0 ? 'Free' : E.money(p));

export function gearEditor(ctx, c, save, issues) {
  const { R } = ctx, w = E.wallet(R, c);
  const addItem = (type) => {
    let q = '', d;
    const list = [...R.item.entries()].filter(([, b]) => b.t === type);
    const take = (ref, b) => { const same = c.items.find((i) => i.ref === ref && !i.mods && !i.fit && !i.work && !i.found && i.price == null); if (same && ['round', 'explosive', 'gear'].includes(b.t)) same.qty++; else c.items.push({ uid: E.newId(), ref, qty: 1, ...(b.t === 'gun' ? { loaded: b.shots } : {}), ...(b.t === 'armor' && !c.items.some((i) => i.worn) ? { worn: true } : {}) }); save(); closeModal(); };
    d = modal(TYPES.find((t) => t[0] === type)[1], (redraw) => [
      list.length > 12 ? h('input', { type: 'search', placeholder: 'Search', 'aria-label': 'Search', value: q, oninput: (e) => { q = e.target.value; const p = e.target.selectionStart; redraw(); const i = d.querySelector('input[type=search]'); i.focus(); i.setSelectionRange(p, p); } }) : null,
      h('ul', { class: 'picks' }, list.filter(([, b]) => b.name.toLowerCase().includes(q.toLowerCase())).map(([ref, b]) => h('li', null,
        h('div', { class: 'pick-head' }, h('b', null, b.name), h('span', { class: 'dim' }, [b.kind && KIND[b.kind], priceText(b.price)].filter(Boolean).join(', ')), h('button', { type: 'button', class: 'btn sm', onclick: () => take(ref, b) }, 'Add')),
        b.ask ? h('p', { class: 'ask' }, 'Ask your GM. ', b.note || 'No shop sells it.') : null,
        h('p', { class: 'small' }, facts(b).join(' · ')), b.text && b.text !== 'None' ? h('p', { class: 'small' }, b.text + (/[.]$/.test(b.text) ? '' : '.'), b.drawback && b.drawback !== 'None' ? ` ${b.drawback}.` : '') : null, traitNotes(R, b.traits || []))))]);
  };
  const addCustom = () => { const f = { name: '', gp: '', note: '' }; modal('Something else', () => [
    h('label', null, 'What is it?', h('input', { type: 'text', maxlength: 120, oninput: (e) => { f.name = e.target.value; } })), h('label', null, 'Price in gp', h('input', { type: 'number', min: 0, step: '0.01', oninput: (e) => { f.gp = e.target.value; } })),
    h('label', null, 'What does it do?', h('textarea', { rows: 3, oninput: (e) => { f.note = e.target.value; } })), h('p', { class: 'small dim' }, 'Your GM sees a note about anything that isn’t in the rules.'),
    h('button', { type: 'button', class: 'btn', onclick: () => { if (!f.name.trim()) return; c.items.push({ uid: E.newId(), ref: '', name: f.name.trim(), qty: 1, price: Math.max(0, Math.round((+f.gp || 0) * 100)), ...(f.note ? { note: f.note } : {}) }); save(); closeModal(); } }, 'Add it')]); };

  const extras = (it) => {
    const b = E.baseItem(R, it); const armor = b && b.t === 'armor', gun = b && b.t === 'gun', weapon = b && ['gun', 'melee', 'bow'].includes(b.t), clothes = it.ref.startsWith('gear:clothing');
    const toggle = (key, id, s) => { const l = new Set(it[key] || []); l.has(id) ? l.delete(id) : l.add(id); it[key] = [...l]; if (!it[key].length) delete it[key]; s(); };
    const check = (key, x, s, prob) => h('li', null, h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: (it[key] || []).includes(x.id), onchange: () => toggle(key, x.id, s) }), h('span', null, h('b', null, x.name), ` (level ${x.level}, ${E.money(x.price)}). ${x.text}.`, x.drawback ? h('i', null, ` ${x.drawback}.`) : null, prob ? note({ sev: 'illegal', text: prob }) : null)));
    modal(E.itemName(R, it), (redraw) => { const s = () => { save(); redraw(); }; return [
      b ? h('p', null, facts(b).join(' · ')) : null, b && b.text && b.text !== 'None' ? h('p', null, b.text + (/[.]$/.test(b.text) ? '' : '.')) : null, traitNotes(R, (b && b.traits) || []),
      gun ? [h('h3', null, 'Mods: two slots'), h('ul', { class: 'ticks' }, R.armory.mods.map((m) => check('mods', m, s, E.modProblem(R, it, m.id))))] : null,
      armor ? [h('h3', null, 'Fittings: two at most'), h('ul', { class: 'ticks' }, R.armory.fittings.map((m) => check('fit', m, s)))] : null,
      armor || clothes ? [h('h3', null, 'Workmanship'), h('select', { 'aria-label': 'Workmanship', onchange: (e) => { if (e.target.value) it.work = e.target.value; else delete it.work; s(); } }, h('option', { value: '' }, 'Ordinary'), R.armory.workmanship.map((x) => h('option', { value: x.id, selected: it.work === x.id }, `${x.name}, level ${x.level}: ${x.text}`)))] : null,
      weapon ? [h('h3', null, 'Rune'), h('select', { 'aria-label': 'Rune', onchange: (e) => { if (e.target.value) it.rune = e.target.value; else delete it.rune; s(); } }, h('option', { value: '' }, 'None'), R.armory.runes.map((x) => h('option', { value: x.id, selected: it.rune === x.id }, `${x.name}: ${x.text}`)))] : null,
      h('h3', null, 'Record'), h('label', null, 'Name', h('input', { type: 'text', maxlength: 120, value: it.name || '', placeholder: E.itemName(R, it), onchange: (e) => { const v = e.target.value.trim(); if (v) it.name = v; else if (it.ref) delete it.name; s(); } })),
      h('label', null, 'Price paid, in gp', h('input', { type: 'number', min: 0, step: '0.01', value: it.price != null ? it.price / 100 : '', placeholder: b && b.price != null ? String(b.price / 100) : 'not set', onchange: (e) => { if (e.target.value === '') delete it.price; else it.price = Math.max(0, Math.round(+e.target.value * 100)); s(); } })),
      h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: !!it.found, onchange: (e) => { if (e.target.checked) it.found = true; else delete it.found; s(); } }), h('span', null, 'Found or given, so it cost nothing')),
      h('label', null, 'Notes', h('textarea', { rows: 2, onchange: (e) => { if (e.target.value) it.note = e.target.value; else delete it.note; s(); } }, it.note || ''))]; });
  };
  const rows = c.items.map((it) => {
    const b = E.baseItem(R, it), p = E.itemPrice(R, it), mine = issues.filter((x) => x.at === 'item-' + it.uid);
    const wearable = b && (b.t === 'armor' || it.ref.startsWith('gear:clothing'));
    const bits = [...(it.mods || []).map((m) => (R.mod.get(m) || { name: m }).name), ...(it.fit || []).map((m) => (R.fitting.get(m) || { name: m }).name), it.work && (R.work.get(it.work) || {}).name, it.rune && (R.rune.get(it.rune) || {}).name].filter(Boolean);
    return h('li', { class: mine.some((x) => x.sev === 'illegal') ? 'bad' : '' }, h('div', { class: 'item' },
      h('button', { type: 'button', class: 'link name', onclick: () => extras(it) }, E.itemName(R, it)),
      wearable ? h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: !!it.worn, onchange: (e) => { if (e.target.checked) { if (b.t === 'armor') c.items.forEach((i) => { if ((E.baseItem(R, i) || {}).t === 'armor') delete i.worn; }); it.worn = true; } else delete it.worn; save(); } }), h('span', null, 'Worn')) : null,
      h('span', { class: 'qty' }, h('button', { type: 'button', 'aria-label': `One less ${E.itemName(R, it)}`, disabled: it.qty < 1, onclick: () => { it.qty--; save(); } }, '–'), h('output', null, it.qty), h('button', { type: 'button', 'aria-label': `One more ${E.itemName(R, it)}`, onclick: () => { it.qty++; save(); } }, '+')),
      h('span', { class: 'price' }, it.found ? 'Found' : p.unpriced ? 'No price set' : E.money(p.each * it.qty)),
      sure('Remove', 'Sure?', () => { c.items = c.items.filter((i) => i !== it); save(); }, 'link')),
    bits.length ? h('p', { class: 'small' }, bits.join(', ')) : null, it.note ? h('p', { class: 'small' }, it.note) : null, mine.map(note));
  });
  const unpriced = c.items.some((i) => E.itemPrice(R, i).unpriced);
  let cash = '';
  return [
    h('div', { class: 'purse' + (w.left < 0 ? ' bad' : '') }, h('div', null, h('small', null, 'Purse'), h('b', null, E.money(w.left))), h('div', null, h('small', null, 'Spent'), h('b', null, E.money(w.spent))), h('div', null, h('small', null, 'Started with'), h('b', null, E.money(c.start.money))),
      c.earned ? h('div', null, h('small', null, 'Since then'), h('b', null, (c.earned > 0 ? '+' : '') + E.money(c.earned))) : null),
    issues.filter((x) => ['money', 'earned', 'worn', 'named'].includes(x.at)).map(note),
    h('details', { 'data-k': 'cash' }, h('summary', null, 'Add or take money'), h('div', { class: 'row' }, h('input', { type: 'number', step: '0.01', 'aria-label': 'Amount in gp', placeholder: 'gp', oninput: (e) => { cash = e.target.value; } }), h('button', { type: 'button', class: 'btn sm', onclick: () => { c.earned += Math.round((+cash || 0) * 100); save(); } }, 'Add'), h('button', { type: 'button', class: 'plain', onclick: () => { c.earned -= Math.round((+cash || 0) * 100); save(); } }, 'Take'))),
    h('div', { class: 'row wrap' }, TYPES.map(([t, n]) => h('button', { type: 'button', class: 'plain', onclick: () => addItem(t) }, n)), h('button', { type: 'button', class: 'plain', onclick: addCustom }, 'Something else')),
    rows.length ? h('ul', { class: 'items' }, rows) : h('p', { class: 'dim' }, 'Nothing carried.'),
    unpriced ? h('p', { class: 'small' }, 'The armory has no prices for guns, bows and melee weapons yet, so they cost nothing here. Press an item’s name to enter what you paid.') : null,
  ];
}
