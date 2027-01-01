// Where a number comes from, in the side panel.
import * as E from './engine.js?v=1798846023';
import { h, drawer } from './dom.js?v=1798846023';
import { glyph } from './icons.js?v=1798846023';
import { featText } from './builder.js?v=1798846023';
export const rankBadge = (r) => h('span', { class: 'rank r' + (r || 0), title: E.RANKS[r || 0] }, E.RANKS[r || 0][0]);
export function statDrawer(ctx, c, kind, id) {
  const { R } = ctx, save = () => { ctx.store.save(c); ctx.draw(); };
  const parts = (total, list) => { const sum = list.reduce((s, x) => s + x[1], 0), rows = [...list.filter((x, i) => i < 2 || x[1]), ...(total !== sum ? [['Gear, Wounds and the rest', total - sum]] : [])]; return [h('h3', null, 'Breakdown'), h('dl', { class: 'facts one' }, rows.map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, E.signed(b)))), h('div', { class: 'sum' }, h('dt', null, 'Total'), h('dd', null, E.signed(total))))]; };
  const ab = (a, v) => [`${E.ABILITY_NAMES[a]} modifier`, v], rank = (r) => [`${E.RANKS[r]} proficiency`, E.profBonus(r)];
  if (kind === 'attributes') return drawer('Attributes', (redraw) => { const a = E.attributes(R, c), adj = (x, n) => { const v = (c.adjust[x] || 0) + n; if (v) c.adjust[x] = v; else delete c.adjust[x]; save(); redraw(); };
    return [h('p', null, 'These come from the boosts in the builder. The buttons change a number by hand, and your GM sees a warning about it.'), h('dl', { class: 'facts one' }, E.ABILITIES.map((x) => h('div', { class: c.adjust[x] ? 'bad' : '' }, h('dt', null, c.adjust[x] ? h('b', { class: 'bang' }, '!') : null, E.ABILITY_NAMES[x], c.adjust[x] ? h('small', null, ` ${E.signed(c.adjust[x])} by hand`) : null), h('dd', { class: 'qty' }, h('button', { type: 'button', 'aria-label': `Lower ${E.ABILITY_NAMES[x]} by hand`, onclick: () => adj(x, -1) }, '–'), h('output', null, E.signed(a[x])), h('button', { type: 'button', 'aria-label': `Raise ${E.ABILITY_NAMES[x]} by hand`, onclick: () => adj(x, 1) }, '+')))))]; });
  const d = E.derive(R, c);
  if (kind === 'hp') { const race = R.race.get(c.race), k = R.cls.get(c.cls); return drawer('Hit Points', () => parts(d.hp, [[race ? race.name : 'Ancestry', race ? race.hp : 0], [`${k ? k.name : 'Class'}, ${k ? k.hp : 0} a level`, k ? k.hp * c.level : 0], [`Constitution, ${E.signed(d.a.con)} a level`, d.a.con * c.level]]).flat(Infinity)); }
  if (kind === 'dc') return drawer('Class DC', () => parts(d.classDc, [['Base', 10], d.key ? ab(d.key, d.a[d.key]) : ['Key attribute', 0], rank(d.dcRank)]), rankBadge(d.dcRank));
  if (kind === 'ac') { const ar = d.armor; return drawer('Armor Class', () => parts(d.ac, [['Base', 10], [ar && ar.dex < d.a.dex ? `Dexterity, capped by ${ar.name}` : 'Dexterity modifier', Math.min(d.a.dex, ar ? ar.dex : 5)], rank(d.armorRank), ...(ar ? [[ar.name, ar.ac]] : []), ...(d.shield && d.shield.up ? [[`${d.shield.name}, raised`, d.shield.ac]] : [])]), rankBadge(d.armorRank)); }
  if (kind === 'perception') return drawer('Perception', () => parts(d.perception.total, [ab('wis', d.a.wis), rank(d.perception.rank), ['Automatic bonus', c.level >= 7 ? 1 : 0]]), rankBadge(d.perception.rank));
  if (kind === 'save') { const a = { fortitude: 'con', reflex: 'dex', will: 'wis' }[id]; return drawer(E.cap(id), () => parts(d.saves[id].total, [ab(a, d.a[a]), rank(d.saves[id].rank)]), rankBadge(d.saves[id].rank)); }
  const s = d.skills.find((x) => x.id === id), acts = R.actions.filter((a) => a.group === id);
  return drawer(s.name, () => [s.auto ? h('p', null, `Trained through ${s.auto}.`) : null, parts(s.total, [ab(s.ability, d.a[s.ability]), rank(s.rank), ['Skill potency', s.potency], ['Armor', s.penalty]]), acts.length ? [h('h3', null, 'Skill Actions'), acts.map((a) => h('details', null, h('summary', null, a.name, ' ', glyph(a.act)), featText(a)))] : null], rankBadge(s.rank));
}
