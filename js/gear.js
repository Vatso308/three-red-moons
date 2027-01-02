// The gear editor, the sheet's Inventory tab.
import * as E from './engine.js?v=1798892898';
import { h, modal, closeModal, drawer, closeDrawer, sure } from './dom.js?v=1798892898';
import { icon } from './icons.js?v=1798892898';
import { pick, search, badge } from './pick.js?v=1798892898';
import { note } from './marks.js?v=1798892898';

const TYPES = [['gun', 'Guns'], ['round', 'Ammunition'], ['melee', 'Melee weapons'], ['bow', 'Bows'], ['explosive', 'Explosives'], ['armor', 'Armor'], ['shield', 'Shields'], ['gear', 'Other gear']];
const KIND = { handgun: 'Handgun', rifle: 'Rifle', shotgun: 'Shotgun', special: 'Special' };
export function facts(b) {
  if (b.t === 'gun') return [`1d${b.die} ${b.dt}`, `${b.range} ft`, `${b.shots} shot${b.shots > 1 ? 's' : ''}`, `${b.hands} hand${b.hands > 1 ? 's' : ''}`, E.cap(b.prof), ...b.traits];
  if (b.t === 'melee') return [`1d${b.die} ${b.dt}`, `${b.hands} hand${b.hands > 1 ? 's' : ''}`, E.cap(b.prof), E.cap(b.group), ...b.traits];
  if (b.t === 'bow') return [`1d${b.die} ${b.dt}`, `${b.range} ft`, `${b.hands} hands`, E.cap(b.prof), ...b.traits];
  if (b.t === 'armor') return [E.cap(b.kind), `AC +${b.ac}`, `Dex cap +${b.dex}`, b.check ? `Check ${E.signed(b.check)}` : null, b.speed ? `Speed ${E.signed(b.speed)} ft` : null, `Strength +${b.str}`, b.level ? `Level ${b.level}` : null].filter(Boolean);
  if (b.t === 'shield') return [`AC +${b.ac} while raised`, `Hardness ${b.hard}`, `${b.hp} HP, broken at ${b.broken}`, b.speed ? `Speed ${E.signed(b.speed)} ft` : null].filter(Boolean);
  if (b.t === 'round') return [b.guns === 'All' ? 'Any gun' : b.guns];
  return [b.level ? `Level ${b.level}` : null].filter(Boolean);
}
export function traitNotes(R, traits) {
  const seen = new Set();
  return traits.map((t) => [t, E.traitKey(t)]).filter(([, k]) => R.armory.traits[k] && !seen.has(k) && seen.add(k)).map(([t, k]) => h('p', { class: 'small' }, h('b', null, t + '. '), R.armory.traits[k]));
}
export const priceText = (p) => (p == null ? 'No price set' : p === 0 ? 'Free' : E.money(p));

/** What an item does, for the side panel. */
const itemText = (R, b) => [h('div', { class: 'tags left' }, [b.kind && KIND[b.kind], ...facts(b)].filter(Boolean).map((x) => badge(x))), b.ask ? note({ sev: 'ask', text: `Ask your GM. ${b.note || 'No shop sells it.'}` }) : null,
  h('p', null, h('b', null, 'Price '), priceText(b.price), b.ask && b.t !== 'armor' && b.price != null ? ' or so, from a private seller' : ''), b.text && b.text !== 'None' ? h('p', null, b.text + (/[.]$/.test(b.text) ? '' : '.')) : null, b.drawback && b.drawback !== 'None' ? h('p', null, h('b', null, 'Drawback '), b.drawback + '.') : null, traitNotes(R, b.traits || [])];
let query = '';

export function inventory(ctx, c, save) {
  const { R } = ctx, w = E.wallet(R, c), all = E.validate(R, c).filter((x) => x.step === 'gear'), issues = (it) => E.validate(R, c).filter((x) => x.at === 'item-' + it.uid);
  const take = (ref, b) => { const same = c.items.find((i) => i.ref === ref && !i.mods && !i.fit && !i.work && !i.found && i.price == null); if (same && ['round', 'explosive', 'gear'].includes(b.t)) same.qty++; else c.items.push({ uid: E.newId(), ref, qty: 1, ...(b.t === 'gun' ? { loaded: b.shots } : {}), ...((b.t === 'armor' && !c.items.some((i) => i.worn && (E.baseItem(R, i) || {}).t === 'armor')) || (b.t === 'shield' && !c.items.some((i) => i.worn && (E.baseItem(R, i) || {}).t === 'shield')) ? { worn: true } : {}) }); save(); };
  const addItem = () => pick({ title: 'Add Item', what: 'Item', rows: [...R.item.entries()].filter(([, b]) => !b.own || b.own === c.way).map(([ref, b]) => ({ id: ref, b, name: b.name, text: [b.kind, b.group, ...(b.traits || [])].join(' '), tags: [b.ask ? badge('Ask GM', 'uncommon') : null, priceText(b.price)].filter(Boolean), detail: () => itemText(R, b) })), tabs: TYPES.map(([t, n]) => [n, (r) => r.b.t === t]), onPick: (ref, r) => take(ref, r.b) });
  const addCustom = () => { const f = { name: '', gp: '', note: '' }; modal('Something else', () => [
    h('label', null, 'What is it?', h('input', { type: 'text', maxlength: 120, oninput: (e) => { f.name = e.target.value; } })), h('label', null, 'Price in dollars', h('input', { type: 'number', min: 0, step: '0.01', oninput: (e) => { f.gp = e.target.value; } })),
    h('label', null, 'What does it do?', h('textarea', { rows: 3, oninput: (e) => { f.note = e.target.value; } })), h('p', { class: 'small dim' }, 'Your GM sees a note about anything that isn’t in the rules.'),
    h('button', { type: 'button', class: 'btn', onclick: () => { if (!f.name.trim()) return; c.items.push({ uid: E.newId(), ref: '', name: f.name.trim(), qty: 1, price: Math.max(0, Math.round((+f.gp || 0) * 100)), ...(f.note ? { note: f.note } : {}) }); save(); closeModal(); } }, 'Add it')]); };

  const big = !!(((R.cls.get(c.cls) || {}).ways || []).find((w) => w.id === c.way) || { fx: {} }).fx?.big;
  const made = (((R.cls.get(c.cls) || {}).ways || []).find((w) => w.id === c.way) || {}).fx?.innovation;
  const extras = (it) => {
    const b = E.baseItem(R, it); const armor = b && b.t === 'armor', gun = b && b.t === 'gun', weapon = b && ['gun', 'melee', 'bow'].includes(b.t), clothes = it.ref.startsWith('gear:clothing');
    const toggle = (key, id, s) => { const l = new Set(it[key] || []); l.has(id) ? l.delete(id) : l.add(id); it[key] = [...l]; if (!it[key].length) delete it[key]; s(); };
    const check = (key, x, s, prob) => h('li', null, h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: (it[key] || []).includes(x.id), onchange: () => toggle(key, x.id, s) }), h('span', null, h('b', null, x.name), ` (level ${x.level}, ${E.money(x.price)}). ${x.text}.`, x.drawback ? h('i', null, ` ${x.drawback}.`) : null, prob ? note({ sev: 'illegal', text: prob }) : null)));
    drawer(E.itemName(R, it), (redraw) => { const s = () => { save(); redraw(); }; return [
      issues(it).map(note),
      b ? h('div', { class: 'tags left' }, facts(b).map((x) => badge(x))) : null, b && b.text && b.text !== 'None' ? h('p', null, b.text + (/[.]$/.test(b.text) ? '' : '.')) : null, traitNotes(R, (b && b.traits) || []),
      (made === 'weapon' && gun) || (made === 'armor' && c.level >= 9 && b && b.t === 'melee') || it.inn ? h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: !!it.inn, onchange: (e) => { c.items.forEach((i) => delete i.inn); if (e.target.checked) { it.inn = true; if (gun && !it.found) it.found = true; } s(); } }), h('span', null, made === 'armor' ? 'Your offensive boost is on this weapon today' : 'This gun is your innovation, so it cost nothing')) : null,
      gun ? [h('h3', null, 'Mods: two slots'), h('ul', { class: 'ticks' }, R.armory.mods.map((m) => check('mods', m, s, E.modProblem(R, it, m.id))))] : null,
      armor ? [h('h3', null, 'Fittings: two at most'), h('ul', { class: 'ticks' }, R.armory.fittings.map((m) => check('fit', m, s)))] : null,
      armor || clothes ? [h('h3', null, 'Workmanship'), h('select', { 'aria-label': 'Workmanship', onchange: (e) => { if (e.target.value) it.work = e.target.value; else delete it.work; s(); } }, h('option', { value: '' }, 'Ordinary'), R.armory.workmanship.map((x) => h('option', { value: x.id, selected: it.work === x.id }, `${x.name}, level ${x.level}: ${x.text}`)))] : null,
      b && b.t === 'shield' ? [h('h3', null, 'Upgrade'), h('select', { 'aria-label': 'Upgrade', onchange: (e) => { if (e.target.value) it.plate = e.target.value; else delete it.plate; delete it.hp; s(); } }, h('option', { value: '' }, 'None'), R.armory.plates.map((x) => h('option', { value: x.id, selected: it.plate === x.id }, `${x.name}, level ${x.level}, ${E.money(x.price)}: Hardness +${x.hard}, Hit Points +${x.hp}`)))] : null,
      b && b.t === 'melee' && (it.large || big) ? h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: !!it.large, onchange: (e) => { if (e.target.checked) it.large = true; else delete it.large; s(); } }), h('span', null, 'Built for someone one size larger. You’re clumsy 1 while you wield it: –1 to AC, Reflex saves and anything else that uses Dexterity')) : null,
      weapon ? [h('h3', null, 'Rune'), h('select', { 'aria-label': 'Rune', onchange: (e) => { if (e.target.value) it.rune = e.target.value; else delete it.rune; s(); } }, h('option', { value: '' }, 'None'), R.armory.runes.map((x) => h('option', { value: x.id, selected: it.rune === x.id }, `${x.name}: ${x.text}`)))] : null,
      h('h3', null, 'Record'), h('label', null, 'Name', h('input', { type: 'text', maxlength: 120, value: it.name || '', placeholder: E.itemName(R, it), onchange: (e) => { const v = e.target.value.trim(); if (v) it.name = v; else if (it.ref) delete it.name; s(); } })),
      h('label', null, 'Price paid, in dollars', h('input', { type: 'number', min: 0, step: '0.01', value: it.price != null ? it.price / 100 : '', placeholder: b && b.price != null ? String(b.price / 100) : 'not set', onchange: (e) => { if (e.target.value === '') delete it.price; else it.price = Math.max(0, Math.round(+e.target.value * 100)); s(); } })),
      h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: !!it.found, onchange: (e) => { if (e.target.checked) it.found = true; else delete it.found; s(); } }), h('span', null, 'Found or given, so it cost nothing')),
      h('label', null, 'Notes', h('textarea', { rows: 2, onchange: (e) => { if (e.target.value) it.note = e.target.value; else delete it.note; s(); } }, it.note || '')), sure('Remove item', 'Press again to remove', () => { c.items = c.items.filter((i) => i !== it); closeDrawer(); save(); })]; });
  };
  const money = () => { let v = ''; const go = (sign) => { const n = Math.round(Math.abs(+v || 0) * 100); if (n) { c.earned += sign * n; save(); } closeModal(); };
    modal('Money', () => [h('dl', { class: 'facts one' }, [['Started with', c.start.money], ['Since then', c.earned], ['Spent on gear', -w.spent]].map(([a, n]) => h('div', null, h('dt', null, a), h('dd', null, (n < 0 ? '–' : '') + E.money(Math.abs(n))))), h('div', { class: 'sum' }, h('dt', null, 'Purse'), h('dd', null, (w.left < 0 ? '–' : '') + E.money(Math.abs(w.left))))),
      h('label', null, 'Amount in dollars', h('input', { type: 'number', min: 0, step: '0.01', oninput: (e) => { v = e.target.value; } })), h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => go(1) }, 'Add'), h('button', { type: 'button', class: 'plain', onclick: () => go(-1) }, 'Take'))]); };
  const wear = (it, b) => { if (it.worn) delete it.worn; else { if (b.t === 'armor' || b.t === 'shield') c.items.forEach((i) => { if ((E.baseItem(R, i) || {}).t === b.t) delete i.worn; }); it.worn = true; } save(); };
  const row = (it) => {
    const b = E.baseItem(R, it), p = E.itemPrice(R, it), mine = all.filter((x) => x.at === 'item-' + it.uid), bad = mine.some((x) => x.sev === 'illegal'), wearable = b && (b.t === 'armor' || b.t === 'shield' || it.ref.startsWith('gear:clothing')), nm = E.itemName(R, it);
    const bits = [it.inn && made === 'weapon' && 'Your innovation', ...(it.mods || []).map((m) => (R.mod.get(m) || { name: m }).name), ...(it.fit || []).map((m) => (R.fitting.get(m) || { name: m }).name), it.work && (R.work.get(it.work) || {}).name, it.plate && (R.plate.get(it.plate) || {}).name, it.rune && (R.rune.get(it.rune) || {}).name].filter(Boolean);
    return h('li', { class: bad ? 'bad' : '' }, h('button', { type: 'button', class: 'name', onclick: () => extras(it) }, h('span', null, nm, bits.length ? h('small', null, bits.join(', ')) : null), mine.length ? h('b', { class: bad ? 'bang' : 'query' }, bad ? '!' : '?') : null),
      h('span', { class: 'qty' }, h('button', { type: 'button', 'aria-label': `One less ${nm}`, disabled: it.qty < 1, onclick: () => { it.qty--; save(); } }, '–'), h('output', null, it.qty), h('button', { type: 'button', 'aria-label': `One more ${nm}`, onclick: () => { it.qty++; save(); } }, '+')),
      h('span', { class: 'price' }, it.found ? 'Found' : p.unpriced ? '—' : E.money(p.each * it.qty)), h('span', { class: 'eq' }, wearable ? h('button', { type: 'button', class: it.worn ? 'btn sm' : 'plain sm', onclick: () => wear(it, b) }, it.worn ? 'Unequip' : 'Equip') : null));
  };
  const list = h('ul', { class: 'inv' }), draw = () => { const l = c.items.filter((i) => E.itemName(R, i).toLowerCase().includes(query.toLowerCase())); list.replaceChildren(h('li', { class: 'th' }, h('span', null, 'Name'), h('span', null, 'Qty'), h('span', { class: 'price' }, 'Price'), h('span', null)), ...(l.length ? l.map(row) : [h('li', { class: 'dim none' }, c.items.length ? 'Nothing matches.' : 'No items yet.')])); };
  draw();
  return [h('div', { class: 'toolbar' }, search('Search items', () => query, (v) => { query = v; draw(); }), h('button', { type: 'button', class: 'plain' + (w.left < 0 ? ' badline' : ''), onclick: money }, `${w.left < 0 ? '–' : ''}${E.money(Math.abs(w.left))}`), h('button', { type: 'button', class: 'plain', onclick: addCustom }, 'Write One In'), h('button', { type: 'button', class: 'btn', onclick: addItem }, 'Add Item', icon('plus'))),
    all.filter((x) => ['money', 'earned', 'worn', 'shields', 'named', 'innovation'].includes(x.at)).map(note), list,
    c.items.some((i) => E.itemPrice(R, i).unpriced) ? h('p', { class: 'small dim' }, 'An item marked — has no set price. Press its name to enter what you paid.') : null];
}
