// The live player card.
import * as E from './engine.js?v=1798820401';
import { h, sure, toast } from './dom.js?v=1798820401';
import { note, lines, brief } from './marks.js?v=1798820401';
import { gearEditor, facts } from './gear.js?v=1798820401';
import { featBlock, actText } from './builder.js?v=1798820401';
import { describe } from './app.js?v=1798820401';
const SLOT = ['First', 'Second', 'Third'];

export function card(ctx, c) {
  const { R } = ctx, save = () => { ctx.store.save(c); ctx.draw(); }, issues = E.validate(R, c), d = E.derive(R, c), k = R.cls.get(c.cls), way = k && (k.ways || []).find((w) => w.id === c.way);
  const hp = c.play.hp == null ? d.hp : Math.min(c.play.hp, d.hp), setHp = (v) => { v = Math.max(0, Math.min(d.hp, v)); c.play.hp = v === d.hp ? null : v; save(); };
  const bad = issues.filter((x) => x.sev === 'illegal'), ch = E.rulesChanges(R, c); let amount = '';
  const wounds = c.play.wounds.slice().sort((a, b) => a.slot - b.slot), full = wounds.length === 3;
  const edit = (step, label) => h('a', { class: 'small', href: `#/build/${c.id}/${step}` }, label);
  const stat = (n, v, sub) => h('div', null, h('small', null, n), h('b', null, v), sub ? h('small', null, sub) : null);

  function addWound(id) {
    if (full) return toast('All three Wound slots are full.');
    const have = new Set(wounds.map((w) => w.id)), left = R.rules.wounds.filter((w) => !have.has(w.id)), w = id ? R.wound.get(id) : left[Math.floor(Math.random() * left.length)];
    const slot = [0, 1, 2].find((s) => !wounds.some((x) => x.slot === s)); c.play.wounds.push({ slot, id: w.id, days: null });
    toast(`${SLOT[slot]} slot: ${w.name}.` + (slot === 2 ? ' The third slot also leaves a scar. Choose one below.' : '')); save();
  }
  const breath = () => setHp(hp + d.breath);
  const passDay = () => { for (const w of c.play.wounds) if (w.days != null) w.days--; const healed = c.play.wounds.filter((w) => w.days != null && w.days <= 0).length; c.play.wounds = c.play.wounds.filter((w) => w.days == null || w.days > 0); toast(healed ? `A day passes. ${healed} Wound${healed > 1 ? 's' : ''} healed.` : 'A day passes.'); save(); };

  const guns = c.items.filter((i) => (E.baseItem(R, i) || {}).t === 'gun' && i.qty);
  const gunRow = (it) => {
    const g = E.gunStats(R, it), n = Math.min(it.loaded ?? g.shots, g.shots), size = E.reloadSize(R, c, it);
    const fire = () => { it.loaded = n - 1; save(); }, reload = () => { it.loaded = Math.min(g.shots, n + size); save(); };
    const acts = d.slowReload ? '2 actions' : '1 action';
    const barrel = g.traits.find((t) => E.traitKey(t) === 'shotgun barrel'), cap = barrel ? +barrel.match(/\d+/)[0] : 0, sh = Math.min(it.shells ?? cap, cap);
    return h('div', { class: 'gun' }, h('b', null, E.itemName(R, it)), g.shots <= 15 ? h('span', { class: 'chamber', 'aria-hidden': 'true' }, Array.from({ length: g.shots }, (_, i) => h('i', { class: i < n ? 'live' : '' }))) : null, h('span', null, `${n} of ${g.shots}`),
      h('span', { class: 'row tight' }, h('button', { type: 'button', class: 'plain', disabled: !n || it.jam, onclick: fire }, 'Fire'), h('button', { type: 'button', class: 'plain', disabled: n >= g.shots, onclick: reload }, `Reload ${Math.min(size, g.shots) >= g.shots ? 'all' : size} (${acts})`), h('button', { type: 'button', class: 'plain' + (it.jam ? ' armed' : ''), onclick: () => { if (it.jam) delete it.jam; else it.jam = true; save(); } }, it.jam ? 'Jammed: clear it' : 'Jam')),
      cap ? h('span', { class: 'row tight' }, `Shells: ${sh} of ${cap}`, h('button', { type: 'button', class: 'plain', disabled: !sh, onclick: () => { it.shells = sh - 1; save(); } }, 'Fire shell'), h('button', { type: 'button', class: 'plain', disabled: sh >= cap, onclick: () => { it.shells = Math.min(cap, sh + 2); save(); } }, 'Load shells')) : null);
  };
  const shield = d.armor && { 'boiler-plate-suit': 'The suit has taken its Wound this fight', 'ironclad-suit': 'The suit has taken both its Wounds this fight', 'silk-lined-vest': 'The vest has stopped its bullet and is ruined' }[d.armor.id];
  const armorIt = c.items.find((i) => i.worn && (E.baseItem(R, i) || {}).t === 'armor');
  const features = [...((k && k.features) || []), ...((way && way.features) || [])].filter((f) => f.level <= c.level).sort((a, b) => a.level - b.level), he = R.heritage.get(c.heritage), race = R.race.get(c.race), bg = R.background.get(c.background), ill = R.illness.get(c.illness);

  return [
    h('section', { class: 'paper pad' }, h('div', { class: 'row between' }, h('div', null, h('h1', null, c.name || 'Unnamed'), h('p', { class: 'lead' }, describe(R, c), c.player ? `, played by ${c.player}` : '')),
      h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn', onclick: () => ctx.share(c) }, 'Copy link for the GM'), h('button', { type: 'button', class: 'plain', onclick: () => ctx.exportJson(c) }, 'Export .json'), h('a', { class: 'plainbtn', href: '#/sheet/' + c.id }, 'Printable sheet'), h('a', { class: 'plainbtn', href: `#/build/${c.id}/race` }, 'Edit'),
        c.level < E.MAX_LEVEL ? sure('Level up', `Go to level ${c.level + 1}?`, () => { c.level++; ctx.store.save(c); ctx.go(`#/build/${c.id}/${c.level % 5 === 0 ? 'attributes' : 'feats'}`); }) : null)),
      ch ? h('div', { class: 'slot' }, h('b', null, 'The rules have changed since this character was made.'), ch.notes.map((n) => h('p', null, n)), ch.hit.length ? h('p', null, 'These choices changed: ' + ch.hit.map((id) => id.replace(/-/g, ' ')).join(', ') + '.') : h('p', null, 'None of this character’s choices changed.'), h('button', { type: 'button', class: 'plain', onclick: () => { c.rv = R.version; save(); } }, 'Understood')) : null,
      bad.length ? h('details', { class: 'slot bad', 'data-k': 'issues' }, h('summary', null, h('b', { class: 'bang' }, '!'), ` ${bad.length} thing${bad.length > 1 ? 's' : ''} your GM will be warned about`), bad.map(note)) : null,
      h('div', { class: 'abilities' }, E.ABILITIES.map((a) => h('div', null, h('small', null, E.ABILITY_NAMES[a]), h('b', null, E.signed(d.a[a]))))),
      h('div', { class: 'big' }, stat('AC', d.ac, `${d.armor ? d.armor.name : 'No armor'}, ${E.RANKS[d.armorRank].toLowerCase()}`), ...['fortitude', 'reflex', 'will'].map((s) => stat(E.cap(s), E.signed(d.saves[s].total), E.RANKS[d.saves[s].rank])), stat('Perception', E.signed(d.perception.total), d.vision), stat('Speed', d.speed + ' ft', d.size), stat('Class DC', d.classDc, E.RANKS[d.dcRank]))),
    h('div', { class: 'cols' },
      h('section', { class: 'paper pad' }, h('h2', null, 'Hit Points'), h('p', { class: 'hp' }, h('b', null, hp), ` of ${d.hp}`), h('div', { class: 'meter' }, h('i', { style: `width:${(100 * hp) / d.hp}%` })),
        h('div', { class: 'row wrap' }, h('input', { type: 'number', min: 0, 'aria-label': 'Amount', placeholder: 'How many', oninput: (e) => { amount = e.target.value; } }), h('button', { type: 'button', class: 'btn sm', onclick: () => setHp(hp - Math.abs(+amount || 0)) }, 'Damage'), h('button', { type: 'button', class: 'plain', onclick: () => setHp(hp + Math.abs(+amount || 0)) }, 'Heal')),
        h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'plain', onclick: breath }, `Catch your breath (+${d.breath})`), h('button', { type: 'button', class: 'plain', onclick: () => { c.play.hp = null; save(); } }, 'Full')),
        hp === 0 ? (full ? h('p', { class: 'warn' }, h('b', { class: 'bang' }, '!'), ' All three slots are full. This character is dead.') : h('div', { class: 'slot' }, h('b', null, 'At 0 Hit Points'), h('p', { class: 'small' }, `Go down and bleed out at the end of your ${c.mark === 'heartbeats' ? 'fourth' : c.illness === 'thin-blood' ? 'second' : 'third'} turn, or fill a Wound slot and stay up.`), h('button', { type: 'button', class: 'btn sm', onclick: () => { c.play.hp = Math.floor(d.hp / 2); addWound(); } }, 'Stay up'))) : null,
        h('h3', null, 'Hero Points'), h('span', { class: 'qty' }, h('button', { type: 'button', 'aria-label': 'Spend a Hero Point', disabled: !c.play.hero, onclick: () => { c.play.hero--; save(); } }, '–'), h('output', null, c.play.hero), h('button', { type: 'button', 'aria-label': 'Gain a Hero Point', disabled: c.play.hero >= 3, onclick: () => { c.play.hero++; save(); } }, '+')), c.grudge ? h('p', null, 'Grudge: ', h('b', { class: 'typed' }, c.grudge)) : null),
      h('section', { class: 'paper pad' }, h('h2', null, 'Wounds'), [0, 1, 2].map((s) => { const w = wounds.find((x) => x.slot === s), t = w && R.wound.get(w.id), heal = R.rules.healing[s];
        return h('div', { class: 'wound' + (w ? ' taken' : '') }, h('small', null, `${heal.slot} slot, DC ${heal.dc}`), w ? [h('select', { 'aria-label': `${heal.slot} Wound`, onchange: (e) => { w.id = e.target.value; save(); } }, R.rules.wounds.map((x) => h('option', { value: x.id, selected: x.id === w.id }, x.name))), h('p', { class: 'small' }, t ? t.text + '.' : ''),
          w.days == null ? h('div', { class: 'row tight wrap' }, h('span', { class: 'small' }, 'Treated:'), [['Failed', heal.fail], ['Success', heal.success], ['Critical', heal.crit]].map(([n, v]) => h('button', { type: 'button', class: 'plain', onclick: () => { w.days = v; save(); } }, `${n}, ${v} days`))) : h('p', null, `${w.days} day${w.days === 1 ? '' : 's'} left`), sure('Erase', 'Sure?', () => { c.play.wounds = c.play.wounds.filter((x) => x !== w); save(); }, 'link')] : h('p', { class: 'dim' }, 'Empty')); }),
        h('div', { class: 'row wrap' }, h('button', { type: 'button', class: 'btn sm', disabled: full, onclick: () => addWound() }, 'Take a Wound'), h('button', { type: 'button', class: 'plain', disabled: !wounds.some((w) => w.days != null), onclick: passDay }, 'A day passes')),
        armorIt && shield ? h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: !!armorIt.spent, onchange: (e) => { if (e.target.checked) armorIt.spent = true; else delete armorIt.spent; save(); } }), h('span', null, shield)) : null,
        h('h3', null, 'Scars'), c.play.scars.length ? h('ul', { class: 'plainlist' }, c.play.scars.map((s, n) => h('li', null, h('b', null, (R.scar.get(s) || { name: s }).name), `, ${(R.scar.get(s) || { text: '' }).text}. `, sure('Erase', 'Sure?', () => { c.play.scars.splice(n, 1); save(); }, 'link')))) : h('p', { class: 'dim' }, 'None yet.'),
        h('select', { 'aria-label': 'Add a scar', onchange: (e) => { if (e.target.value) { c.play.scars.push(e.target.value); save(); } } }, h('option', { value: '' }, 'Add a scar'), R.rules.scars.filter((s) => !c.play.scars.includes(s.id)).map((s) => h('option', { value: s.id }, `${s.name}: ${s.text}`))))),
    h('section', { class: 'paper pad' }, h('h2', null, 'Attacks'), h('div', { class: 'scroll' }, h('table', { class: 'attacks' }, h('thead', null, h('tr', null, ['Weapon', 'Attack', 'Damage', 'Range', 'Traits'].map((x) => h('th', null, x)))), h('tbody', null, d.strikes.map((s) => h('tr', null, h('td', null, h('b', null, s.name), h('br'), h('small', null, E.RANKS[s.rank])), h('td', null, `${E.signed(s.attack)} / ${E.signed(s.attack - s.map[0])} / ${E.signed(s.attack - s.map[1])}`), h('td', null, s.damage), h('td', null, s.range ? s.range + ' ft' : 'Melee'), h('td', { class: 'small' }, s.traits.join(', '))))))), guns.length ? [h('h3', null, 'Loaded'), guns.map(gunRow)] : null),
    h('div', { class: 'cols' },
      h('section', { class: 'paper pad' }, h('div', { class: 'row between' }, h('h2', null, 'Skills'), edit('skills', 'Edit')), h('table', null, h('tbody', null, d.skills.map((s) => h('tr', { class: s.rank ? '' : 'dim' }, h('td', null, s.name), h('td', null, E.RANKS[s.rank]), h('td', { class: 'num' }, E.signed(s.total))))))),
      h('section', { class: 'paper pad' }, h('div', { class: 'row between' }, h('h2', null, 'Feats and features'), edit('feats', 'Edit')), h('h3', null, 'Feats'), E.heldFeats(R, c).map((f) => [f.feat ? featBlock(f.feat) : h('details', { 'data-k': 'x' + f.name }, h('summary', null, f.name || f.id), h('p', null, f.note)), f.feat && f.note ? h('p', { class: 'small' }, 'Chosen: ', E.cap(f.note)) : null]),
        h('h3', null, 'Class'), features.map((f) => h('details', { 'data-k': 'cf' + f.name }, h('summary', null, f.name, f.act ? h('span', { class: 'dim' }, ' ' + actText(f.act)) : null), lines(f.text))),
        h('h3', null, 'Birth and background'), race ? race.features.map((f) => h('details', { 'data-k': 'rf' + f.name }, h('summary', null, f.name), brief(f, f.name))) : null, he ? h('details', { 'data-k': 'her' }, h('summary', null, he.name), brief(he, he.id), he.marks && c.mark ? h('p', null, (he.marks.find((m) => m.id === c.mark) || {}).text) : null) : null, ill ? h('p', null, h('b', null, ill.name + '. '), ill.text ? ill.text + '.' : '') : null, c.illness === 'unformed-brain' && c.brain ? h('p', null, h('b', null, 'Can’t: '), c.brain) : null, bg ? h('p', { class: 'saw' }, bg.saw + '.') : null)),
    h('section', { class: 'paper pad' }, h('h2', null, 'Gear'), gearEditor(ctx, c, save, issues.filter((x) => x.step === 'gear'))),
    h('section', { class: 'paper pad' }, h('h2', null, 'Notes'), h('textarea', { rows: 8, maxlength: 20000, 'aria-label': 'Notes', 'data-f': 'notes', onchange: (e) => { c.notes = e.target.value; ctx.store.save(c); } }, c.notes)),
  ];
}
