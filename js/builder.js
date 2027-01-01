import * as E from './engine.js?v=1798820556';
import { h, modal, closeModal } from './dom.js?v=1798820556';
import { note, lines, brief } from './marks.js?v=1798820556';
import { gearEditor } from './gear.js?v=1798820556';
import { describe } from './app.js?v=1798820556';

export const STEPS = [
  { id: 'race', name: 'Race and people' }, { id: 'background', name: 'Background' }, { id: 'class', name: 'Class' }, { id: 'attributes', name: 'Attributes' },
  { id: 'skills', name: 'Skills' }, { id: 'feats', name: 'Feats' }, { id: 'gear', name: 'Gear' }, { id: 'finish', name: 'Name and Grudge' },
];
export const nethys = (name) => 'https://2e.aonprd.com/Search.aspx?q=' + encodeURIComponent(name);
const short = { str: 'Str', dex: 'Dex', con: 'Con', int: 'Int', wis: 'Wis', cha: 'Cha' };

export function builder(ctx, c, step) {
  const { R } = ctx, issues = E.validate(R, c), save = () => { ctx.store.save(c); ctx.draw(); };
  const quiet = () => ctx.store.save(c);
  const at = (...keys) => issues.filter((x) => keys.includes(x.at)).map(note);
  const count = (s) => issues.filter((x) => x.step === s && x.sev === 'illegal').length;
  const i = STEPS.findIndex((s) => s.id === step), body = { race: raceStep, background: bgStep, class: classStep, attributes: attrStep, skills: skillStep, feats: featStep, gear: gearStep, finish: finishStep }[step]();
  const nav = (n) => STEPS[n] && h('a', { class: n > i ? 'btn' : 'plainbtn', href: `#/build/${c.id}/${STEPS[n].id}` }, (n > i ? 'Next: ' : 'Back: ') + STEPS[n].name);
  return h('div', { class: 'desk' },
    h('nav', { class: 'steps', 'aria-label': 'Sections of the form' }, STEPS.map((s, n) => h('a', { href: `#/build/${c.id}/${s.id}`, 'aria-current': s.id === step ? 'step' : null }, h('span', null, `${n + 1}. ${s.name}`), count(s.id) ? h('b', { class: 'bang', title: `${count(s.id)} to fix` }, '!') : h('span', { class: 'done', 'aria-label': 'Complete' }, '✓')))),
    h('section', { class: 'paper pad form' }, h('p', { class: 'office' }, `Form 30-R, section ${i + 1}`), h('h1', null, STEPS[i].name), body,
      h('div', { class: 'row between foot' }, nav(i - 1) || h('span'), nav(i + 1) || h('a', { class: 'btn', href: '#/card/' + c.id }, 'Open the player card'))),
    summary());

  function summary() {
    const d = E.derive(R, c);
    return h('aside', { class: 'paper pad tally' }, h('h2', null, c.name || 'Unnamed'), h('p', { class: 'small' }, describe(R, c)),
      h('dl', { class: 'stats' }, [['Hit Points', d.hp], ['AC', d.ac], ['Fortitude', E.signed(d.saves.fortitude.total)], ['Reflex', E.signed(d.saves.reflex.total)], ['Will', E.signed(d.saves.will.total)], ['Perception', E.signed(d.perception.total)], ['Speed', d.speed + ' ft'], ['Purse', E.money(d.wallet.left)]].map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))),
      h('p', { class: 'small' }, E.ABILITIES.map((a) => `${short[a]} ${E.signed(d.a[a])}`).join(', ')),
      h('label', null, 'Level', h('select', { 'data-f': 'lvl', onchange: (e) => { c.level = +e.target.value; save(); } }, Array.from({ length: E.MAX_LEVEL }, (_, n) => h('option', { value: n + 1, selected: c.level === n + 1 }, n + 1)))),
      h('a', { href: '#/card/' + c.id }, 'Player card'));
  }
  function text(key, label, o = {}) { return h('label', null, label, o.eg ? h('small', { class: 'eg' }, `${o.eg} etc.`) : null, o.rows ? h('textarea', { rows: o.rows, maxlength: o.max || 4000, 'data-f': key, onchange: (e) => { c[key] = e.target.value; quiet(); if (o.draw) ctx.draw(); } }, c[key]) : h('input', { type: 'text', maxlength: 200, 'data-f': key, value: c[key], placeholder: o.hint || '', ...(o.options ? { list: 'dl-' + key } : {}), onchange: (e) => { c[key] = e.target.value; quiet(); if (o.draw) ctx.draw(); } }), o.options ? h('datalist', { id: 'dl-' + key }, o.options.map((x) => h('option', { value: x }))) : null); }
  function radio(name, val, cur, title, set, ...more) { return h('label', { class: 'choice' + (cur === val ? ' on' : '') }, h('input', { type: 'radio', name, 'data-f': name + val, checked: cur === val, onchange: () => { set(val); save(); } }), h('div', null, h('b', null, title), more)); }

  function raceStep() {
    const r = R.race.get(c.race), he = R.heritage.get(c.heritage);
    const own = R.races.heritages.filter((x) => x.race === c.race), mixed = R.races.heritages.filter((x) => x.mixed && x.mixed.includes(c.race)), any = R.races.heritages.filter((x) => x.any);
    const rolled = R.races.illnesses.filter((x) => !x.chosen);
    const setHer = (v) => { c.heritage = v; const n = R.heritage.get(v); c.mark = ''; if (!(n && n.mixed)) c.illness = c.brain = ''; };
    const herb = (x) => radio('heritage', x.id, c.heritage, x.name + (x.alias ? ` (${x.alias})` : ''), setHer, x.rarity ? h('span', { class: 'tag' }, 'Ask your GM') : null, c.heritage === x.id ? brief(x, x.id) : lines(x.short || x.text));
    return [
      h('h2', null, 'Race'), h('p', { class: 'dim' }, 'Race sets the body’s statistics.'),
      h('div', { class: 'choices' }, R.races.races.map((x) => radio('race', x.id, c.race, x.name, (v) => { if (c.race !== v) { c.race = v; c.boosts.race = []; const k = R.heritage.get(c.heritage); if (k && !k.any && !(k.mixed && k.mixed.includes(v))) { c.heritage = c.illness = c.brain = ''; } } },
        x.rarity !== 'common' ? h('span', { class: 'tag' }, `${E.cap(x.rarity)}: ask your GM`) : null, h('p', null, x.apart + '.'), h('p', { class: 'small' }, `${x.hp} HP, ${x.speed} ft, ${x.vision === 'Normal' ? 'normal vision' : x.vision.toLowerCase()}. ${[...x.boosts.map((b) => '+' + short[b]), `+${x.free} free`, ...x.flaws.map((b) => '–' + short[b])].join(', ')}`), c.race === x.id ? [h('p', { class: 'small' }, `How families differ: ${x.differ[0].toLowerCase() + x.differ.slice(1)}.`), x.features.map((f) => h('div', { class: 'trait' }, h('b', null, f.name), brief(f, f.name)))] : null))), at('race'),
      r ? [h('h2', null, 'Heritage'), h('div', { class: 'choices' }, own.map(herb)), mixed.length ? [h('h3', null, 'Mixed parentage'), h('p', { class: 'dim' }, 'Rare, and usually sterile. Most are born with an illness.'), h('div', { class: 'choices' }, mixed.map(herb))] : null, h('h3', null, 'Any race'), h('div', { class: 'choices' }, any.map(herb)), at('heritage')] : null,
      he && he.marks ? [h('h3', null, 'The mark'), h('div', { class: 'choices' }, he.marks.map((m) => radio('mark', m.id, c.mark, m.name, (v) => { c.mark = v; }, h('p', null, m.text)))), at('mark')] : null,
      he && he.mixed ? [h('h3', null, 'Illness from birth'), h('button', { type: 'button', class: 'plain', onclick: () => { c.illness = rolled[Math.floor(Math.random() * rolled.length)].id; save(); } }, 'Roll 1d6'), h('div', { class: 'choices' }, R.races.illnesses.map((m, n) => radio('illness', m.id, c.illness, m.chosen ? m.name : `${n + 1}. ${m.name}`, (v) => { c.illness = v; }, m.text ? h('p', null, m.text + '.') : null))), c.illness === 'unformed-brain' ? text('brain', 'What they can’t do', { draw: true }) : null, at('brain')] : null, at('illness'),
      h('h2', null, 'People'), h('p', { class: 'dim' }, 'Every people has more than one race in it. This sets name, language, faith and home, and changes no numbers.'),
      h('div', { class: 'grid2' }, text('people', 'People', { eg: 'Yankee, Dixie, Mexican, German, Lakota', options: ['Yankee', 'Dixie', 'Mexican', 'German', 'Lakota', 'Chinese', 'Tejano'] }),
        text('language', 'Languages', { eg: 'English, German, Spanish', options: ['English', 'German', 'Spanish'] }), text('faith', 'Faith', { eg: 'Catholic, Orthodox, Judaism, Shinto', options: ['Catholic', 'Orthodox', 'Judaism', 'Shinto'] }),
        text('home', 'Home', { eg: 'Montana, Knoxville, Germany, Asia', options: ['Montana', 'Knoxville', 'Germany', 'Asia'] })),
    ];
  }
  function bgStep() {
    return [h('p', { class: 'dim' }, 'Work done before now, and one thing seen while doing it.'), h('div', { class: 'choices' }, R.backgrounds.map((b) => { const f = R.feat.get(b.feat); return radio('background', b.id, c.background, b.name, (v) => { if (c.background !== v) { c.background = v; c.boosts.bg = []; } },
      h('p', { class: 'saw' }, b.saw + '.'), h('p', { class: 'small' }, `+${b.boost.map((x) => short[x]).join(' or ')}, +1 free. ${E.cap(b.skill)}, ${b.lore}.`), c.background === b.id ? h('div', { class: 'trait' }, h('b', null, f.name), brief(f, f.id)) : h('p', { class: 'small' }, h('b', null, f.name + ': '), f.short)); })), at('background')];
  }
  function classStep() {
    const k = R.cls.get(c.cls), way = k && (k.ways || []).find((w) => w.id === c.way), opts = k ? k.skillPick || (way && way.skill) || [] : [];
    const feats = k ? [...k.features, ...(way ? way.features : [])].sort((a, b) => a.level - b.level) : [];
    return [h('div', { class: 'choices' }, R.classes.map((x) => radio('cls', x.id, c.cls, x.name, (v) => { if (c.cls !== v) { c.cls = v; c.way = ''; c.key = ''; c.classSkill = ''; c.group = ''; } }, h('p', null, x.best), h('p', null, `Fears: ${x.fears[0].toLowerCase() + x.fears.slice(1)}`), h('p', { class: 'small' }, `${x.hp} HP a level. Key attribute: ${x.key.map((a) => E.ABILITY_NAMES[a]).join(' or ')}.`)))), at('class'),
      h('p', { class: 'dim' }, 'The other nine classes come later.'),
      k && k.builds.length ? [h('h2', null, 'Ways to play it'), k.builds.map((b) => h('p', null, h('b', null, b.name + '. '), b.text))] : null,
      k && k.ways ? [h('h2', null, 'What kind'), h('div', { class: 'choices' }, k.ways.map((w) => radio('way', w.id, c.way, w.name, (v) => { c.way = v; c.classSkill = ''; }, h('p', null, w.text), h('p', { class: 'small' }, `${w.official}. Trained in ${w.skill.map(E.cap).join(' or ')}.`)))), at('way')] : null,
      k && k.key.length > 1 ? [h('h2', null, 'Key attribute'), h('div', { class: 'chips' }, k.key.map((a) => chip(E.ABILITY_NAMES[a], c.key === a, () => { c.key = a; save(); }))), at('key')] : null,
      opts.length > 1 ? [h('h2', null, 'Class skill'), h('div', { class: 'chips' }, opts.map((s) => chip(E.cap(s), c.classSkill === s, () => { c.classSkill = s; save(); }))), at('classSkill')] : null,
      k && k.groupMaster && c.level >= k.groupMaster ? [h('h2', null, 'Weapon group mastered'), h('div', { class: 'chips' }, E.WEAPON_GROUPS.map((g) => chip(E.cap(g), c.group === g, () => { c.group = g; save(); }))), at('group')] : null,
      k ? [h('h2', null, 'Class features'), feats.map((f) => h('details', { class: f.level > c.level ? 'later' : '', 'data-k': 'cf' + f.name }, h('summary', null, f.name, h('span', { class: 'dim' }, ` level ${f.level}${f.act ? ', ' + actText(f.act) : ''}`)), lines(f.text)))] : null];
  }
  function chip(label, on, fn, bad) { return h('button', { type: 'button', class: 'chip' + (on ? ' on' : '') + (bad ? ' bad' : ''), 'aria-pressed': String(!!on), 'data-f': 'chip' + label, onclick: fn }, label); }
  function attrStep() {
    const p = E.raceBoostPlan(R, c), r = R.race.get(c.race), b = R.background.get(c.background), a = E.attributes(R, c), key = E.keyAbility(R, c);
    const group = (title, arr, n, hint, keys, fixed = []) => h('fieldset', { class: at(...keys).length ? 'bad' : '' }, h('legend', null, title, ' ', h('span', { class: 'dim' }, `${arr.length} of ${n}`)), hint ? h('p', { class: 'small' }, hint) : null,
      h('div', { class: 'chips' }, E.ABILITIES.map((x) => { const on = arr.includes(x); return h('button', { type: 'button', class: 'chip' + (on ? ' on' : '') + (on && fixed.includes(x) ? ' bad' : ''), 'aria-pressed': String(on), 'data-f': title + x, onclick: () => { on ? arr.splice(arr.indexOf(x), 1) : arr.push(x); save(); } }, E.ABILITY_NAMES[x]); })), at(...keys));
    return [h('div', { class: 'abilities' }, E.ABILITIES.map((x) => h('div', { class: c.adjust[x] ? 'bad' : '' }, h('small', null, E.ABILITY_NAMES[x]), h('b', null, E.signed(a[x])), h('span', { class: 'qty' }, h('button', { type: 'button', 'aria-label': `Lower ${E.ABILITY_NAMES[x]} by hand`, onclick: () => adj(x, -1) }, '–'), h('button', { type: 'button', 'aria-label': `Raise ${E.ABILITY_NAMES[x]} by hand`, onclick: () => adj(x, 1) }, '+')), c.adjust[x] ? h('b', { class: 'bang' }, '!') : null))),
      h('p', { class: 'small' }, 'The – and + buttons change a number by hand. Your GM sees a warning about it.'), at(...E.ABILITIES.map((x) => 'adjust-' + x)),
      r ? [group(r.name, c.boosts.race, p.free, c.altBoosts ? 'Two free boosts, and no flaw.' : p.fixed.length ? `Always: ${[...p.fixed.map((x) => '+1 ' + E.ABILITY_NAMES[x]), ...p.flaws.map((x) => '–1 ' + E.ABILITY_NAMES[x])].join(', ')}. Choose the rest.` : 'Two free boosts.', ['boost-race', 'boost-race-dup', 'boost-race-fixed'], p.fixed),
        h('label', { class: 'tick' }, h('input', { type: 'checkbox', 'data-f': 'alt', checked: c.altBoosts, onchange: (e) => { c.altBoosts = e.target.checked; c.boosts.race = []; save(); } }), h('span', null, 'Take two free boosts instead of this race’s own boosts and flaw'))] : h('p', null, 'Choose a race first.'),
      b ? group(b.name, c.boosts.bg, 2, `One must be ${b.boost.map((x) => E.ABILITY_NAMES[x]).join(' or ')}.`, ['boost-bg', 'boost-bg-dup', 'boost-bg-pair']) : h('p', null, 'Choose a background first.'),
      key ? h('p', null, h('b', null, 'Class. '), `+1 ${E.ABILITY_NAMES[key]}.`) : h('p', null, 'Choose a class and its key attribute first.'),
      group('Free boosts at level 1', c.boosts.b1, 4, '', ['boost-1', 'boost-1-dup']), c.level >= 5 ? group('Boosts at level 5', c.boosts.b5, 4, 'An attribute at +4 or more needs two boosts to go up by 1.', ['boost-5', 'boost-5-dup']) : null, c.level >= 10 ? group('Boosts at level 10', c.boosts.b10, 4, '', ['boost-10', 'boost-10-dup']) : null];
  }
  function adj(x, n) { const v = (c.adjust[x] || 0) + n; if (v) c.adjust[x] = v; else delete c.adjust[x]; save(); }
  function skillStep() {
    const { ranks, auto } = E.skillRanks(R, c), al = E.trainedAllowance(R, c), d = E.derive(R, c), all = Object.keys(ranks); let lore = '';
    const pickSkill = (label, val, set, keys) => h('label', { class: at(...keys).some((x) => x.className === 'warn') ? 'bad' : '' }, label, h('select', { 'data-f': label, onchange: (e) => { set(e.target.value); save(); } }, h('option', { value: '' }, 'Choose'), all.map((s) => h('option', { value: s, selected: val === s }, E.skillName(s)))), at(...keys));
    const toggle = (s) => { const n = c.trained.indexOf(s); n < 0 ? c.trained.push(s) : c.trained.splice(n, 1); save(); };
    return [h('h2', null, 'Trained skills ', h('span', { class: 'dim' }, `${c.trained.length} of ${al.n}`)), h('p', { class: 'small' }, al.why.length ? `You choose ${al.why.join(', ')}.` : 'Choose a class first.'),
      h('div', { class: 'chips' }, [...Object.keys(E.SKILLS), ...c.trained.filter((s) => s.startsWith('lore:'))].map((s) => auto[s] && !c.trained.includes(s) ? h('button', { type: 'button', class: 'chip auto', title: `Trained through ${auto[s]}`, 'data-f': 'sk' + s, onclick: () => toggle(s) }, E.skillName(s)) : chip(E.skillName(s), c.trained.includes(s), () => toggle(s), !!auto[s]))),
      h('p', { class: 'small' }, 'Shaded skills come from your background, class or race.'),
      h('div', { class: 'row' }, h('input', { type: 'text', maxlength: 60, 'aria-label': 'Lore subject', placeholder: 'A Lore, such as Whiskey', oninput: (e) => { lore = e.target.value; } }), h('button', { type: 'button', class: 'plain', onclick: () => { if (lore.trim()) { const s = E.loreId(lore); if (!c.trained.includes(s)) c.trained.push(s); save(); } } }, 'Train this Lore')),
      issues.filter((x) => x.at.startsWith('trained')).map(note),
      c.level >= 3 ? [h('h2', null, 'Skill increases'), h('p', { class: 'small' }, 'Each raises one skill a rank. Master needs level 7.'), h('div', { class: 'grid2' }, E.INCREASE_LEVELS.filter((l) => l <= c.level).map((l) => pickSkill(`Level ${l}`, c.increases[l] || '', (v) => { if (v) c.increases[l] = v; else delete c.increases[l]; }, ['inc-' + l]))),
        h('h2', null, 'Skill bonuses'), h('p', { class: 'small' }, 'Every character gains these automatically, in place of magic items.'), h('div', { class: 'grid2' }, [[3, '+1 to a skill (level 3)'], [6, '+1 to a second skill (level 6)'], [9, 'Raise one of them to +2 (level 9)']].filter(([l]) => l <= c.level).map(([l, t]) => pickSkill(t, c.potency[l] || '', (v) => { if (v) c.potency[l] = v; else delete c.potency[l]; }, ['pot-' + l])))] : null,
      h('h2', null, 'Totals'), h('div', { class: 'scroll' }, h('table', null, h('thead', null, h('tr', null, ['Skill', 'Rank', 'Total'].map((x) => h('th', null, x)))), h('tbody', null, d.skills.map((s) => h('tr', { class: s.rank ? '' : 'dim' }, h('td', null, s.name), h('td', null, E.RANKS[s.rank]), h('td', null, E.signed(s.total)))))))];
  }
  function featStep() {
    const slots = E.featSlots(R, c), bg = R.background.get(c.background);
    if (!slots.length) return h('p', null, 'Choose a race and a class first.');
    const lost = issues.filter((x) => x.key.endsWith('=lost'));
    return [bg ? h('div', { class: 'slot' }, h('p', { class: 'small' }, `Skill feat, from ${bg.name}`), featBlock(R.feat.get(bg.feat))) : null,
      slots.map((s) => { const p = c.feats[s.key], f = p && R.feat.get(p.id), mine = issues.filter((x) => x.at === s.key);
        return h('div', { class: 'slot' + (mine.some((x) => x.sev === 'illegal') ? ' bad' : '') }, h('div', { class: 'row between' }, h('p', { class: 'small' }, E.slotLabel(s)), h('span', { class: 'row tight' }, h('button', { type: 'button', class: p ? 'link' : 'btn sm', 'data-f': s.key, onclick: () => chooseFeat(s) }, p ? 'Change' : 'Choose'), p ? h('button', { type: 'button', class: 'link', onclick: () => { delete c.feats[s.key]; save(); } }, 'Clear') : null)),
          p ? (f ? featBlock(f) : h('b', null, p.id)) : null, f ? noteField(p, f) : null, mine.map((x) => note({ ...x, text: E.cap(x.text.replace(E.slotLabel(s) + ': ', '').replace(` (${E.slotLabel(s)})`, '')) }))); }),
      lost.length ? [h('h2', null, 'Feats without a slot'), lost.map((x) => [note(x), h('button', { type: 'button', class: 'link', onclick: () => { delete c.feats[x.at]; save(); } }, 'Remove it')])] : null,
      h('h2', null, 'Extra feats'), h('p', { class: 'small' }, 'For anything your GM hands out. Each one is marked for them.'), c.extraFeats.map((f, n) => h('div', { class: 'slot bad' }, h('div', { class: 'row between' }, h('b', null, f.name || (R.feat.get(f.id) || {}).name || f.id), h('button', { type: 'button', class: 'link', onclick: () => { c.extraFeats.splice(n, 1); save(); } }, 'Remove')), R.feat.get(f.id) ? [featBlock(R.feat.get(f.id)), noteField(f, R.feat.get(f.id))] : h('p', null, f.note), note({ sev: 'illegal', text: 'Outside the normal slots.' }))),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'plain', onclick: () => chooseFeat(null) }, 'Add from the list'), h('button', { type: 'button', class: 'plain', onclick: () => { const f = { id: '', name: '', note: '' }; modal('Write in a feat', () => [h('label', null, 'Name', h('input', { type: 'text', maxlength: 120, oninput: (e) => { f.name = e.target.value.trim(); } })), h('label', null, 'What it does', h('textarea', { rows: 4, maxlength: 1000, oninput: (e) => { f.note = e.target.value; } })), h('button', { type: 'button', class: 'btn', onclick: () => { if (f.name) { c.extraFeats.push(f); save(); closeModal(); } } }, 'Add it')]); } }, 'Write one in'))];
  }
  function noteField(p, f) {
    if (f.fx && f.fx.choose) return h('label', null, 'Applies to', h('select', { onchange: (e) => { p.note = e.target.value; save(); } }, h('option', { value: '' }, 'Choose'), f.fx.choose.map((x) => h('option', { value: x, selected: p.note === x }, E.cap(x)))));
    if (f.src === 'Three Red Moons' || !/\bchoose\b|of your choice|Additional Lore/i.test(f.text + f.name) || (f.fx && f.fx.slot)) return null;
    return h('label', null, f.fx && f.fx.lore ? 'Which Lore?' : 'Your choice, if it asks for one', h('input', { type: 'text', maxlength: 300, value: p.note || '', onchange: (e) => { const v = e.target.value.trim(); if (v) p.note = v; else delete p.note; save(); } }));
  }
  function chooseFeat(slot) {
    let q = '', all = false, suit = '', d;
    const kinds = { ancestry: ['ancestry'], class: ['class'], skill: ['skill'], general: ['general', 'skill'] };
    const taken = new Set(E.heldFeats(R, c).filter((x) => !slot || !x.slot || x.slot.key !== slot.key).map((x) => x.id));
    const rated = R.feats.map((f) => ({ f, p: slot ? E.featProblems(R, c, f, slot) : [] })).map((x) => ({ ...x, bad: x.p.some((y) => y.sev === 'illegal'), has: taken.has(x.f.id) }));
    d = modal(slot ? E.slotLabel(slot) : 'Extra feat', (redraw) => {
      const near = slot ? rated.filter((x) => kinds[slot.kind].includes(x.f.kind)) : rated;
      const pool = (all ? rated : near.filter((x) => !x.bad && !x.has)).filter(({ f }) => (!suit || f.suits === suit) && (f.name + ' ' + (f.official || '') + ' ' + f.text).toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.bad - b.bad || b.f.level - a.f.level || a.f.name.localeCompare(b.f.name));
      return [h('div', { class: 'row wrap' }, h('input', { type: 'search', placeholder: 'Search names and text', 'aria-label': 'Search feats', value: q, oninput: (e) => { q = e.target.value; const p = e.target.selectionStart; redraw(); const i = d.querySelector('input[type=search]'); i.focus(); i.setSelectionRange(p, p); } }),
        slot && slot.kind === 'class' && c.cls === 'gunslinger' ? h('select', { 'aria-label': 'Suits', onchange: (e) => { suit = e.target.value; redraw(); } }, ['', 'Desperado', 'Sniper', 'Drifter'].map((s) => h('option', { value: s, selected: suit === s }, s ? `Suits a ${s}` : 'Any kind'))) : null,
        slot ? h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: all, onchange: (e) => { all = e.target.checked; redraw(); } }), h('span', null, 'Show feats that break the rules')) : null),
      pool.length ? h('ul', { class: 'picks' }, pool.slice(0, 150).map((x) => h('li', { class: x.bad || x.has ? 'bad' : '' }, h('div', { class: 'pick-head' }, h('b', null, x.f.name), h('span', { class: 'dim' }, meta(x.f)), h('button', { type: 'button', class: 'btn sm', onclick: () => { if (slot) c.feats[slot.key] = { id: x.f.id }; else c.extraFeats.push({ id: x.f.id, name: '', note: '' }); save(); closeModal(); } }, 'Take')),
        featText(x.f), x.has ? note({ sev: 'illegal', text: 'This character already has it.' }) : null, x.p.map(note)))) : h('p', { class: 'dim' }, 'Nothing matches.'), pool.length > 150 ? h('p', { class: 'dim' }, `${pool.length - 150} more. Search to narrow the list.`) : null];
    });
  }
  function gearStep() { return gearEditor(ctx, c, save, issues.filter((x) => x.step === 'gear')); }
  function finishStep() {
    const rest = issues.filter((x) => x.step !== 'finish');
    return [h('div', { class: 'grid2' }, h('div', null, text('name', 'Name', { draw: true }), at('name')), text('player', 'Played by')), text('look', 'Looks', { rows: 3 }),
      h('h2', null, 'Grudge'), h('p', null, 'Write down one name. Once per session, when you put that Grudge ahead of the group and it costs them something, gain a Hero Point.'), text('grudge', 'One name', { draw: true }), at('grudge'),
      h('h2', null, 'Left to settle'), rest.length ? [h('p', { class: 'small' }, 'You can play without fixing these. Your GM will see them.'), STEPS.filter((s) => rest.some((x) => x.step === s.id)).map((s) => [h('h3', null, h('a', { href: `#/build/${c.id}/${s.id}` }, s.name)), rest.filter((x) => x.step === s.id).map(note)])] : h('p', null, 'The form is in order.')];
  }
}
export const actText = (a) => a.replace(/^1(?=$|,)/, '1 action').replace(/^([23])(?=$|,)/, '$1 actions').toLowerCase();
export const meta = (f) => [`level ${f.level}`, f.act ? actText(f.act) : null, f.suits ? `suits a ${f.suits}` : null].filter(Boolean).join(', ');
export function featText(f) {
  const ours = f.src === 'Three Red Moons';
  return [f.change ? h('p', { class: 'small change' }, h('b', null, 'In Three Red Moons: '), f.change + '.') : null, brief(f, f.id), f.prereq ? h('p', { class: 'small' }, 'Requires: ' + f.prereq.join('; ')) : null,
    h('p', { class: 'src' }, ours ? 'Three Red Moons' : [`Pathfinder ${f.src}. `, h('a', { href: nethys(f.official || f.name), target: '_blank', rel: 'noopener noreferrer' }, 'Archives of Nethys')])];
}
export function featBlock(f) { return f ? h('details', { 'data-k': 'feat' + f.id }, h('summary', null, f.name, h('span', { class: 'dim' }, ' ' + meta(f))), featText(f)) : null; }
