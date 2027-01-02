// The builder: Home, then the choices level by level. Laid out like Wanderer's Guide, which our players know.
import * as E from './engine.js?v=1798893151';
import { h, modal, closeModal, drawer, toast } from './dom.js?v=1798893151';
import { note, lines, brief } from './marks.js?v=1798893151';
import { icon, glyph } from './icons.js?v=1798893151';
import { pick, slot, badge } from './pick.js?v=1798893151';
import { statDrawer, rankBadge } from './stats.js?v=1798893151';

export const STEPS = [{ id: 'home', name: 'Home', icon: 'home' }, { id: 'levels', name: 'Builder', icon: 'hammer' }];
export const nethys = (name) => 'https://2e.aonprd.com/Search.aspx?q=' + encodeURIComponent(name);
const short = { str: 'Str', dex: 'Dex', con: 'Con', int: 'Int', wis: 'Wis', cha: 'Cha' };
const name = (a) => E.ABILITY_NAMES[a];
const vision = (x) => (x.vision === 'Normal' ? 'Normal vision' : x.vision);
/** Leaves a feature's short text, with the full text behind a click. */
export const link = (label, body, act) => h('button', { type: 'button', class: 'link', onclick: () => drawer([label, ' ', glyph(act)], body) }, label);
let homeTab = 'people', sideOpen = false;

export function builder(ctx, c, step) {
  const { R } = ctx, issues = E.validate(R, c), d = E.derive(R, c), save = () => { ctx.store.save(c); ctx.draw(); }, quiet = () => ctx.store.save(c);
  const race = R.race.get(c.race), he = R.heritage.get(c.heritage), bg = R.background.get(c.background), cls = R.cls.get(c.cls), way = cls && (cls.ways || []).find((w) => w.id === c.way);
  const ready = !!(race && bg && cls);
  // what is wrong at these places, leaving out choices that just haven't been made yet
  const at = (...keys) => issues.filter((x) => keys.includes(x.at) && !x.todo), notes = (...keys) => at(...keys).map(note), wrong = (...keys) => at(...keys).some((x) => x.sev === 'illegal');

  // ---------- picking
  function chooseRace() {
    pick({ title: 'Select Ancestry', what: 'Ancestry', selected: c.race, rows: R.races.races.map((x) => ({ id: x.id, name: x.name, tags: [`${x.hp} HP`, '+' + [...x.boosts.map((b) => short[b]), ...Array(x.free).fill('Free')].join(', '), x.flaws.length ? '–' + x.flaws.map((b) => short[b]).join(', ') : null, x.rarity !== 'common' ? badge(E.cap(x.rarity), x.rarity) : null].filter(Boolean), detail: () => raceText(x) })),
      onPick: (v) => { if (c.race === v) return; c.race = v; c.boosts.race = []; const k = R.heritage.get(c.heritage); if (k && !k.any && !(k.mixed && k.mixed.includes(v))) c.heritage = c.illness = c.brain = c.mark = ''; save(); } });
  }
  const raceText = (x) => [h('p', null, x.apart + '.'), h('p', { class: 'dim' }, `How families differ: ${x.differ[0].toLowerCase() + x.differ.slice(1)}.`), x.rarity !== 'common' ? note({ sev: 'ask', text: `${x.name} is ${E.cap(x.rarity).toLowerCase()}. Ask your GM first.` }) : null,
    factTable([['Hit Points', x.hp], ['Size', x.size], ['Speed', `${x.speed} feet`], ['Vision', vision(x)], ['Boosts', [...x.boosts.map(name), ...Array(x.free).fill('Free')].join(', ')], x.flaws.length ? ['Flaw', x.flaws.map(name).join(', ')] : null]), x.features.map((f) => [h('h3', null, f.name), brief(f, f.name)])];
  function chooseBackground() {
    pick({ title: 'Select Background', what: 'Background', selected: c.background, rows: R.backgrounds.map((b) => ({ id: b.id, name: b.name, tags: ['Free', b.boost.map((x) => short[x]).join(' or ')], text: b.saw, detail: () => bgText(b) })), onPick: (v) => { if (c.background !== v) { c.background = v; c.boosts.bg = []; save(); } } });
  }
  const bgText = (b) => { const f = R.feat.get(b.feat); return [h('blockquote', null, b.saw + '.'), h('p', null, `One attribute boost goes to ${b.boost.map(name).join(' or ')}, and one is free.`), h('p', null, `You’re trained in ${E.cap(b.skill)} and ${b.lore}.`), h('h3', null, f.name), featText(f)]; };
  function chooseClass() {
    pick({ title: 'Select Class', what: 'Class', selected: c.cls, rows: R.classes.map((x) => ({ id: x.id, name: x.name, tags: [`${x.hp} HP`, x.key.map((a) => short[a]).join(' or ')], detail: () => [classText(x), x.features.map((f) => h('p', null, h('b', null, `Level ${f.level} `), link(f.name, () => lines(f.text), f.act)))] })), onPick: (v) => { if (c.cls !== v) { c.cls = v; setWay(''); c.key = c.classSkill = c.group = ''; delete c.play.rage; c.play.spent = 0; c.tactics = {}; c.play.ready = []; save(); } } });
  }
  const classText = (x) => [h('blockquote', null, x.best, h('br'), `Fears: ${x.fears[0].toLowerCase() + x.fears.slice(1)}`), x.builds.map((b) => h('p', null, h('b', null, b.name + '. '), b.text))];
  function chooseHeritage() {
    const all = R.races.heritages.map((x) => ({ id: x.id, name: x.name + (x.alias ? ` (${x.alias})` : ''), x, tags: [x.rarity ? badge('Uncommon', 'uncommon') : null, x.mixed ? 'Mixed' : null].filter(Boolean), text: x.short || x.text,
      problems: x.race && x.race !== c.race ? [{ sev: 'illegal', text: `${x.name} is a heritage of another ancestry.` }] : x.mixed && !x.mixed.includes(c.race) ? [{ sev: 'illegal', text: `${x.name} needs a human or ${x.mixed[1]} parent.` }] : [], detail: () => heritageText(x) }));
    const own = race ? race.name : 'Own';
    pick({ title: 'Select Heritage', what: 'Heritage', selected: c.heritage, rows: all, tabs: [[`${own} Heritages`, (r) => r.x.race && (r.x.race === c.race || r.problems.length)], ['Mixed', (r) => r.x.mixed], ['Any Ancestry', (r) => r.x.any]], onPick: (v) => { const n = R.heritage.get(v); if (v !== c.heritage) { c.heritage = v; c.mark = ''; if (!n.mixed) c.illness = c.brain = ''; save(); } } });
  }
  const heritageText = (x) => [brief(x, x.id), x.mixed ? h('p', { class: 'dim' }, 'People of mixed parentage are rare, and usually sterile. Most are born with an illness.') : null, (x.marks || []).map((m) => h('p', null, h('b', null, m.name + '. '), m.text))];
  function chooseFrom(title, what, options, set, selected) { pick({ title, what, selected, rows: options, onPick: (v) => { set(v); save(); } }); }
  function chooseAbility(title, arr, i, allow, why) {
    const taken = arr.filter((_, n) => n !== i);
    pick({ title, what: 'Attribute', selected: arr[i], rows: E.ABILITIES.map((a) => ({ id: a, name: name(a), tags: [E.signed(d.a[a])], problems: taken.includes(a) ? [{ sev: 'illegal', text: 'This attribute already has a boost here.' }] : allow && !allow.includes(a) ? [{ sev: 'illegal', text: why }] : [] })), onPick: (v) => { arr[i] = v; save(); } });
  }
  function skillRows(test) { const { ranks } = E.skillRanks(R, c); return Object.keys(ranks).sort((a, b) => a.startsWith('lore:') - b.startsWith('lore:') || a.localeCompare(b)).map((s) => ({ id: s, name: E.skillName(s), tags: [rankBadge(ranks[s])], problems: test ? test(s, ranks[s]) : [] })); }
  const newLore = (q) => { const s = E.loreId(q); return { id: s, name: E.skillName(s), tags: ['New Lore'] }; };

  // ---------- pieces
  const factTable = (rows) => h('dl', { class: 'facts' }, rows.filter(Boolean).map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b))));
  const rule = (t) => h('h4', { class: 'rule' }, h('span', null, t));
  const boxes = (...kids) => h('div', { class: 'boxes' }, kids);
  const box = (label, ...kids) => h('div', { class: 'box' }, h('small', null, label), kids);
  const abilityText = (a) => `+1 ${name(a)}`;
  /** Boost slots over one of the character's lists. */
  const boostSlots = (arr, n, title, o = {}) => Array.from({ length: Math.max(n, arr.length) }, (_, i) => ({ done: !!arr[i], over: i >= n, node: slot({ label: 'Select an Attribute', value: arr[i] && name(arr[i]), bad: !!arr[i] && (i >= n || arr.indexOf(arr[i]) !== i || (o.allow && !o.allow.includes(arr[i]))), onPick: () => chooseAbility(title, arr, arr[i] ? i : arr.length, o.allow, o.why), onClear: () => { arr.splice(i, 1); save(); } }) }));
  const one = (done, node) => ({ done: !!done, node });
  /** One fold-out row. slots: [{done, node}]. */
  const item = (key, title, slots, body, o = {}) => ({ key, title, need: slots.filter((s) => !s.over).length, done: slots.filter((s) => s.done && !s.over).length, bad: wrong(...(o.at || [])), act: o.act, icon: o.icon, body, at: o.at });
  const draw = (x, group) => { const left = x.need - x.done; return h('details', { class: 'item' + (x.bad ? ' bad' : ''), name: group, 'data-k': x.key }, h('summary', null, x.icon ? icon(x.icon) : null, h('span', null, x.title), glyph(x.act), left > 0 ? h('b', { class: 'count' }, left) : null, x.bad ? h('b', { class: 'bang' }, '!') : null), h('div', { class: 'in' }, x.body, notes(...(x.at || [])))); };
  const section = (key, title, items, sub) => { const need = items.reduce((s, x) => s + x.need, 0), done = items.reduce((s, x) => s + x.done, 0), bad = items.some((x) => x.bad); return h('details', { class: 'level', name: 'level', 'data-k': key }, h('summary', null, h('b', null, title), sub ? h('i', null, ` ${sub}`) : null, h('span', { class: 'end' }, bad ? h('b', { class: 'bang' }, '!') : null, need ? h('span', { class: 'tally' + (done >= need ? ' full' : '') }, h('b', null, done), `/${need}`) : null)), h('div', { class: 'in' }, items.map((x) => draw(x, key)))); };

  // ---------- level sections
  function initial() {
    const out = [];
    if (race) {
      const p = E.raceBoostPlan(R, c), slots = boostSlots(c.boosts.race, p.free, `${race.name} boost`, { allow: E.ABILITIES.filter((a) => !p.fixed.includes(a)), why: `${race.name} already boosts this attribute.` });
      out.push(item('ancestry', 'Ancestry', slots, [h('blockquote', null, race.apart + '.'), factTable([['Hit Points', race.hp], ['Size', race.size], ['Speed', `${race.speed} feet`], ['Vision', vision(race)]]),
        rule('Attribute Boosts'), h('div', { class: 'pills' }, slots.map((s) => s.node), p.fixed.map((a) => h('span', { class: 'given' }, name(a)))), p.flaws.length ? [rule('Attribute Flaws'), h('div', { class: 'pills' }, p.flaws.map((a) => h('span', { class: 'given' }, name(a))))] : null,
        h('label', { class: 'switch' }, h('input', { type: 'checkbox', 'data-f': 'alt', checked: c.altBoosts, onchange: (e) => { c.altBoosts = e.target.checked; c.boosts.race = []; save(); } }), h('span', null, 'Alternate ancestry boosts: two free boosts and no flaw')),
        race.features.length ? [rule('Special Abilities'), h('div', { class: 'pills' }, race.features.map((f) => link(f.name, () => brief(f, f.name))))] : null], { icon: 'race', at: ['race', 'boost-race', 'boost-race-dup', 'boost-race-fixed'] }));
    }
    if (bg) {
      const f = R.feat.get(bg.feat), arr = c.boosts.bg, fi = arr.findIndex((a) => bg.boost.includes(a)), first = fi >= 0 ? fi : arr.length >= 2 ? 0 : -1, rest = arr.findIndex((_, i) => i !== first);
      const choose = (i, allow) => chooseAbility(`${bg.name} boost`, arr, i >= 0 ? i : arr.length, allow, `This boost goes to ${bg.boost.map(name).join(' or ')}.`), clear = (i) => { arr.splice(i, 1); save(); };
      const s1 = one(first >= 0, slot({ label: 'Select an Attribute', value: first >= 0 && name(arr[first]), bad: wrong('boost-bg-pair'), onPick: () => choose(first, bg.boost), onClear: () => clear(first) })), s2 = one(rest >= 0, slot({ label: 'Select an Attribute', value: rest >= 0 && name(arr[rest]), bad: wrong('boost-bg-dup'), onPick: () => choose(rest), onClear: () => clear(rest) }));
      out.push(item('background', 'Background', [s1, s2], [h('blockquote', null, bg.saw + '.'), boxes(box(`Boost to ${bg.boost.map(name).join(' or ')}`, s1.node), box('Free boost', s2.node)), h('p', null, `You’re trained in ${E.cap(bg.skill)} and ${bg.lore}. You gain the `, link(f.name, () => featText(f), f.act), ' skill feat.')], { icon: 'background', at: ['background', 'boost-bg', 'boost-bg-dup', 'boost-bg-pair'] }));
    }
    if (cls) {
      const opts = cls.skillPick || (way && way.skill) || [], keys = E.keyOptions(R, c), key = E.keyAbility(R, c), al = E.trainedAllowance(R, c), rank = (steps) => E.RANKS[E.atLevel(steps, 1)];
      const keySlot = keys.length > 1 ? one(key, slot({ label: 'Select an Attribute', value: key && name(key), bad: wrong('key'), onPick: () => chooseFrom('Select Key Attribute', 'Attribute', keys.map((a) => ({ id: a, name: name(a) })), (v) => { c.key = v; }, c.key), onClear: () => { c.key = ''; save(); } })) : null;
      const skillSlot = opts.length > 1 ? one(c.classSkill, slot({ label: `Select ${opts.map(E.cap).join(' or ')}`, value: c.classSkill && E.cap(c.classSkill), bad: wrong('classSkill'), onPick: () => chooseFrom('Select a Skill', 'Skill', opts.map((s) => ({ id: s, name: E.cap(s) })), (v) => { c.classSkill = v; }, c.classSkill), onClear: () => { c.classSkill = ''; save(); } })) : null;
      const { auto } = E.skillRanks(R, c);
      const trained = Array.from({ length: Math.max(al.n, c.trained.length) }, (_, i) => { const s = c.trained[i]; return { done: !!s, over: i >= al.n, node: slot({ label: 'Select a Skill to be Trained', value: s && E.skillName(s), bad: !!s && (i >= al.n || !!auto[s] || c.trained.indexOf(s) !== i), onClear: () => { c.trained.splice(i, 1); save(); },
        onPick: () => pick({ title: 'Select a Skill to be Trained', what: 'Skill', selected: s, rows: skillRows((x) => (x === s ? [] : auto[x] ? [{ sev: 'illegal', text: `Already trained through ${auto[x]}.` }] : c.trained.includes(x) ? [{ sev: 'illegal', text: 'Already trained.' }] : [])), extra: newLore, onPick: (v) => { if (s) c.trained[i] = v; else c.trained.push(v); save(); } }) }) }; });
      const W = cls.weapons, other = W.other, fire = W.firearm, line = (t, x) => h('p', null, `${x} in ${t}`);
      out.push(item('class', 'Class', [keySlot, skillSlot, ...trained].filter(Boolean), [classText(cls), boxes(box('Key Attribute', keySlot ? keySlot.node : h('b', null, name(key))), box('Hit Points', h('b', null, `${cls.hp} + Con a level`))),
        rule('Perception'), line('Perception', rank(cls.perception)), rule('Skills'), skillSlot ? skillSlot.node : opts.length === 1 ? line(E.cap(opts[0]), 'Trained') : null, [...(cls.skills || []), ...((way && way.skills) || [])].map((s) => line(E.skillName(s), 'Trained')), trained.map((s) => s.node), al.why.length > 1 ? h('p', { class: 'dim small' }, `You choose ${al.why.join(', ')}.`) : null,
        rule('Saving Throws'), ['fortitude', 'reflex', 'will'].map((s) => line(E.cap(s), rank(cls.saves[s]))), rule('Attacks'), ['simple', 'martial', 'advanced'].map((p) => line(`${p} guns`, rank(fire[p]))), ['simple', 'martial', 'advanced', 'unarmed'].map((p) => line(p === 'unarmed' ? 'unarmed attacks' : `other ${p} weapons`, rank(other[p]))),
        rule('Defenses'), ['light', 'medium', 'heavy', 'unarmored'].map((p) => line(p === 'unarmored' ? 'unarmored defense' : `${p} armor`, E.RANKS[cls.armor[p]])), rule('Class DC'), line('class DC', rank(cls.dc))],
      { icon: 'class', at: ['class', 'key', 'classSkill', ...issues.filter((x) => x.at.startsWith('trained')).map((x) => x.at)] }));
    }
    return out;
  }
  function heritageItem() {
    const s = [one(he, slot({ label: 'Select a Heritage', value: he && he.name + (he.alias ? ` (${he.alias})` : ''), bad: wrong('heritage'), onPick: chooseHeritage, onShow: he && (() => drawer(he.name, () => heritageText(he))), onClear: () => { c.heritage = c.mark = c.illness = c.brain = ''; save(); } }))];
    const body = [h('p', null, 'You select a heritage to reflect what your ancestors passed down to you.'), s[0].node, he ? h('div', { class: 'said' }, brief(he, he.id)) : null];
    if (he && he.marks) { const m = he.marks.find((x) => x.id === c.mark); s.push(one(m, slot({ label: 'Select a Mark', value: m && m.name, onPick: () => chooseFrom('Select a Mark', 'Mark', he.marks.map((x) => ({ id: x.id, name: x.name, text: x.text, detail: () => h('p', null, x.text) })), (v) => { c.mark = v; }, c.mark), onClear: () => { c.mark = ''; save(); } }))); body.push(rule('The Mark'), s[1].node, m ? h('p', null, m.text) : null); }
    if (he && he.mixed) {
      const ill = R.illness.get(c.illness), rolled = R.races.illnesses.filter((x) => !x.chosen), said = (x) => (x.text ? x.text + '.' : 'No effect.');
      s.push(one(ill, slot({ label: 'Select an Illness', value: ill && ill.name, onPick: () => chooseFrom('Illness from Birth', 'Illness', R.races.illnesses.map((x, n) => ({ id: x.id, name: x.chosen ? x.name : `${n + 1}. ${x.name}`, text: x.text, detail: () => h('p', null, said(x)) })), (v) => { c.illness = v; }, c.illness), onClear: () => { c.illness = ''; save(); } })));
      body.push(rule('Illness from Birth'), h('div', { class: 'row' }, s[1].node, h('button', { type: 'button', class: 'plain sm', onclick: () => { const x = rolled[Math.floor(Math.random() * rolled.length)]; c.illness = x.id; toast(`You rolled ${rolled.indexOf(x) + 1}: ${x.name}.`); save(); } }, 'Roll 1d6')), ill ? h('p', null, said(ill)) : null, c.illness === 'unformed-brain' ? text('brain', 'What they can’t do', { draw: true }) : null);
    }
    return item('heritage', 'Heritage', s, body, { at: ['heritage', 'mark', 'illness', 'brain'] });
  }
  const KIND = { ancestry: 'an ancestry feat', class: 'a class feat', skill: 'a skill feat. You must be trained or better in its skill', general: 'a general feat. A skill feat counts as one' };
  function featItem(s) {
    const p = c.feats[s.key], f = p && R.feat.get(p.id), title = { ancestry: `${race ? race.name : 'Ancestry'} Feat`, class: `${cls ? cls.name : 'Class'} Feat`, skill: 'Skill Feat', general: 'General Feat' }[s.kind];
    const sl = one(p, slot({ label: 'Select a Feat', value: p && (f ? f.name : p.id), act: f && f.act, bad: wrong(s.key), onPick: () => chooseFeat(s), onShow: f && (() => drawer([f.name, ' ', glyph(f.act)], () => featText(f))), onClear: () => { delete c.feats[s.key]; save(); } }));
    return item(s.key, s.from ? `${title} (${s.from})` : title, f && f.fx && f.fx.trick ? [sl, one(p.note, null)] : [sl], [h('p', null, `You gain ${KIND[s.kind]}.`), sl.node, f ? noteField(p, f) : null], { at: [s.key] });
  }
  function level(n) {
    const out = [], slots = E.featSlots(R, c).filter((s) => (s.at || s.level) === n), feat = (k) => out.push(...slots.filter((s) => s.kind === k).map(featItem));
    const boosts = (key, at) => { const s = boostSlots(c.boosts[key], 4, 'Attribute boost'); out.push(item('boost' + n, 'Attribute Boosts', s, [h('p', null, 'You get four free boosts to different attributes. An attribute at +4 or more needs two boosts to go up by 1.'), h('div', { class: 'pills' }, s.map((x) => x.node))], { at: [at, at + '-dup'] })); };
    const skill = (key, title, said, map, rows) => { const v = map[key === 'inc' + n ? n : n], s = one(v, slot({ label: key.startsWith('inc') ? 'Select a Skill to Increase' : 'Select a Skill', value: v && E.skillName(v), bad: wrong((key.startsWith('inc') ? 'inc-' : 'pot-') + n), onPick: () => pick({ title, what: 'Skill', selected: v, rows: rows(), onPick: (x) => { map[n] = x; save(); } }), onClear: () => { delete map[n]; save(); } })); out.push(item(key, title, [s], [h('p', null, said), s.node], { at: [(key.startsWith('inc') ? 'inc-' : 'pot-') + n] })); };
    const gain = (key, title, said) => out.push(item(key, title, [], h('p', null, said)));
    if (n === 1) { out.push(heritageItem()); feat('ancestry'); boosts('b1', 'boost-1'); feat('class'); } else { feat('class'); }
    if (n === 1 && cls && cls.ways) { const wn = cls.wayName ? 'Subclass' : 'Way', s = one(way, slot({ label: `Select a ${wn}`, value: way && way.name, bad: wrong('way'), onShow: way && (() => drawer(way.name, () => wayText(way))), onPick: () => pick({ title: `Select a ${wn}`, what: wn, selected: c.way, rows: cls.ways.map((w) => ({ id: w.id, name: w.name, tags: [...(w.skills || []), ...(w.skill.length < 3 ? w.skill : [])].map(E.cap), detail: () => wayText(w) })), onPick: (v) => { if (c.way !== v) { setWay(v); if (!cls.skillPick) c.classSkill = ''; save(); } } }), onClear: () => { setWay(''); if (!cls.skillPick) c.classSkill = ''; save(); } })); const animal = way && way.animals && way.animals.find((x) => x.id === c.animal), beast = way && way.animals ? one(animal, slot({ label: 'Select an Animal', value: animal && animal.name, bad: wrong('animal'), onPick: () => chooseFrom('Select an Animal', 'Animal', way.animals.map((x) => ({ id: x.id, name: x.name, text: x.attacks.map((t) => t.name).join(' '), detail: () => beastText(x) })), (v) => { c.animal = v; }, c.animal), onClear: () => { c.animal = ''; save(); } })) : null;
      out.push(item('way', cls.wayName || 'Gunslinger’s Way', beast ? [s, beast] : [s], [h('p', null, cls.wayText || 'Your way gives you a reload, a deed and a skill.'), s.node, way ? h('p', null, way.text) : null, beast ? [rule('The Animal'), beast.node, beastText(animal)] : null], { at: ['way', 'animal'] })); }
    const folio = E.tacticSlots(R, c).filter((s) => s.at === n), tactics = (from) => folio.filter((s) => s.from === from).map((s) => { const id = c.tactics[s.key], t = id && cls.tactics.find((x) => x.id === id);
      return one(id, slot({ label: 'Select a Tactic', value: id && (t ? t.name : id), act: t && t.act, bad: wrong('tactic-' + s.key), onPick: () => chooseTactic(s), onShow: t && (() => drawer([t.name, ' ', glyph(t.act)], () => featText(t))), onClear: () => { delete c.tactics[s.key]; save(); } })); }), at = (from) => folio.filter((s) => s.from === from).map((s) => 'tactic-' + s.key);
    feat('skill'); feat('general');
    if (n > 1) { feat('ancestry'); if (n === 5) boosts('b5', 'boost-5'); if (n === 10) boosts('b10', 'boost-10'); }
    if (E.increaseLevels(R, c).includes(n)) { const before = E.skillRanks(R, c, n - 1).ranks; skill('inc' + n, 'Skill Increase', n < 7 ? 'Raise one skill by a rank, up to expert.' : 'Raise one skill by a rank, up to master.', c.increases, () => skillRows((s) => ((before[s] || 0) >= (n < 7 ? 2 : 3) ? [{ sev: 'illegal', text: n < 7 ? 'Master needs level 7.' : 'Legendary needs level 15.' }] : []))); }
    for (const f of [...(cls ? cls.features : []), ...(way ? way.features : [])].filter((x) => x.level === n)) {
      if (cls.groupMaster === n && /weapon mastery/i.test(f.name)) { const s = one(c.group, slot({ label: 'Select a Weapon Group', value: c.group && E.cap(c.group), bad: wrong('group'), onPick: () => chooseFrom('Select a Weapon Group', 'Group', E.WEAPON_GROUPS.map((g) => ({ id: g, name: E.cap(g) })), (v) => { c.group = v; }, c.group), onClear: () => { c.group = ''; save(); } })); out.push(item('cf' + f.name, f.name, [s], [lines(f.text), s.node], { at: ['group'] })); } else if (folio.some((s) => s.from === f.name)) { const s = tactics(f.name); out.push(item('cf' + f.name, f.name, s, [lines(f.text), h('div', { class: 'pills' }, s.map((x) => x.node))], { at: at(f.name) })); } else out.push(item('cf' + f.name, f.name, [], lines(f.text), { act: f.act }));
    }
    for (const from of new Set(folio.map((s) => s.from))) if (!cls.features.some((f) => f.name === from)) { const s = tactics(from); out.push(item('tx' + n, `Tactics (${from})`, s, [h('p', null, 'Add two tactics to your folio.'), h('div', { class: 'pills' }, s.map((x) => x.node))], { at: at(from) })); }
    // automatic bonus progression
    const book = E.formulaSlots(R, c).filter((s) => s.at === n); if (book.length) { const s = book.map((x) => { const id = c.formulas[x.key], f = id && R.alchemy.get(id); return one(id, slot({ label: x.field && way ? `Select a ${E.cap(x.field === 'healing' ? 'medicine' : x.field)}` : 'Select a Formula', value: id && (f ? f.name : id), bad: wrong('formula-' + x.key), onPick: () => chooseFormula(x), onShow: f && (() => drawer(f.name, () => alchemyText(f))), onClear: () => { delete c.formulas[x.key]; save(); } })); }); out.push(item('book' + n, 'Formula Book', s, [h('p', null, n === 1 ? 'Choose eight items you can make. Each must be level 1, and the first two must suit your subclass.' : `Choose two more items you can make, up to level ${n}.`), h('div', { class: 'pills' }, s.map((x) => x.node))], { at: book.map((x) => 'formula-' + x.key) })); }
    for (const s of E.modSlots(R, c).filter((x) => x.at === n)) { const m = way.mods.find((x) => x.id === c.mods[s.key]), p = one(m, slot({ label: s.key === 'suit' ? 'Select a Suit' : s.key === 'm9' ? 'Select a Boost' : 'Select a Modification', value: m && m.name, bad: wrong('imod-' + s.key), onPick: () => chooseMod(s), onShow: m && (() => drawer(m.name, () => h('p', null, m.text))), onClear: () => { setMod(s, ''); save(); } })); out.push(item('im' + s.key, s.label, [p], [h('p', null, MOD_SAYS[s.key]), p.node, m ? h('p', null, m.text) : null], { at: ['imod-' + s.key] })); }
    if (n === 2 || n === 10) gain('abp' + n, `Attack Potency +${n === 2 ? 1 : 2}`, `You gain a +${n === 2 ? 1 : 2} bonus to attack rolls with all weapons and unarmed attacks.`);
    if (n === 4) gain('abp4', 'Devastating Attacks (2 dice)', 'Your weapon and unarmed Strikes deal two damage dice.');
    if (n === 7) gain('abp7', 'Perception Potency +1', 'You gain a +1 bonus to Perception.');
    if (n === 3) skill('pot3', 'Skill Potency +1', 'Choose one skill. You gain a +1 bonus with it.', c.potency, () => skillRows());
    if (n === 6) skill('pot6', 'Skill Potency +1', 'Choose a second skill. You gain a +1 bonus with it.', c.potency, () => skillRows((s) => (s === c.potency[3] ? [{ sev: 'illegal', text: 'This skill already has the level 3 bonus.' }] : [])));
    if (n === 9) skill('pot9', 'Skill Potency +2', 'One of your two skill bonuses rises to +2.', c.potency, () => skillRows((s) => ([c.potency[3], c.potency[6]].includes(s) ? [] : [{ sev: 'illegal', text: 'This must be one of the two skills that already have +1.' }])));
    return out;
  }
  const beastText = (x) => (x ? [x.attacks.map((t) => h('p', null, h('b', null, t.name + '. '), [`1d${t.die} ${t.dt}`, ...t.traits].join(', '))), x.note ? h('p', null, x.note) : null] : null);
  /** Changes the subclass, along with the gear it hands out. */
  function setWay(v) {
    const kit = (id) => ((cls && (cls.ways || []).find((w) => w.id === id)) || {}).kit || [], old = kit(c.way);
    c.items = c.items.filter((i) => !(i.found && i.qty === 1 && old.includes(i.ref))); c.way = v; c.animal = ''; c.mods = {}; for (const i of c.items) delete i.inn; c.items = c.items.filter((i) => !(E.baseItem(R, i) || {}).own);
    for (const ref of kit(v)) c.items.push({ uid: E.newId(), ref, qty: 1, found: true });
  }
  const MOD_SAYS = { suit: 'Choose which suit you built. It’s added to your gear.', m1: 'Choose how your innovation is modified.', mm: 'Your innovation gains a second initial modification.', m7: 'Choose a breakthrough, or a second initial modification.', m9: 'Choose the extra damage your innovation deals.' };
  function setMod(s, v) {
    if (v) c.mods[s.key] = v; else delete c.mods[s.key]; if (s.key !== 'suit') return;
    const old = c.items.find((i) => (E.baseItem(R, i) || {}).own), m = way.mods.find((x) => x.id === v); c.items = c.items.filter((i) => i !== old);
    if (m) { c.items.forEach((i) => { if (i.ref.startsWith('armor:')) delete i.worn; }); c.items.push({ ...(old || { uid: E.newId(), qty: 1, found: true }), ref: m.gives, worn: true }); }
  }
  function chooseFormula(s) { const kind = (k) => (r) => r.x.kind === k;
    pick({ title: 'Select a Formula', what: 'Formula', selected: c.formulas[s.key], tabs: [['All', () => true], ['Bombs', kind('bomb')], ['Medicine', kind('medicine')], ['Mutagens', kind('mutagen')], ['Poisons', kind('poison')], ['Other', kind('other')]], rows: [...R.alchemy.values()].map((x) => ({ id: x.id, x, name: x.name, lv: x.forms[0].level, text: (x.official || '') + ' ' + x.forms[0].text, tags: [E.cap(x.kind)], problems: E.formulaProblems(R, c, x, s), detail: () => alchemyText(x) })), onPick: (v) => { c.formulas[s.key] = v; save(); } }); }
  function chooseMod(s) { pick({ title: 'Select: ' + s.label, what: 'Modification', selected: c.mods[s.key], rows: way.mods.filter((m) => s.tiers.includes(m.tier)).sort((a, b) => b.tier - a.tier).map((m) => ({ id: m.id, name: m.name, text: m.text, tags: s.key === 'm7' ? [m.tier === 7 ? 'Breakthrough' : 'Initial'] : [], problems: E.innovationProblems(R, c, m, s), detail: () => h('p', null, m.text) })), onPick: (v) => { setMod(s, v); save(); } }); }
  const wayText = (w) => [h('p', null, w.text), w.official || w.skill.length || w.skills ? h('p', { class: 'dim' }, [w.official ? w.official + '.' : null, w.skill.length || w.skills ? `Trained in ${[...(w.skills || []).map(E.cap), w.skill.length ? w.skill.map(E.cap).join(' or ') : null].filter(Boolean).join(' and ')}.` : null, w.key ? `Key attribute: ${w.key.map(name).join(' or ')}.` : null].filter(Boolean).join(' ')) : null, w.features.map((f) => [h('h3', null, f.name, ' ', glyph(f.act), h('small', { class: 'dim' }, ` level ${f.level}`)), lines(f.text)])];
  function chooseTactic(s) {
    const kind = (k) => (r) => r.t.kind === k;
    pick({ title: 'Select a Tactic', what: 'Tactic', selected: c.tactics[s.key], tabs: [['All Tactics', () => true], ['Mobility', kind('mobility')], ['Offensive', kind('offensive')], ...(s.expert ? [['Expert', kind('expert')]] : [])],
      rows: cls.tactics.map((t) => ({ id: t.id, t, name: t.name, act: t.act, text: E.plain(t.text), tags: [E.cap(t.kind)], problems: E.tacticProblems(R, c, t, s), detail: () => featText(t) })), onPick: (v) => { c.tactics[s.key] = v; save(); } });
  }
  function extras() {
    const lost = issues.filter((x) => x.key.endsWith('=lost'));
    return h('details', { class: 'level', name: 'level', 'data-k': 'extra' }, h('summary', null, h('b', null, 'Extra Feats'), h('span', { class: 'end' }, lost.length ? h('b', { class: 'bang' }, '!') : null, c.extraFeats.length ? h('span', { class: 'tally' }, c.extraFeats.length) : null)), h('div', { class: 'in' },
      h('p', null, 'For anything your GM hands out. Your GM sees each one.'), lost.map((x) => h('div', { class: 'row between' }, note(x), h('button', { type: 'button', class: 'link', onclick: () => { delete c.feats[x.at]; save(); } }, 'Remove'))),
      c.extraFeats.map((f, n) => { const r = R.feat.get(f.id); return h('div', null, slot({ value: f.name || (r || {}).name || f.id, act: r && r.act, bad: true, onShow: () => drawer(f.name || r.name, () => (r ? featText(r) : h('p', null, f.note || 'Nothing written down.'))), onPick: () => chooseFeat(null, n), onClear: () => { c.extraFeats.splice(n, 1); save(); } }), r ? noteField(f, r) : null); }),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn sm', onclick: () => chooseFeat(null) }, 'Add a Feat'), h('button', { type: 'button', class: 'plain sm', onclick: writeIn }, 'Write One In'))));
  }
  function writeIn() { const f = { id: '', name: '', note: '' }; modal('Write in a feat', () => [h('label', null, 'Name', h('input', { type: 'text', maxlength: 120, oninput: (e) => { f.name = e.target.value.trim(); } })), h('label', null, 'What it does', h('textarea', { rows: 4, maxlength: 1000, oninput: (e) => { f.note = e.target.value; } })), h('button', { type: 'button', class: 'btn', onclick: () => { if (f.name) { c.extraFeats.push(f); save(); closeModal(); } } }, 'Add it')]); }
  function noteField(p, f) {
    if (f.fx && f.fx.trick) { const t = cls && (cls.tricks || []).find((x) => x.name === p.note), all = ((cls && cls.tricks) || []).filter((x) => f.fx.choose.includes(x.name)), known = ((E.tricks(R, c) || {}).known || []).filter((x) => x !== t);
      return [slot({ label: 'Select a Trick', value: p.note, act: t && t.act, onShow: t && (() => drawer([t.name, ' ', glyph(t.act)], () => featText(t))), onPick: () => pick({ title: 'Select a Trick', what: 'Trick', selected: t && t.id, rows: all.map((x) => ({ id: x.id, name: x.name, act: x.act, text: x.text, problems: known.includes(x) ? [{ sev: 'illegal', text: 'This character already knows it.' }] : [], detail: () => featText(x) })), onPick: (v) => { p.note = all.find((x) => x.id === v).name; save(); } }), onClear: () => { delete p.note; save(); } }), t ? h('p', null, t.text) : null]; }
    if (f.fx && f.fx.choose) return h('label', null, 'Applies to', h('select', { onchange: (e) => { p.note = e.target.value; save(); } }, h('option', { value: '' }, 'Choose'), f.fx.choose.map((x) => h('option', { value: x, selected: p.note === x }, E.cap(x)))));
    if (f.src === 'Three Red Moons' || !/\bchoose\b|of your choice|Additional Lore/i.test(f.text + f.name) || (f.fx && f.fx.slot)) return null;
    return h('label', null, f.fx && f.fx.lore ? 'Which Lore?' : 'Your choice, if it asks for one', h('input', { type: 'text', maxlength: 300, value: p.note || '', onchange: (e) => { const v = e.target.value.trim(); if (v) p.note = v; else delete p.note; save(); } }));
  }
  function chooseFeat(s, replace) {
    const kinds = { ancestry: ['ancestry'], class: ['class'], skill: ['skill'], general: ['general', 'skill'] }, taken = new Set(E.heldFeats(R, c).filter((x) => !s || !x.slot || x.slot.key !== s.key).map((x) => x.id));
    const suits = s && s.kind === 'class' && cls && (cls.ways || []).map((w) => w.name).filter((n) => R.feats.some((f) => f.suits === n && f.cls.includes(cls.id))), mine = (r) => !s || kinds[s.kind].includes(r.f.kind);
    const rows = R.feats.filter((f) => !f.retired).map((f) => ({ id: f.id, f, name: f.name, lv: f.level, act: f.act, text: (f.official || '') + ' ' + E.plain(f.text), tags: [f.suits ? badge(f.suits) : null, f.src === 'Three Red Moons' ? badge('New', 'new') : null].filter(Boolean), problems: [...(s ? E.featProblems(R, c, f, s) : []), ...(taken.has(f.id) && !E.REPEATABLE.test(f.text) ? [{ sev: 'illegal', text: 'This character already has it.' }] : [])], detail: () => featText(f) })).sort((a, b) => b.lv - a.lv || a.name.localeCompare(b.name));
    const tabs = !s ? [['All', () => true], ...['class', 'ancestry', 'general', 'skill'].map((k) => [E.cap(k), (r) => r.f.kind === k])] : suits ? [['Class Feats', mine], ...suits.map((x) => [x, (r) => mine(r) && r.f.suits === x]), ['All Feats', () => true]] : s.kind === 'general' ? [['All', mine], ['General', (r) => r.f.kind === 'general'], ['Skill', (r) => r.f.kind === 'skill'], ['All Feats', () => true]] : [[{ ancestry: 'Ancestry Feats', class: 'Class Feats', skill: 'Skill Feats' }[s.kind], mine], ['All Feats', () => true]];
    pick({ title: 'Select a Feat', what: 'Feat', rows, tabs, selected: s && (c.feats[s.key] || {}).id, onPick: (id) => { if (s) c.feats[s.key] = { id }; else if (replace != null) c.extraFeats[replace] = { id, name: '', note: '' }; else c.extraFeats.push({ id, name: '', note: '' }); save(); } });
  }
  const text = (key, label, o) => field(ctx, c, key, label, o);

  // ---------- pages
  function home() {
    const tabs = [['people', 'People', 'user'], ['story', 'Story', 'notes'], ['rules', 'Variant Rules', 'class']], on = (label, said, v = true) => h('label', { class: 'switch' }, h('input', { type: 'checkbox', checked: v, disabled: true }), h('span', null, label, h('small', null, said)));
    const body = { people: () => [h('p', { class: 'dim' }, 'Every people has more than one ancestry in it. This changes no numbers.'), h('div', { class: 'grid2' }, peopleFields(text))],
      story: () => [text('grudge', 'Grudge', { hint: 'One name', draw: true }), h('p', { class: 'dim small' }, 'Once per session, when you put your Grudge ahead of the group and it costs them something, gain a Hero Point.'), text('look', 'Appearance', { rows: 4 })],
      rules: () => [h('p', { class: 'dim' }, 'Your GM sets these for everyone.'), on('Automatic Bonus Progression', 'Attack, damage, skill and Perception bonuses come with your level. Armor bonuses are bought.'), on('Proficiency without Level', 'Trained is +2, expert +4, master +6, and untrained –2.'), on('Free Archetype', 'Archetypes aren’t on this site yet.', false)] }[homeTab]();
    return [h('div', { class: 'who' }, portrait(c), h('label', null, 'Name', h('input', { type: 'text', maxlength: 200, 'data-f': 'name', value: c.name, placeholder: 'Unknown Drifter', onchange: (e) => { c.name = e.target.value; quiet(); } })), h('label', { class: 'lvl' }, 'Level', h('select', { 'data-f': 'lvl', onchange: (e) => { const n = +e.target.value, std = c.start.money === R.rules.money[c.start.level - 1] && !c.items.length && !c.earned; c.level = n; if (std) c.start = { level: n, money: R.rules.money[n - 1] }; save(); } }, Array.from({ length: E.MAX_LEVEL }, (_, n) => h('option', { value: n + 1, selected: c.level === n + 1 }, n + 1))))),
      h('div', { class: 'home' }, h('section', { class: 'well' }, h('div', { class: 'tabs', role: 'tablist' }, tabs.map(([id, n, i]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(homeTab === id), onclick: () => { homeTab = id; ctx.draw(); } }, icon(i), n))), h('div', { class: 'pad1' }, body)),
        h('section', { class: 'well pad1' }, text('player', 'Player'), h('p', { class: 'kv' }, h('span', null, 'Starting Money'), h('b', null, E.money(c.start.money))), h('p', { class: 'dim small' }, 'Buy gear in the Inventory tab of the sheet.')))];
  }
  function sidebar() {
    const stat = (label, kind, id, val, rank) => h('button', { type: 'button', class: 'stat', onclick: () => statDrawer(ctx, c, kind, id) }, h('span', null, label), h('b', null, val), rank != null ? rankBadge(rank) : null);
    const fold = (key, label, ...kids) => h('details', { class: 'item', name: 'side', 'data-k': 'side-' + key }, h('summary', null, h('span', null, label)), h('div', { class: 'in tight' }, kids)), line = (label, r) => h('div', { class: 'stat' }, h('span', null, label), rankBadge(r));
    const rk = (w) => E.weaponRank(R, c, w);
    return h('aside', { class: 'side' }, h('div', { class: 'id' }, portrait(c), h('div', null, h('h2', null, c.name || 'Unknown Drifter'), [['race', race, 'Select Ancestry', chooseRace], ['background', bg, 'Select Background', chooseBackground], ['class', cls, 'Select Class', chooseClass]].map(([i, v, l, fn]) => h('button', { type: 'button', class: v ? 'idline' : 'idline empty', onclick: fn }, icon(i), v ? v.name : l)))),
      h('button', { type: 'button', class: 'plain sm preview', onclick: (e) => { sideOpen = !sideOpen; e.target.nextElementSibling.classList.toggle('shown', sideOpen); e.target.textContent = sideOpen ? 'Hide stats' : 'Show stats'; } }, sideOpen ? 'Hide stats' : 'Show stats'),
      h('div', { class: 'statlist' + (sideOpen ? ' shown' : '') }, h('button', { type: 'button', class: 'stat attrs', onclick: () => statDrawer(ctx, c, 'attributes') }, E.ABILITIES.map((a) => h('span', { class: c.adjust[a] ? 'warnc' : '' }, h('small', null, short[a]), h('b', null, E.signed(d.a[a]))))),
        stat('Hit Points', 'hp', '', d.hp), stat('Class DC', 'dc', '', d.classDc, d.dcRank), stat('Perception', 'perception', '', E.signed(d.perception.total), d.perception.rank),
        fold('skills', 'Skills', d.skills.map((s) => stat(s.name, 'skill', s.id, E.signed(s.total), s.rank))), fold('saves', 'Saves', ['fortitude', 'reflex', 'will'].map((s) => stat(E.cap(s), 'save', s, E.signed(d.saves[s].total), d.saves[s].rank))),
        fold('attacks', 'Attacks', ['simple', 'martial', 'advanced'].map((p) => line(`${E.cap(p)} Guns`, rk({ t: 'gun', prof: p }))), way && way.fx && way.fx.twoHandGuns ? line('Two-Handed Guns', rk({ t: 'gun', prof: 'martial', hands: 2 })) : null, ['simple', 'martial', 'advanced'].map((p) => line(`Other ${E.cap(p)} Weapons`, rk({ t: 'melee', prof: p }))), line('Unarmed Attacks', rk({ t: 'unarmed', prof: 'unarmed', group: 'brawling' }))),
        fold('defenses', 'Defenses', h('div', { class: 'stat' }, h('span', null, 'Armor Class'), h('b', null, d.ac)), ['light', 'medium', 'heavy', 'unarmored'].map((p) => line(p === 'unarmored' ? 'Unarmored Defense' : `${E.cap(p)} Armor`, d.armorRanks[p]))), fold('lang', 'Languages', h('p', null, c.language || 'None written down.')),
        h('div', { class: 'stat' }, h('span', null, 'Speed'), h('b', null, `${d.speed} ft`)), h('div', { class: 'stat' }, h('span', null, 'Vision'), h('b', null, d.vision))));
  }
  function levels() {
    return [h('div', { class: 'build' }, sidebar(), h('div', { class: 'levels' }, ready ? null : h('p', { class: 'dim hint' }, 'Select an ancestry, background and class to get started.'),
      race || bg || cls ? [section('initial', 'Initial Stats', initial(), '(Level 1)'), Array.from({ length: c.level }, (_, n) => section('lv' + (n + 1), `Level ${n + 1}`, level(n + 1))), extras()] : null))];
  }
  const i = step === 'home' ? 0 : 1, to = (n) => ['home', 'levels'][n] ? `#/build/${c.id}/${['home', 'levels'][n]}` : '#/card/' + c.id;
  return h('div', { class: 'stage' }, h('a', { class: 'round big-l' + (i ? '' : ' gone'), href: to(0), 'aria-label': 'Previous page' }, icon('left')), h('section', { class: 'paper' },
    h('nav', { class: 'stepper', 'aria-label': 'Steps' }, [...STEPS, { name: 'Sheet', icon: 'user' }].map((s, n) => [n ? h('i', { class: n <= i ? 'on' : '' }) : null, h('a', { href: to(n), class: n < i ? 'done' : '', 'aria-current': n === i ? 'step' : null }, h('span', null, icon(s.icon)), s.name)])), h('div', { class: 'stage-in' }, i ? levels() : home())),
    h('a', { class: 'round big-r', href: to(i + 1), 'aria-label': 'Next page' }, icon('right')));
}
export const portrait = (c) => h('span', { class: 'portrait', 'aria-hidden': 'true' }, c.name ? [...c.name.replace(/[^\p{L}\p{N} ]/gu, '').trim()][0] || icon('user') : icon('user'));
export const peopleFields = (text) => [text('people', 'People', { eg: 'Yankee, Dixie, Mexican, German, Lakota', options: ['Yankee', 'Dixie', 'Mexican', 'German', 'Lakota', 'Chinese', 'Tejano'] }),
  text('language', 'Languages', { eg: 'English, German, Spanish', options: ['English', 'German', 'Spanish'] }), text('faith', 'Faith', { eg: 'Catholic, Orthodox, Judaism, Shinto', options: ['Catholic', 'Orthodox', 'Judaism', 'Shinto'] }), text('home', 'Home', { eg: 'Montana, Knoxville, Germany, Asia', options: ['Montana', 'Knoxville', 'Germany', 'Asia'] })];
export const actText = (a) => a.replace(/^1 or 2(?=$|,)/, '1 or 2 actions').replace(/^1(?=$|,)/, '1 action').replace(/^([23])(?=$|,)/, '$1 actions').toLowerCase();
/** An alchemical item, strength by strength. */
export const alchemyText = (x, only) => [x.official ? h('p', { class: 'dim' }, `Pathfinder’s ${x.official}.`) : null, (only ? [only] : x.forms).map((f) => [f.grade || !only ? h('h3', null, f.grade || x.name, h('small', { class: 'dim' }, ` level ${f.level}`)) : null, lines(f.text)])];
export const meta = (f) => [`level ${f.level}`, f.act ? actText(f.act) : null, f.suits ? `suits ${/^[AEIOU]/.test(f.suits) ? 'an' : 'a'} ${f.suits}` : null].filter(Boolean).join(', ');
/** Everything about a feat, for the side panel. */
export function featText(f) {
  const ours = f.src === 'Three Red Moons', extra = f.act && f.act.includes(',') ? f.act.split(',').slice(1).map((x) => E.cap(x.trim())) : [];
  return [h('div', { class: 'tags left' }, f.level != null ? badge(`Level ${f.level}`) : null, extra.map((x) => badge(x)), f.suits ? badge(f.suits) : null, (f.cls || []).map((x) => badge(E.cap(x))), (f.traits || []).filter((t) => !(f.cls || []).includes(t)).map((t) => badge(E.cap(t)))),
    f.prereq ? h('p', null, h('b', null, 'Prerequisites '), f.prereq.join('; ')) : null, f.change ? h('p', { class: 'change' }, h('b', null, 'In Three Red Moons: '), f.change + '.') : null, brief(f, f.id),
    h('p', { class: 'src' }, ours ? 'Three Red Moons' : [`Pathfinder ${f.src}. `, h('a', { href: nethys(f.official || f.name), target: '_blank', rel: 'noopener noreferrer' }, 'Archives of Nethys')])];
}
/** One text box that saves as soon as you leave it. */
export function field(ctx, c, key, label, o = {}) {
  const quiet = () => ctx.store.save(c);
  return h('label', null, label, o.eg ? h('small', { class: 'eg' }, `${o.eg} etc.`) : null, o.rows ? h('textarea', { rows: o.rows, maxlength: o.max || 4000, 'data-f': key, onchange: (e) => { c[key] = e.target.value; quiet(); if (o.draw) ctx.draw(); } }, c[key]) : h('input', { type: 'text', maxlength: 200, 'data-f': key, value: c[key], placeholder: o.hint || '', ...(o.options ? { list: 'dl-' + key } : {}), onchange: (e) => { c[key] = e.target.value; quiet(); if (o.draw) ctx.draw(); } }), o.options ? h('datalist', { id: 'dl-' + key }, o.options.map((x) => h('option', { value: x }))) : null); }
