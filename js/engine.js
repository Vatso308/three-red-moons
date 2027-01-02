// Rules engine: pure functions, no browser code, so the tests can run it in Node.
export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export const ABILITY_NAMES = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
export const SKILLS = {
  acrobatics: 'dex', arcana: 'int', athletics: 'str', crafting: 'int', deception: 'cha', diplomacy: 'cha', intimidation: 'cha', medicine: 'wis',
  nature: 'wis', occultism: 'int', performance: 'cha', religion: 'wis', society: 'int', stealth: 'dex', survival: 'wis', thievery: 'dex',
};
export const RANKS = ['Untrained', 'Trained', 'Expert', 'Master', 'Legendary'];
export const WEAPON_GROUPS = ['axe', 'bow', 'brawling', 'club', 'crossbow', 'dart', 'flail', 'hammer', 'knife', 'pick', 'spear', 'sword'];
const FEAT_LEVELS = { ancestry: [1, 5, 9], class: [1, 2, 4, 6, 8, 10], skill: [2, 4, 6, 8, 10], general: [3, 7] };
const INCREASE_LEVELS = [3, 5, 7, 9];
export const increaseLevels = (R, c) => (R.cls.get(c.cls) || {}).increases || INCREASE_LEVELS;
const featLevels = (R, c) => ({ ...FEAT_LEVELS, skill: (R.cls.get(c.cls) || {}).skillFeats || FEAT_LEVELS.skill });
export const MAX_LEVEL = 10;
const TACTIC_KEYS = [...Array.from({ length: 5 }, (_, i) => `t1-${i}`), 't7-0', 't7-1', ...[1, 2, 4, 6, 8, 10].flatMap((l) => [`class-${l}-0`, `class-${l}-1`])];

export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
export const signed = (n) => (n < 0 ? '–' + -n : '+' + n);
export const skillName = (id) => (id.startsWith('lore:') ? id.slice(5) : cap(id));
export const loreId = (name) => {
  let n = String(name).trim().replace(/\s+/g, ' ');
  if (n && !/ lore$/i.test(n)) n += ' Lore';
  return 'lore:' + n.split(' ').map(cap).join(' ');
};
export const profBonus = (rank) => (rank ? rank * 2 : -2); // proficiency without level
/** Money is stored in cents. */
export function money(cents) {
  const neg = cents < 0, n = Math.abs(Math.round(cents)), d = Math.floor(n / 100);
  return (neg ? '–' : '') + (n && !d ? n + '¢' : '$' + d.toLocaleString('en-US') + (n % 100 ? '.' + String(n % 100).padStart(2, '0') : ''));
}

/** Turn the raw JSON files into lookup tables. */
export function indexRules(raw) {
  const by = (list) => new Map(list.map((x) => [x.id, x]));
  const a = raw.armory;
  return {
    ...raw, version: raw.version.version, changes: raw.version.changes,
    race: by(raw.races.races), heritage: by(raw.races.heritages), illness: by(raw.races.illnesses), background: by(raw.backgrounds), cls: by(raw.classes), feat: by(raw.feats),
    item: new Map([...[['gun', a.guns], ['melee', a.melee], ['bow', a.bows], ['armor', a.armor], ['shield', a.shields], ['round', a.rounds], ['explosive', a.explosives], ['gear', a.gear]]
      .flatMap(([t, l]) => l.map((x) => [t + ':' + x.id, { ...x, t }]))]),
    mod: by(a.mods), fitting: by(a.fittings), plate: by(a.plates), alchemy: by(a.alchemy), work: by(a.workmanship), rune: by(a.runes), wound: by(raw.rules.wounds), scar: by(raw.rules.scars),
  };
}

let counter = 0;
export const newId = () => Date.now().toString(36) + (counter++).toString(36) + Math.random().toString(36).slice(2, 7);

export function blankCharacter(R, { level = 3, gp = null } = {}) {
  level = Math.min(MAX_LEVEL, Math.max(1, Math.round(level) || 1));
  return {
    v: 1, id: newId(), rv: R.version, name: '', player: '', people: '', language: '', faith: '', home: '', look: '', notes: '',
    level, start: { level, money: gp == null ? R.rules.money[level - 1] : Math.max(0, Math.round(gp * 100)) },
    race: '', heritage: '', mark: '', illness: '', brain: '', background: '', cls: '', way: '', animal: '', classSkill: '', group: '', key: '',
    boosts: { race: [], bg: [], b1: [], b5: [], b10: [] }, altBoosts: false, adjust: {},
    trained: [], tactics: {}, mods: {}, formulas: {}, increases: {}, potency: {}, feats: {}, extraFeats: [], items: [], earned: 0, grudge: '',
    play: { hp: null, wounds: [], scars: [], hero: 1, ready: [], spent: 0 },
  };
}

// ---------- shape check for anything that comes from a file or a link
const str = (x, n = 200) => (typeof x === 'string' ? x.slice(0, n) : '');
const num = (x, lo, hi, d = 0) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : d);
const list = (x, n) => (Array.isArray(x) ? x.slice(0, n) : []);
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const pick = (x, keys, f) => { const o = {}; for (const k of keys) if (Object.hasOwn(obj(x), k)) { const v = f(x[k]); if (v !== '' && v != null) o[k] = v; } return o; };
export function sanitize(R, x) {
  if (!x || typeof x !== 'object' || x.v !== 1) throw new Error('This isn’t a Three Red Moons character.');
  const c = blankCharacter(R, { level: num(x.level, 1, MAX_LEVEL, 1) });
  c.id = /^[a-z0-9]{6,40}$/.test(x.id) ? x.id : c.id;
  c.rv = num(x.rv, 1, 1e6, 1);
  for (const k of ['name', 'player', 'people', 'language', 'faith', 'home', 'race', 'heritage', 'mark', 'illness', 'background', 'cls', 'way', 'animal', 'classSkill', 'group', 'key', 'grudge']) c[k] = str(x[k]);
  if (c.way === 'two-gun') c.way = 'drifter'; // its name for a few hours
  c.brain = str(x.brain, 500); if (c.brain && !c.illness) c.illness = 'unformed-brain'; c.look = str(x.look, 4000); c.notes = str(x.notes, 20000);
  c.start = { level: num(obj(x.start).level, 1, MAX_LEVEL, c.level), money: num(obj(x.start).money, 0, 1e9, 0) };
  const ab = (l, n) => list(l, n).filter((a) => ABILITIES.includes(a));
  for (const k of Object.keys(c.boosts)) c.boosts[k] = ab(obj(x.boosts)[k], 12);
  c.altBoosts = x.altBoosts === true;
  c.adjust = pick(x.adjust, ABILITIES, (v) => num(v, -10, 10) || null);
  c.tactics = pick(x.tactics, TACTIC_KEYS, (v) => str(v, 80));
  c.formulas = pick(x.formulas, FORMULA_KEYS, (v) => str(v, 80));
  c.mods = pick(x.mods, MOD_KEYS, (v) => str(v, 80));
  c.trained = list(x.trained, 60).map((s) => str(s, 80)).filter(Boolean);
  c.increases = pick(x.increases, Array.from({ length: MAX_LEVEL }, (_, i) => String(i + 1)), (v) => str(v, 80));
  c.potency = pick(x.potency, ['3', '6', '9'], (v) => str(v, 80));
  for (const [k, v] of Object.entries(obj(x.feats)).slice(0, 60)) if (/^[a-z]+-[a-z0-9-]{1,40}$/.test(k) && v && v.id) c.feats[k] = { id: str(v.id, 80), ...(v.note ? { note: str(v.note, 300) } : {}) };
  c.extraFeats = list(x.extraFeats, 60).filter((f) => f && typeof f === 'object').map((f) => ({ id: str(f.id, 80), name: str(f.name, 120), note: str(f.note, 1000) }));
  c.items = list(x.items, 300).filter((i) => i && typeof i === 'object').map((i) => {
    const o = { uid: /^[a-z0-9]{6,40}$/.test(i.uid) ? i.uid : newId(), ref: str(i.ref, 80), qty: num(i.qty, 0, 99999, 1) };
    if (i.name) o.name = str(i.name, 120);
    if (i.note) o.note = str(i.note, 1000);
    if (Number.isFinite(i.price)) o.price = num(i.price, 0, 1e9);
    if (i.mods) o.mods = list(i.mods, 10).map((m) => str(m, 60));
    if (i.fit) o.fit = list(i.fit, 10).map((m) => str(m, 60));
    if (i.work) o.work = str(i.work, 40);
    if (i.rune) o.rune = str(i.rune, 40);
    if (i.plate) o.plate = str(i.plate, 40);
    if (i.up === true) o.up = true;
    if (i.large === true) o.large = true;
    if (i.inn === true) o.inn = true;
    if (Number.isFinite(i.hp)) o.hp = num(i.hp, 0, 999);
    if (i.found === true) o.found = true;
    if (i.worn === true) o.worn = true;
    if (i.jam === true) o.jam = true;
    if (i.spent === true) o.spent = true;
    if (Number.isFinite(i.loaded)) o.loaded = num(i.loaded, 0, 99);
    if (Number.isFinite(i.shells)) o.shells = num(i.shells, 0, 9);
    return o;
  });
  c.earned = num(x.earned, -1e9, 1e9, 0);
  const p = obj(x.play);
  c.play = {
    hp: Number.isFinite(p.hp) ? num(p.hp, 0, 999) : null, hero: num(p.hero, 0, 3, 1),
    wounds: list(p.wounds, 3).filter((w) => w && typeof w === 'object').map((w, i) => ({ slot: num(w.slot, 0, 2, i), id: str(w.id, 40), days: Number.isFinite(w.days) ? num(w.days, 0, 99) : null })),
    scars: list(p.scars, 20).map((s) => str(s, 40)),
    ...(p.rage === true ? { rage: true } : {}), ...(['crit', 'hit', 'miss'].includes(p.over) ? { over: p.over } : {}), ...(Number.isFinite(p.vials) && p.vials > 0 ? { vials: num(p.vials, 0, 30) } : {}), ...(Object.keys(obj(p.brew)).length ? { brew: Object.fromEntries(Object.entries(p.brew).slice(0, 60).filter(([id, n]) => /^[a-z0-9-]{1,60}$/.test(id) && Number.isFinite(n) && n > 0).map(([id, n]) => [id, num(n, 1, 30)])) } : {}), ...(Number.isFinite(p.conHp) ? { conHp: num(p.conHp, 0, 999) } : {}), spent: num(p.spent, 0, 3, 0),
    ready: [...new Set(list(p.ready, 30).map((s) => str(s, 80)))],
  };
  return c;
}

// ---------- attributes
export function mixedParents(h) { return h && h.mixed ? h.mixed : null; }
export function raceBoostPlan(R, c) {
  const r = R.race.get(c.race); if (!r) return { fixed: [], free: 0, flaws: [] };
  return c.altBoosts ? { fixed: [], free: 2, flaws: [] } : { fixed: r.boosts, free: r.free, flaws: r.flaws };
}
/** The attributes this class and subclass can be built on. */
export const keyOptions = (R, c) => (wayOf(R, c) || {}).key || (R.cls.get(c.cls) || { key: [] }).key;
export function keyAbility(R, c) { const o = keyOptions(R, c); return o.length === 1 ? o[0] : o.includes(c.key) ? c.key : ''; }
export function attributes(R, c, level = c.level) {
  const v = Object.fromEntries(ABILITIES.map((a) => [a, 0]));
  const up = (a) => { if (a in v) v[a] += v[a] >= 4 ? 0.5 : 1; };
  const p = raceBoostPlan(R, c);
  p.fixed.forEach(up); c.boosts.race.forEach(up); p.flaws.forEach((a) => { v[a] -= 1; });
  c.boosts.bg.forEach(up); up(keyAbility(R, c)); c.boosts.b1.forEach(up);
  if (level >= 5) c.boosts.b5.forEach(up);
  if (level >= 10) c.boosts.b10.forEach(up);
  for (const a of ABILITIES) v[a] = Math.floor(v[a]) + (c.adjust[a] || 0);
  return v;
}

// ---------- feats
const wayOf = (R, c) => { const k = R.cls.get(c.cls); return k && (k.ways || []).find((x) => x.id === c.way); };
/** Every feat slot the character has at this level. */
export function featSlots(R, c) {
  const out = [];
  if (!R.cls.get(c.cls) && !c.race) return out;
  for (const [kind, levels] of Object.entries(featLevels(R, c))) for (const l of levels) if (l <= c.level) out.push({ key: `${kind}-${l}`, kind, level: l });
  const h = R.heritage.get(c.heritage);
  if (h && h.fx && h.fx.slot) out.push({ key: `${h.fx.slot}-heritage`, kind: h.fx.slot, level: 1, from: h.name });
  const w = wayOf(R, c);
  if (w && w.fx && w.fx.slot) out.push({ key: `${w.fx.slot}-way`, kind: w.fx.slot, level: 1, from: w.name });
  for (const s of [...out]) {
    const f = R.feat.get((c.feats[s.key] || {}).id);
    if (f && f.fx && f.fx.slot) out.push({ key: `${f.fx.slot}-x-${s.key}`, kind: f.fx.slot, level: f.id === 'advanced-general-training' ? 7 : 1, from: f.name, at: s.level });
  }
  if (c.cls === 'fighter' && c.level >= 9) out.push({ key: 'class-daily', kind: 'class', level: 8, at: 9, from: 'Combat flexibility' });
  const order = { ancestry: 0, class: 1, skill: 2, general: 3 };
  return out.sort((a, b) => (a.at || a.level) - (b.at || b.level) || order[a.kind] - order[b.kind]);
}
/** All feats held: {feat, name, slot, note}. */
export function heldFeats(R, c, level = c.level) {
  const out = [];
  const bg = R.background.get(c.background);
  if (bg) out.push({ id: bg.feat, feat: R.feat.get(bg.feat), from: bg.name, at: 0 });
  const way = wayOf(R, c);
  for (const id of (way && way.feats) || []) out.push({ id, feat: R.feat.get(id), from: way.name, at: 0 });
  for (const s of featSlots(R, c)) {
    const p = c.feats[s.key]; const at = s.at || s.level;
    if (p && at <= level) out.push({ id: p.id, feat: R.feat.get(p.id), slot: s, note: p.note, at });
  }
  for (const f of c.extraFeats) out.push({ id: f.id, feat: R.feat.get(f.id), name: f.name, note: f.note, extra: true, at: 0 });
  return out;
}
export function featTraits(R, c) {
  const r = R.race.get(c.race), h = R.heritage.get(c.heritage);
  const t = new Set(); if (r) t.add(r.id);
  if (h && h.feats) h.feats.forEach((x) => t.add(x));
  if (h && h.id === 'dhampir') t.add('dhampir');
  for (const f of heldFeatsShallow(R, c)) if (f.id === 'adopted-ancestry' && f.note) t.add(f.note.toLowerCase().trim());
  return t;
}
function heldFeatsShallow(R, c) { return Object.values(c.feats).concat(c.extraFeats); }

// ---------- tactics
/** Every place in a commander's folio: {key, at, expert, from}. */
export function tacticSlots(R, c) {
  const k = R.cls.get(c.cls); if (!k || !k.tactics) return [];
  const out = TACTIC_KEYS.slice(0, 5).map((key) => ({ key, at: 1, expert: false, from: 'Tactics' }));
  if (c.level >= 7) out.push(...['t7-0', 't7-1'].map((key) => ({ key, at: 7, expert: true, from: 'Expert tactician' })));
  for (const f of heldFeats(R, c)) if (f.slot && f.feat && f.feat.fx && f.feat.fx.tactics) for (const i of [0, 1]) if (TACTIC_KEYS.includes(`${f.slot.key}-${i}`)) out.push({ key: `${f.slot.key}-${i}`, at: f.at, expert: f.at >= 7, from: f.feat.name });
  return out;
}
/** The tactics a commander knows, and how many can be prepared. The subclass's tactic is always ready and isn't counted. */
export function folio(R, c) {
  const k = R.cls.get(c.cls); if (!k || !k.tactics) return null;
  const way = k.ways.find((w) => w.id === c.way), always = way && k.tactics.find((t) => t.name === way.features[0].name);
  const known = [...new Set(tacticSlots(R, c).map((s) => c.tactics[s.key]))].map((id) => k.tactics.find((t) => t.id === id)).filter((t) => t && t !== always);
  const extra = heldFeats(R, c).reduce((n, f) => n + ((f.feat && f.feat.fx && f.feat.fx.prepare) || 0), 0);
  return { always, known, ready: known.filter((t) => c.play.ready.includes(t.id)).map((t) => t.id), max: (c.level >= 7 ? 4 : 3) + extra, squad: Math.max(0, 2 + attributes(R, c).int) };
}
/** What is wrong with a tactic in this place. */
export function tacticProblems(R, c, t, slot) {
  const out = [], bad = (text) => out.push({ sev: 'illegal', text }), f = folio(R, c);
  if (t.kind === 'expert' && !slot.expert) bad('Expert tactics need level 7.');
  if (f.always === t) bad('Your subclass already gives you this tactic.');
  if (tacticSlots(R, c).some((s) => s.key !== slot.key && c.tactics[s.key] === t.id)) bad('This tactic is already in the folio.');
  return out;
}

// ---------- innovations
const MOD_KEYS = ['suit', 'm1', 'mm', 'm7', 'm9'];
/** The places for an inventor's modifications: {key, at, label, tiers}. */
export function modSlots(R, c) {
  const way = wayOf(R, c); if (!way || !way.mods) return [];
  const many = heldFeats(R, c).find((f) => f.id === 'manifold-modifications');
  return [...(way.mods.some((m) => m.tier === 0) ? [{ key: 'suit', at: 1, label: 'The Suit', tiers: [0] }] : []), { key: 'm1', at: 1, label: 'Initial Modification', tiers: [1] }, ...(many ? [{ key: 'mm', at: many.at || 8, label: 'Manifold Modifications', tiers: [1] }] : []), { key: 'm7', at: 7, label: 'Breakthrough Modification', tiers: [1, 7] }, { key: 'm9', at: 9, label: 'Offensive Boost', tiers: [9] }].filter((s) => s.at <= c.level);
}
/** The modifications in place. */
export const innovations = (R, c) => modSlots(R, c).map((s) => { const m = wayOf(R, c).mods.find((x) => x.id === c.mods[s.key]); return m && { ...m, at: s.at }; }).filter(Boolean);
const gunInnovation = (R, c) => (wayFx(R, c).innovation === 'weapon' ? c.items.find((i) => i.inn && i.qty && (baseItem(R, i) || {}).t === 'gun') : null);
/** What is wrong with a modification in this place. */
export function innovationProblems(R, c, m, slot) {
  const out = [], bad = (text) => out.push({ sev: 'illegal', text }), mine = innovations(R, { ...c, mods: { ...c.mods, [slot.key]: '' } }), gun = baseItem(R, gunInnovation(R, c) || { ref: '' });
  if (m.needs && !mine.some((x) => x.id === m.needs)) bad(`It needs the ${wayOf(R, c).mods.find((x) => x.id === m.needs).name}.`);
  if (mine.some((x) => x.id === m.id)) bad('The innovation already has it.');
  if (m.prof && gun && gun.prof !== m.prof) bad(`It only fits a simple gun, and the ${gun.name} is ${gun.prof}.`);
  if (m.hands && gun && gun.hands !== m.hands) bad(`It only fits a one-handed gun, and the ${gun.name} needs two.`);
  return out;
}
/** Extra damage from Overdrive: 'crit', 'hit' or 'miss'. */
export function overDamage(R, c, how = c.play.over) {
  if (!how || !(R.cls.get(c.cls) || {}).overdrive) return 0;
  const int = Math.max(0, attributes(R, c).int), up = c.level >= 7 ? 2 : c.level >= 3 ? 1 : 0;
  return how === 'crit' ? int + up : how === 'hit' ? Math.floor(int / 2) + up : 1;
}
/** The construct companion's numbers, or null. */
export function construct(R, c) {
  const own = wayFx(R, c).innovation === 'construct', ids = new Set(heldFeats(R, c).map((f) => f.id)); if (!own && !ids.has('prototype-companion')) return null;
  const L = c.level, adv = ids.has('advanced-construct-companion'), inc = adv && ids.has('incredible-construct-companion'), up = (adv ? 1 : 0) + (inc ? 2 : 0), mods = own ? innovations(R, c) : [], m = (id) => mods.some((x) => x.id === id);
  const a = { str: 3 + up, dex: 3 + up, con: 2 + up, int: -4, wis: 1 + up, cha: 0 }, sv = profBonus(adv ? 2 : 1), n = adv ? 2 : 1, boost = mods.find((x) => x.tier === 9), plus = own ? overDamage(R, c) : 0;
  const hit = (name, die, dt, ab, map, flat, o = {}) => ({ name, attack: a[ab] + profBonus(1), map, damage: `${n}d${die}${flat ? ' + ' + flat : ''} ${dt}${boost ? ` + 1d6 ${boost.type}` : ''}`, ...o }), gears = m('marvelous-gears') ? (adv && m('wonder-gears') ? 3 : 2) : m('wonder-gears') ? (adv ? 2 : 1) : adv ? 1 : 0;
  const sk = (ab, r) => a[ab] + profBonus(r), turret = m('turret-configuration');
  return {
    name: own ? 'Your construct' : 'Your companion', rank: inc ? 'Incredible' : adv ? 'Advanced' : 'Prototype', a, hp: 10 + L * (6 + a.con) + (m('durable-construction') ? L : 0), ac: 10 + a.dex + profBonus(1), speed: m('accelerated-mobility') ? 40 : 25,
    saves: { fortitude: a.con + sv, reflex: a.dex + sv, will: a.wis + sv }, perception: a.wis + sv, size: m('increased-size') ? 'Large' : adv ? 'Small, Medium or Large' : 'Small or Medium',
    skills: [['Acrobatics', sk('dex', inc ? 2 : 1)], ['Athletics', sk('str', inc ? 2 : 1)], ...(gears ? [['Intimidation', sk('cha', gears)], ['Stealth', sk('dex', gears)], ['Survival', sk('wis', gears)]] : [])],
    strikes: [hit('Heavy attack', 8, 'B', 'str', [5, 10], a.str + (inc ? 2 : 0) + plus), hit('Quick attack', 6, 'S or P', 'dex', [4, 8], a.str + (inc ? 2 : 0) + plus), ...(m('projectile-launcher') ? [hit('Launcher', 4, 'B or P', 'dex', [5, 10], Math.floor(a.str / 2) + (inc ? 2 : 0) + plus, { range: 30, turret: turret ? ', or 1d6 dice and 60 ft as a turret' : '' })] : [])],
  };
}

// ---------- alchemy
const FORMULA_KEYS = [...Array.from({ length: 8 }, (_, i) => `f1-${i}`), ...Array.from({ length: MAX_LEVEL - 1 }, (_, i) => [`f${i + 2}-0`, `f${i + 2}-1`]).flat()];
/** The places in an alchemist's formula book: {key, at, field}. The first two belong to the research field. */
export function formulaSlots(R, c) {
  if (!(R.cls.get(c.cls) || {}).alchemy) return [];
  return FORMULA_KEYS.map((key) => ({ key, at: +key.slice(1).split('-')[0], field: key === 'f1-0' || key === 'f1-1' ? (wayOf(R, c) || {}).field : '' })).filter((s) => s.at <= c.level);
}
const FIELD = { bomb: 'a bomb', healing: 'a healing medicine', poison: 'a poison', mutagen: 'a mutagen' };
export const suitsField = (x, field) => (field === 'healing' ? x.healing : x.kind === field);
export function formulaProblems(R, c, x, slot) {
  const out = [], bad = (text) => out.push({ sev: 'illegal', text });
  if (x.forms[0].level > slot.at) bad(`It’s a level ${x.forms[0].level} item, learned at level ${slot.at}.`);
  if (slot.field && !suitsField(x, slot.field)) bad(`This formula must be ${FIELD[slot.field]}.`);
  if (formulaSlots(R, c).some((s) => s.key !== slot.key && c.formulas[s.key] === x.id)) bad('This formula is already in the book.');
  return out;
}
/** What an alchemist has to work with: vials, the day's items and the known formulas at their best strength. */
export function alchemy(R, c) {
  const k = R.cls.get(c.cls); if (!k || !k.alchemy) return null;
  const L = c.level, int = Math.max(0, attributes(R, c).int), kind = wayFx(R, c).vial, batch = has(R, c, 'advanced-efficient-alchemy') ? 8 : has(R, c, 'efficient-alchemy') ? 6 : 4;
  const known = [...new Set(formulaSlots(R, c).map((s) => c.formulas[s.key]))].map((id) => R.alchemy.get(id)).filter(Boolean).map((x) => { const form = x.forms.filter((f) => f.level <= L).pop(); return form && { ...x, form, title: form.grade ? `${x.name} (${form.grade.toLowerCase()})` : x.name, made: (c.play.brew || {})[x.id] || 0 }; }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  const dice = (L >= 4 ? 2 : 1) + (kind === 'tonic' && has(R, c, 'stronger-batch') ? 1 : 0), max = 2 + int;
  return { max, left: Math.max(0, max - (c.play.vials || 0)), back: L >= 9 ? 3 : 2, daily: batch + int, made: known.reduce((n, x) => n + x.made, 0), known, kind, dice, splash: blast(R, c, L >= 4 ? 2 : 1) };
}
const blast = (R, c, n) => (n && (wayFx(R, c).vial === 'stick' && c.level >= 5 || has(R, c, 'calculated-splash')) ? Math.max(n, attributes(R, c).int) : n);

// ---------- hunter's tricks
/** The tricks a ranger knows and the points left to spend on them. */
export function tricks(R, c) {
  const k = R.cls.get(c.cls); if (!k || !k.tricks) return null;
  const names = new Set(heldFeats(R, c).filter((f) => f.feat && f.feat.fx && f.feat.fx.trick).map((f) => f.note)), known = k.tricks.filter((t) => names.has(t.name)), max = Math.min(3, known.length);
  return known.length ? { known, max, left: Math.max(0, max - c.play.spent) } : null;
}

// ---------- skills
function autoSkills(R, c, level) {
  const out = []; // [skill, source]
  const bg = R.background.get(c.background), k = R.cls.get(c.cls);
  if (bg) { out.push([bg.skill, bg.name]); out.push(['lore:' + bg.lore, bg.name]); }
  if (k) {
    const way = (k.ways || []).find((w) => w.id === c.way);
    if (way && way.skills) way.skills.forEach((s) => out.push([s, way.name]));
    const opts = k.skillPick || (way && way.skill);
    if (opts) { const s = opts.length === 1 ? opts[0] : c.classSkill; if (s) out.push([s, way && !k.skillPick ? way.name : k.name]); }
  }
  if (k && k.skills) k.skills.forEach((s) => out.push([s, k.name]));
  const h = R.heritage.get(c.heritage);
  if (h && h.fx && h.fx.skills) h.fx.skills.forEach((s) => out.push([s, h.name]));
  for (const f of heldFeats(R, c, level)) {
    if (f.feat && f.feat.fx && f.feat.fx.skills) f.feat.fx.skills.forEach((s) => out.push([s, f.feat.name]));
    if (f.feat && f.feat.fx && f.feat.fx.lore && f.note) out.push([loreId(f.note), f.feat.name]);
  }
  return out;
}
/** How many free skills the character may train, and where the number comes from. */
export function trainedAllowance(R, c, level = c.level) {
  const k = R.cls.get(c.cls); let n = 0; const why = [];
  const add = (x, t) => { if (x) { n += x; why.push(`${x} from ${t}`); } };
  if (k) { add(k.train, k.name); const i = attributes(R, c, level).int; if (i) add(i, 'Intelligence'); }
  const h = R.heritage.get(c.heritage);
  if (h && h.fx && h.fx.train) add(h.fx.train, h.name);
  for (const f of heldFeats(R, c, level)) if (f.feat && f.feat.fx && f.feat.fx.train) add(f.feat.fx.train, f.feat.name);
  const seen = new Set();
  for (const [s, src] of autoSkills(R, c, level)) { if (seen.has(s)) add(1, `${src} (${skillName(s)} was already trained)`); seen.add(s); }
  return { n: Math.max(0, n), why };
}
export function skillRanks(R, c, level = c.level) {
  const r = {}; for (const s of Object.keys(SKILLS)) r[s] = 0;
  const auto = {};
  for (const [s, src] of autoSkills(R, c, level)) { r[s] = Math.max(r[s] || 0, 1); auto[s] = src; }
  for (const s of c.trained) r[s] = Math.max(r[s] || 0, 1);
  const h = R.heritage.get(c.heritage);
  for (const l of increaseLevels(R, c)) { const s = c.increases[l]; if (s && l <= level) r[s] = Math.min(4, (r[s] || 0) + 1); }
  if (h && h.id === 'skilled-human' && level >= 5 && c.trained[0] && r[c.trained[0]] < 2) r[c.trained[0]] = 2;
  for (const f of heldFeats(R, c, level)) if (f.feat && f.feat.id === 'additional-lore' && f.note) {
    const s = loreId(f.note); r[s] = Math.max(r[s] || 0, level >= 7 ? 3 : level >= 3 ? 2 : 1);
  }
  for (const [s, steps] of Object.entries((R.cls.get(c.cls) || {}).skillUps || {})) r[s] = Math.max(r[s] || 0, atLevel(steps, level));
  return { ranks: r, auto };
}
function skillPotency(c, level) {
  const p = {};
  if (level >= 3 && c.potency[3]) p[c.potency[3]] = 1;
  if (level >= 6 && c.potency[6]) p[c.potency[6]] = Math.max(p[c.potency[6]] || 0, 1);
  if (level >= 9 && c.potency[9]) p[c.potency[9]] = (p[c.potency[9]] || 0) + 1;
  return p;
}

// ---------- items
export const baseItem = (R, it) => R.item.get(it.ref);
export const itemName = (R, it) => it.name || (baseItem(R, it) || {}).name || it.ref.split(':').pop().replace(/-/g, ' ') || 'Unnamed item';
/** Price of one, in cents, with everything fitted. `unpriced` means it has no set price. */
export function itemPrice(R, it) {
  const b = baseItem(R, it); let extra = 0;
  for (const m of it.mods || []) extra += (R.mod.get(m) || {}).price || 0;
  for (const f of it.fit || []) extra += (R.fitting.get(f) || {}).price || 0;
  if (it.work) { extra += (R.work.get('fitted') || {}).price || 0; if (it.work === 'masterwork') extra += (R.work.get('masterwork') || {}).price || 0; }
  if (it.plate) extra += (R.plate.get(it.plate) || {}).price || 0;
  if (it.found) return { each: extra, unpriced: false };
  const listed = b && b.price != null ? b.price : null;
  const p = it.price != null ? it.price : listed;
  return { each: (p || 0) + extra, unpriced: p == null, listed };
}
export function wallet(R, c) {
  const spent = c.items.reduce((s, it) => s + itemPrice(R, it).each * it.qty, 0);
  return { spent, budget: c.start.money + c.earned, left: c.start.money + c.earned - spent };
}
export const traitKey = (t) => { const k = t.toLowerCase().replace(/\s*\(.*\)/, '').replace(/ \d+ ?ft| \d+| d\d+/g, '').trim(); return k.startsWith('versatile') ? 'versatile' : k; };
const hasTrait = (w, t) => (w.traits || []).some((x) => traitKey(x) === t);
const DICE = [4, 6, 8, 10, 12];
/** A gun with its mods applied. */
export function gunStats(R, it) {
  const b = baseItem(R, it); if (!b) return null;
  const g = { ...b, traits: [...(b.traits || [])] };
  for (const id of it.mods || []) {
    const m = R.mod.get(id); if (!m) continue; const fx = m.fx || {};
    if (fx.rangeMul) g.range = Math.round(g.range * fx.rangeMul);
    if (fx.range) g.range += fx.range;
    if (fx.dieDown) g.die = DICE[Math.max(0, DICE.indexOf(g.die) - fx.dieDown)];
    if (fx.hands) { g.hands = fx.hands; if (!hasTrait(g, 'concealable')) g.traits.push('Concealable'); }
    if (fx.noScatter) g.traits = g.traits.filter((t) => traitKey(t) !== 'scatter');
    if (id === 'long-barrel') g.traits = g.traits.filter((t) => !['concealable', 'quick draw'].includes(traitKey(t)));
  }
  return g;
}
/** Rounds put in by one reload action. */
export function reloadSize(R, c, it) {
  const g = gunStats(R, it); if (!g) return 0;
  if (c.cls === 'gunslinger' || hasTrait(g, 'fast load')) return g.shots;
  if (hasTrait(g, 'slow load')) return 1;
  return (it.mods || []).includes('speedloader') ? 4 : 2;
}
export function modProblem(R, it, id) {
  const b = baseItem(R, it), m = R.mod.get(id); if (!b || !m) return null;
  if (m.needs === 'twoHanded' && b.hands !== 2) return `${m.name} only fits two-handed guns.`;
  if (m.needs === 'shotgun' && b.kind !== 'shotgun') return `${m.name} only fits shotguns.`;
  if (m.needs === 'revolver' && !b.revolver) return `${m.name} only fits revolvers.`;
  if (m.needs === 'six' && b.shots < 6) return `${m.name} needs a gun that holds six or more shots.`;
  return null;
}

// ---------- the worked-out sheet
const wayFx = (R, c) => (wayOf(R, c) || {}).fx || {};
export const isRaging = (R, c) => !!(c.play.rage && (R.cls.get(c.cls) || {}).rage);
/** Extra damage from Rage: with an oversized weapon, with the beast's own attacks, or with anything else. */
export const rageDamage = (R, c, how) => { const fx = wayFx(R, c); return atLevel(fx[how] || fx.rage || [[1, 2]], c.level); };
const has = (R, c, id) => heldFeats(R, c).some((f) => f.id === id);
export const atLevel = (steps, level) => steps.reduce((r, [l, v]) => (l <= level ? v : r), 0);
/** The shield in hand, with its upgrade counted: {it, name, ac, hard, hp, max, broken, up}. */
export function heldShield(R, c) {
  const it = c.items.find((i) => i.worn && i.qty && (baseItem(R, i) || {}).t === 'shield'); if (!it) return null;
  const b = baseItem(R, it), p = R.plate.get(it.plate) || { hard: 0, hp: 0 }, max = b.hp + p.hp, hp = Math.min(it.hp ?? max, max), broken = hp <= (p.hp ? Math.floor(max / 2) : b.broken);
  return { it, name: itemName(R, it), ac: b.ac, hard: b.hard + p.hard, hp, max, broken, up: !!it.up && !broken, speed: b.speed };
}
const wornArmor = (R, c) => c.items.find((i) => i.worn && (baseItem(R, i) || {}).t === 'armor');
export const potencyBonus = (level) => (level >= 10 ? 2 : level >= 2 ? 1 : 0);
export const damageDice = (level) => (level >= 4 ? 2 : 1);

export function weaponRank(R, c, w) {
  const k = R.cls.get(c.cls); if (!k) return 0;
  const gunLike = w.t === 'gun' || (w.group === 'crossbow' && c.cls === 'gunslinger');
  let r = atLevel((gunLike ? k.weapons.firearm : k.weapons.other)[w.prof] || [[1, 0]], c.level);
  if (k.groupMaster && c.level >= k.groupMaster && !gunLike && c.group && c.group === w.group) r = w.prof === 'advanced' ? Math.max(r, 2) : Math.max(r, 3);
  if (w.t === 'gun' && w.hands === 2) r = Math.max(r, wayFx(R, c).twoHandGuns || 0);
  const extra = heldFeats(R, c).filter((f) => f.id === 'weapon-proficiency').length;
  if (!r && extra) r = 1;
  return r;
}

export function derive(R, c) {
  const L = c.level, k = R.cls.get(c.cls), race = R.race.get(c.race), h = R.heritage.get(c.heritage), a = attributes(R, c);
  const held = heldFeats(R, c), fx = [(h && h.fx) || {}, ...held.map((f) => (f.feat && f.feat.fx) || {})];
  const raging = isRaging(R, c), W = (id) => !raging && c.play.wounds.some((w) => w.id === id) ? 1 : 0; // a raging barbarian doesn't feel Wounds
  const S = (id) => c.play.scars.includes(id) ? 1 : 0;
  const { ranks, auto } = skillRanks(R, c), pot = skillPotency(c, L);

  // armor
  const aIt = wornArmor(R, c), inn = innovations(R, c), hasMod = (id) => inn.some((m) => m.id === id); let ar = aIt ? baseItem(R, aIt) : null;
  const built = ar && ar.own && ar.own === c.way; if (built && hasMod('heavy-construction')) ar = { ...ar, speed: a.str >= 3 ? -5 : -10, text: 'Bulwark: on Reflex saves against damage, you can add +3 instead of your Dexterity' };
  const over = k && k.overdrive ? c.play.over : '', boosters = built ? inn.reduce((s, m) => s + (m.speed ? m.speed[over ? 1 : 0] : 0), 0) : 0, gizmo = (s) => (built && over && inn.some((m) => m.skill === s) ? (L >= 7 ? 2 : 1) : 0);
  const armorUps = held.filter((f) => f.id === 'armor-proficiency').length;
  const armorRanks = { unarmored: 1, light: 0, medium: 0, heavy: 0, ...(k ? k.armor : {}) };
  for (let i = 0; i < armorUps; i++) { const n = ['light', 'medium', 'heavy'].find((x) => !armorRanks[x]); if (n) armorRanks[n] = 1; }
  for (const [n, r] of Object.entries(wayFx(R, c).armor || {})) armorRanks[n] = Math.max(armorRanks[n], r);
  const skin = held.some((f) => f.id === 'animal-skin'); if (skin) armorRanks.unarmored = 2;
  if (held.some((f) => f.id === 'invulnerable-rager')) armorRanks.heavy = Math.max(armorRanks.heavy, 1);
  const hide = skin && raging && !ar;
  const clothes = c.items.find((i) => i.worn && i.work && !['armor', 'shield'].includes((baseItem(R, i) || {}).t));
  const shield = heldShield(R, c);
  const work = (aIt && aIt.work) || (clothes && clothes.work) || '';
  const arRank = armorRanks[ar ? ar.kind : 'unarmored'];
  const strong = !ar || a.str >= ar.str;
  const dex = ar ? Math.min(a.dex, ar.dex) : Math.min(a.dex, hide ? 3 : 5);
  const ac = 10 + dex + profBonus(arRank) + (ar ? ar.ac : 0) + (work ? 1 : 0) + (hide ? 2 : 0) + (shield && shield.up ? shield.ac : 0);
  const check = ar && !strong ? ar.check : 0;
  const noisy = ar && /^Noisy/.test(ar.text || '') ? ar.check : 0;
  const armorSpeed = ar ? Math.min(0, ar.speed + (strong ? 5 : 0) + (ar.kind === 'heavy' ? wayFx(R, c).heavySpeed || 0 : 0)) : 0;
  const saveItem = work === 'masterwork' ? 1 : 0;

  // hit points and speed
  const perLevel = fx.reduce((s, f) => s + (f.hpPerLevel || 0), 0);
  const raceHp = ((h && h.fx && h.fx.ancestryHp) || (race && race.hp) || 0);
  const hp = Math.max(1, raceHp + L * ((k ? k.hp : 0) + a.con + perLevel));
  const baseSpeed = Math.max((race && race.speed) || 0, (h && h.fx && h.fx.speedSet) || 0);
  const speed = Math.max(5, baseSpeed + atLevel((raging && k.rageSpeed) || (k && k.speed) || [], L) + fx.reduce((s, f) => s + (f.speed || 0), 0) + boosters + armorSpeed + (shield ? shield.speed : 0) - 10 * W('bad-leg') - 5 * S('bad-leg'));

  // saves and perception
  const canny = held.filter((f) => f.id === 'canny-acumen').map((f) => f.note);
  const sv = (id, ab, pen) => { let r = k ? atLevel(k.saves[id], L) : 0; if (canny.includes(id)) r = Math.max(r, 2); return { rank: r, total: a[ab] + profBonus(r) + saveItem - pen }; };
  const saves = {
    fortitude: sv('fortitude', 'con', W('cracked-ribs') + S('burned-lungs')), reflex: sv('reflex', 'dex', W('cracked-ribs')), will: sv('will', 'wis', W('head-wound')),
  };
  let pr = k ? atLevel(k.perception, L) : 0; if (canny.includes('perception')) pr = Math.max(pr, 2);
  const perception = { rank: pr, total: a.wis + profBonus(pr) + (L >= 7 ? 1 : 0) - W('head-wound') - S('lost-eye') };

  // skills
  const scarMod = (s) => -S('shaking-hands') * (s === 'thievery' || s === 'medicine') - S('ruined-face') * (s === 'diplomacy') + S('ruined-face') * (s === 'intimidation');
  const skills = Object.keys(ranks).sort((x, y) => (x.startsWith('lore:') - y.startsWith('lore:')) || x.localeCompare(y)).map((s) => {
    const ab = SKILLS[s] || 'int'; const phys = ab === 'str' || ab === 'dex';
    let pen = phys ? check : 0;
    if (s === 'stealth') { if (ar && /Stealth/.test(ar.text) && !noisy) pen = 0; if (noisy) pen = noisy; }
    if (s === 'medicine' && wayFx(R, c).craftMed && a.int + profBonus(ranks.crafting) + (pot.crafting || 0) > a.wis + profBonus(ranks[s]) + (pot[s] || 0)) return { id: s, name: skillName(s), ability: 'int', rank: ranks.crafting, auto: auto.crafting, potency: pot.crafting || 0, penalty: 0, total: a.int + profBonus(ranks.crafting) + (pot.crafting || 0) + scarMod(s) };
    return { id: s, name: skillName(s), ability: ab, rank: ranks[s], auto: auto[s], potency: pot[s] || 0, penalty: pen, total: a[ab] + profBonus(ranks[s]) + (pot[s] || 0) + pen + gizmo(s) + scarMod(s) };
  });

  const key = keyAbility(R, c);
  const dcRank = k ? atLevel(k.dc, L) : 0;
  const vis = { Normal: 0, 'Low-light vision': 1, Darkvision: 2 }; let vi = race ? vis[race.vision] : 0;
  const hv = h && (h.vision || (h.fx && h.fx.vision));
  if (hv === 'dark') vi = 2; else if (hv === 'low') vi = h.id === 'dhampir' && vi === 1 ? 2 : Math.max(vi, 1); else if (hv === 'up') vi = Math.min(2, vi + 1);

  return {
    a, hp, ac, armor: ar, shield, armorRank: arRank, armorRanks, work, speed, saves, perception, skills, ranks, key,
    classDc: 10 + (key ? a[key] : 0) + profBonus(dcRank), dcRank, vision: Object.keys(vis)[vi],
    size: h && h.id === 'compact-skeleton' ? 'Small' : race ? race.size : '', strikes: strikes(R, c, a, W('bad-arm')), wallet: wallet(R, c),
    raging, rageHp: Math.max(0, L + a.con), breath: Math.floor(hp / (W('gut-wound') ? 4 : 2)), slowReload: !!W('torn-hand'),
  };
}

const UNARMED = {
  tengu: { name: 'Beak', die: 6, dt: 'P', traits: ['Finesse'] }, lizardfolk: { name: 'Claw', die: 4, dt: 'S', traits: ['Agile', 'Finesse'] }, ratfolk: { name: 'Jaws', die: 4, dt: 'P', traits: ['Agile', 'Finesse'] },
};
function strikes(R, c, a, armPenalty) {
  const L = c.level, dice = damageDice(L), out = [], inn = innovations(R, c), boost = inn.find((m) => m.tier === 9), over = overDamage(R, c), theGun = gunInnovation(R, c), made = wayFx(R, c).innovation;
  const spec = (r) => (L >= ((R.cls.get(c.cls) || {}).spec || 7) ? (r >= 3 ? 3 : r >= 2 ? 2 : 0) : 0);
  const make = (w, o = {}) => {
    const rank = weaponRank(R, c, { ...w, ...(o.as || {}) }); const melee = o.melee ?? (w.t === 'melee' || w.t === 'unarmed');
    const ab = melee && !o.thrown ? (hasTrait(w, 'finesse') && a.dex > a.str ? 'dex' : 'str') : 'dex';
    const kick = hasTrait(w, 'kickback'); const kickPen = kick && a.str < 2 && !(o.mods || []).includes('weighted-stock') ? 2 : 0;
    const mad = isRaging(R, c) && (melee || (o.thrown && has(R, c, 'raging-thrower'))) ? rageDamage(R, c, o.beast ? 'beast' : o.large ? 'big' : 'rage') : 0;
    const flat = (melee || o.thrown ? (melee && !o.thrown && wayFx(R, c).dexDamage && hasTrait(w, 'finesse') ? Math.max(a.str, a.dex) : a.str) : 0) + (hasTrait(w, 'agile') ? Math.floor(mad / 2) : mad) + (kick ? 1 : 0) + spec(rank) + over;
    const die = o.die || w.die;
    const k = R.cls.get(c.cls), bonus = k && k.bonus, neat = hasTrait(w, 'agile') || hasTrait(w, 'finesse'), fits = bonus && (melee || o.thrown ? neat || (wayFx(R, c).ruffian && die <= (w.prof === 'simple' || w.prof === 'unarmed' ? 8 : 6)) : true);
    const precision = fits ? ` (+${atLevel(bonus.dice, L)}d6 ${bonus.name})` : c.cls === 'gunslinger' && !melee && w.t === 'gun' ? ' + 1d4 precision' : c.cls === 'gunslinger' && w.group === 'crossbow' ? ' + 2 precision' : '';
    const boosted = boost && (made === 'weapon' ? o.inn : made === 'armor' && melee && (w.t === 'unarmed' || o.inn)) ? ` + 1d6 ${boost.type}` : '';
    return {
      uid: o.uid, name: o.name || w.name, rank, ...(fits && bonus.stratagem ? { stratagem: a.int + profBonus(rank) + potencyBonus(L) - armPenalty - kickPen } : {}), attack: a[ab] + profBonus(rank) + potencyBonus(L) - armPenalty - kickPen, damage: `${dice}d${die}${flat ? ' ' + (flat < 0 ? '– ' + -flat : '+ ' + flat) : ''} ${o.dt || w.dt}${boosted}${precision}`,
      map: hasTrait(w, 'agile') ? [4, 8] : [5, 10], range: o.range ?? (melee ? null : w.range), traits: o.traits || w.traits || [], melee,
    };
  };
  for (const it of c.items) {
    const b = baseItem(R, it); if (!b || !['gun', 'melee', 'bow', 'shield'].includes(b.t) || !it.qty) continue;
    const nm = itemName(R, it);
    if (b.t === 'shield') { if (it.worn) out.push(make({ t: 'melee', prof: 'martial', group: 'shield', die: 4, dt: 'B', traits: [] }, { uid: it.uid, name: nm + ', bash' })); continue; }
    if (b.t === 'gun') {
      const g = gunStats(R, it), own = it === theGun;
      if (own) for (const m of inn) { if (m.dieUp && g.prof === 'simple') g.die = Math.min(12, g.die + 2); if (m.range) g.range += m.range; if (m.traits) g.traits = [...g.traits, ...m.traits.filter((t) => !hasTrait(g, traitKey(t)))]; }
      out.push(make(g, { uid: it.uid, name: nm, mods: it.mods, inn: own }));
      const sb = (g.traits || []).find((t) => traitKey(t) === 'shotgun barrel');
      if (sb) { const m = sb.match(/\((\d+) ft, (scatter \d+ ft)\)/); out.push(make({ ...g, die: 8, traits: [cap(m[2])] }, { uid: it.uid, name: nm + ', shotgun barrel', range: +m[1] })); }
      if ((it.mods || []).includes('bayonet')) out.push(make({ t: 'melee', prof: 'simple', group: 'knife', die: has(R, c, 'bayonet-drill') ? 8 : 6, dt: 'P', traits: [] }, { uid: it.uid, name: nm + ', bayonet' }));
    } else if (b.t === 'bow') out.push(make(b, { uid: it.uid, name: nm }));
    else {
      out.push(make(b, { uid: it.uid, name: nm, large: it.large, inn: it.inn }));
      const th = (b.traits || []).find((t) => traitKey(t) === 'thrown');
      if (th) out.push(make(b, { uid: it.uid, name: nm + ', thrown', thrown: true, large: it.large, melee: false, range: +th.match(/\d+/)[0] }));
      if (hasTrait(b, 'built-in pistol')) out.push(make({ ...b, t: 'gun', die: 8, dt: 'P', traits: [] }, { uid: it.uid, name: nm + ', pistol', range: 20, melee: false }));
    }
  }
  const al = alchemy(R, c);
  if (al) {
    const rank = atLevel(R.cls.get(c.cls).bombs, L), bomb = (name, dmg, dt, splash, burn, text) => out.push({ name, rank, attack: a.dex + profBonus(rank) + potencyBonus(L) - armPenalty, map: [5, 10], damage: [dmg && `${dmg} ${dt}`, burn && `${burn} persistent`, splash && `${splash} splash`].filter(Boolean).join(' + ') || 'No damage', range: has(R, c, 'far-lobber') ? 30 : 20, traits: ['Bomb'], melee: false, text });
    const v = `${al.dice}d6`; if (al.kind === 'stick') bomb('Short stick of dynamite', v, 'bludgeoning', al.splash); else if (al.kind === 'tonic') { if (has(R, c, 'thin-it-out')) bomb('Viscous tonic, thinned', v, 'poison', al.splash); } else bomb('Acid vial', v, 'acid', al.splash);
    for (const x of al.known) if (x.kind === 'bomb' && x.made) bomb(`${x.title}, ×${x.made}`, x.form.dmg, x.form.dt, blast(R, c, x.form.splash), x.form.burn, x.form.text);
  }
  const fist = (w) => out.push(make({ t: 'unarmed', prof: 'unarmed', group: 'brawling', ...w }));
  if (UNARMED[c.race]) fist(UNARMED[c.race]);
  if (c.heritage === 'razortooth-goblin') fist({ name: 'Jaws', die: 6, dt: 'P', traits: ['Finesse'] });
  if (c.heritage === 'moonborn' && c.mark === 'teeth') fist({ name: 'Second row of teeth', die: 6, dt: 'P', traits: [] });
  const beast = isRaging(R, c) && ((wayOf(R, c) || {}).animals || []).find((x) => x.id === c.animal);
  for (const x of beast ? beast.attacks : []) out.unshift(make({ t: 'unarmed', prof: 'unarmed', group: 'brawling', ...x, die: L >= 7 ? Math.min(12, x.die + 2) : x.die }, { beast: true }));
  const hard = wayFx(R, c).fist;
  fist({ name: 'Fist', die: hard || 4, dt: 'B', traits: ['Agile', 'Finesse', ...(hard ? [] : ['Nonlethal'])] });
  return out;
}

// ---------- prerequisites: 'ok', 'fail' or 'ask' (the site can't tell)
const RANK_WORDS = { trained: 1, expert: 2, master: 3, legendary: 4 };
export function checkPrereq(R, c, text, level, heldIds) {
  const t = text.trim().replace(/’/g, "'"); const low = t.toLowerCase();
  let m = low.match(/^(trained|expert|master|legendary) (?:in|at) (.+)$/);
  if (m) {
    const need = RANK_WORDS[m[1]], { ranks } = skillRanks(R, c, level);
    if (m[2] === 'perception') { const k = R.cls.get(c.cls); return k && atLevel(k.perception, level) >= need ? 'ok' : 'fail'; }
    if ((m[2].match(/^(fortitude|reflex|will) saves?$/))) { const k = R.cls.get(c.cls); return k && atLevel(k.saves[m[2].split(' ')[0]], level) >= need ? 'ok' : 'fail'; }
    if (/at least one skill/.test(m[2])) return Object.values(ranks).some((r) => r >= need) ? 'ok' : 'fail';
    if (m[2] === 'medicine' && wayFx(R, c).craftMed && (ranks.crafting || 0) >= need) return 'ok';
    if (/recall knowledge/.test(m[2])) return Object.entries(ranks).some(([s, r]) => r >= need && (s.startsWith('lore:') || ['arcana', 'crafting', 'medicine', 'nature', 'occultism', 'religion', 'society'].includes(s))) ? 'ok' : 'fail';
    if (m[2] === 'lore') return Object.entries(ranks).some(([s, r]) => r >= need && s.startsWith('lore:')) ? 'ok' : 'fail';
    const sv = m[2].match(/^(fortitude|reflex|will)( saves?)?$/); if (sv) { const k = R.cls.get(c.cls); return k && atLevel(k.saves[sv[1]], level) >= need ? 'ok' : 'fail'; }
    if (/medium armor/.test(m[2])) { const k = R.cls.get(c.cls); return (ranks.acrobatics || 0) >= need && k && k.armor.medium ? 'ok' : 'fail'; }
    const all = / and /.test(m[2]);
    const names = m[2].replace(/^either /, '').split(/, or |, and | or | and |, /).map((s) => s.trim()).filter(Boolean);
    const got = names.map((n) => { const id = SKILLS[n] ? n : Object.keys(ranks).find((s) => s.toLowerCase() === 'lore:' + n); return SKILLS[n] || / lore$/.test(n) ? (ranks[id] || 0) >= need : null; });
    if (got.includes(null)) return 'ask';
    return (all ? got.every(Boolean) : got.some(Boolean)) ? 'ok' : 'fail';
  }
  m = low.match(/^(strength|dexterity|constitution|intelligence|wisdom|charisma) \+(\d)$/);
  if (m) return attributes(R, c, level)[m[1].slice(0, 3)] >= +m[2] ? 'ok' : 'fail';
  m = low.match(/^way of the (\w+)$/);
  if (m) return ({ pistolero: 'desperado' }[m[1]] || m[1]) === c.way ? 'ok' : 'fail';
  if (low === 'low-light vision') return derive(R, c).vision !== 'Normal' ? 'ok' : 'fail';
  if (low === 'darkvision') return derive(R, c).vision === 'Darkvision' ? 'ok' : 'fail';
  if (low === 'bravery') return c.cls === 'fighter' && level >= 3 ? 'ok' : 'fail';
  if (low === 'reactive strike') return c.cls === 'fighter' || heldIds.has('reactive-strike') ? 'ok' : 'fail';
  if (low === 'shield block') return R.cls.get(c.cls)?.features.some((f) => f.name === 'Shield Block') || heldIds.has('shield-block') ? 'ok' : 'fail';
  if (low === 'drilled reactions') return c.cls === 'commander' ? 'ok' : 'fail';
  if (/spellcasting class feature|focus pool|cast 3rd rank/.test(low)) return 'fail';
  const names = [...R.heritage.values()].find((h) => h.name.toLowerCase() === low.replace(/ heritage$/, ''));
  if (names) return c.heritage === names.id ? 'ok' : 'fail';
  const feats = t.split(/ or /).map((n) => [...R.feat.values()].find((f) => (f.name.toLowerCase() === n.toLowerCase().replace(/ dedication$/, '')) || (f.official || '').toLowerCase() === n.toLowerCase()));
  if (feats.every(Boolean)) return feats.some((f) => heldIds.has(f.id)) ? 'ok' : 'fail';
  if (/change your additional damage from rage/.test(low)) return wayFx(R, c).rageType ? 'ok' : 'fail';
  const way = wayOf(R, c), official = ((way && way.official) || '').toLowerCase();
  if ((m = low.match(/^(.+) (racket|methodology)$/))) return m[1].split(' or ').some((x) => official === `${x} ${m[2]}`) ? 'ok' : 'fail';
  if (low === 'ruffian rogue') return official === 'ruffian racket' ? 'ok' : 'fail';
  if ((m = low.match(/^sneak attack(?: (\d)d6)?$/))) return c.cls === 'rogue' && level >= (+m[1] > 1 ? 5 : 1) ? 'ok' : 'fail';
  if (low === 'debilitating strike') return c.cls === 'rogue' && level >= 9 ? 'ok' : 'fail';
  if (low === 'strategic strike') return c.cls === 'investigator' ? 'ok' : 'fail';
  if (low === 'armor, construct, or weapon innovation') return wayFx(R, c).innovation ? 'ok' : 'fail';
  if ((m = low.match(/^(armor|weapon|construct) innovation$/))) return wayFx(R, c).innovation === m[1] ? 'ok' : 'fail';
  if (low === 'construct companion') return wayFx(R, c).innovation === 'construct' || heldIds.has('prototype-companion') ? 'ok' : 'fail';
  if (['overdrive', 'initial modification', 'expert overdrive', 'offensive boost'].includes(low)) return c.cls === 'inventor' && level >= ({ 'expert overdrive': 3, 'offensive boost': 9 }[low] || 1) ? 'ok' : 'fail';
  if (low === 'advanced alchemy' || low === 'powerful alchemy') return c.cls === 'alchemist' && level >= (low[0] === 'p' ? 5 : 1) ? 'ok' : 'fail';
  if (/^\w+ instinct$/.test(low)) { const w = wayOf(R, c); return w && [w.official, w.name].some((x) => x && x.toLowerCase() === low) ? 'ok' : 'fail'; }
  if (low === 'weapon specialization') return c.cls && level >= 7 ? 'ok' : 'fail';
  if (low === 'an animal companion') return heldIds.has('animal-companion') ? 'ok' : 'fail';
  if (low === 'scent') return heldIds.has('acute-scent') ? 'ok' : 'fail';
  if (/^(untamed|animal) order$/.test(low)) return 'fail';
  if (/ or /.test(low)) { const r = t.split(/ or /).map((x) => checkPrereq(R, c, x, level, heldIds)); return ['ok', 'ask'].find((x) => r.includes(x)) || 'fail'; }
  return 'ask';
}
/** Everything wrong with taking this feat in this slot. */
export function featProblems(R, c, f, slot) {
  const out = [], at = slot.at || slot.level;
  const add = (sev, text) => out.push({ sev, text });
  if (f.retired) add('illegal', 'It’s no longer in the rules.');
  if (f.level > slot.level) add('illegal', `It’s a level ${f.level} feat in a level ${slot.level} slot.`);
  if (slot.kind === 'ancestry') {
    const t = featTraits(R, c);
    if (f.kind !== 'ancestry') add('illegal', 'This slot takes an ancestry feat.');
    else if (!f.traits.some((x) => t.has(x))) add('illegal', `It belongs to another race (${f.traits.map(cap).join(', ')}).`);
  } else if (slot.kind === 'class') {
    if (f.kind !== 'class') add('illegal', 'This slot takes a class feat.');
    else if (!f.cls.includes(c.cls)) add('illegal', `It belongs to another class (${f.cls.map(cap).join(', ')}).`);
  } else if (slot.kind === 'skill') { if (f.kind !== 'skill') add('illegal', 'This slot takes a skill feat.'); }
  const kl = R.cls.get(c.cls);
  if (slot.kind === 'skill' && f.kind === 'skill' && kl && kl.lessons && slot.level % 2) {
    const own = ((wayOf(R, c) || {}).skill || []), named = Object.keys(SKILLS).filter((s) => (f.prereq || []).some((p) => p.toLowerCase().includes(s)));
    if (named.length && !named.some((s) => ['int', 'wis', 'cha'].includes(SKILLS[s]) || own.includes(s))) add('illegal', 'A skill feat from an odd level must use Intelligence, Wisdom or Charisma.');
  }
  if (slot.kind === 'general' && f.kind !== 'general' && f.kind !== 'skill') add('illegal', 'This slot takes a general or skill feat.');
  if (f.id === 'shield-block' && R.cls.get(c.cls)?.features.some((x) => x.name === 'Shield Block')) add('illegal', 'This character’s class already gives it.');
  const ids = new Set(heldFeats(R, c, at).filter((x) => !(x.slot && x.slot.key === slot.key)).map((x) => x.id));
  for (const p of f.prereq || []) {
    const r = checkPrereq(R, c, p, at, ids);
    if (r === 'fail') add('illegal', `It requires: ${p}.`);
    else if (r === 'ask') add('ask', `It requires something the site can’t check: ${p}.`);
  }
  return out;
}
/** Rules text without its bold marks. */
export const plain = (t) => t.replace(/\*\*/g, '');
export const REPEATABLE = /multiple times|select this feat (?:more than once|again)|more than once/i;

// ---------- the full list of warnings
/** Returns [{key, sev:'illegal'|'ask', step, at, text, todo}]. `todo` marks a choice that is only missing. `key` changes when the choice changes, so an accepted warning comes back. */
export function validate(R, c) {
  const out = [];
  const add = (sev, step, at, val, text, todo = val === '') => out.push({ key: `${at}=${val}`, sev, step, at, text, ...(todo ? { todo } : {}) });
  const bad = (...x) => add('illegal', ...x), ask = (...x) => add('ask', ...x);
  const race = R.race.get(c.race), h = R.heritage.get(c.heritage), k = R.cls.get(c.cls), bg = R.background.get(c.background), L = c.level;
  const gone = (step, at, id) => bad(step, at, 'gone:' + id, `“${id.replace(/^\w+:/, '').replace(/-/g, ' ')}” isn’t in the current rules.`);

  // 1 race
  if (!c.race) bad('race', 'race', '', 'No race chosen.'); else if (!race) gone('race', 'race', c.race);
  else if (race.rarity !== 'common') ask('race', 'race', c.race, `${race.name} is ${race.rarity === 'rare' ? 'a rare' : 'an uncommon'} race.`);
  if (!c.heritage) bad('race', 'heritage', '', 'No heritage chosen.'); else if (!h) gone('race', 'heritage', c.heritage);
  else {
    if (h.race && h.race !== c.race) bad('race', 'heritage', c.race + h.id, `${h.name} is a heritage of another race.`);
    if (h.mixed && !h.mixed.includes(c.race)) bad('race', 'heritage', c.race + h.id, `${h.name} needs a human or ${h.mixed[1]} parent.`);
    if (h.rarity) ask('race', 'heritage', h.id, `${h.name} is an uncommon heritage.`);
    if (h.marks && !h.marks.some((m) => m.id === c.mark)) bad('race', 'mark', c.mark, 'Moonborn characters have one mark.');
    if (h.mixed && !R.illness.get(c.illness)) bad('race', 'illness', c.illness, 'Mixed characters roll or choose an illness from birth.');
  }
  if (c.illness && !(h && h.mixed)) bad('race', 'illness', c.illness + c.heritage, 'Only characters of mixed parentage have an illness from birth.');
  if (c.illness === 'unformed-brain' && !c.brain) bad('race', 'brain', '', 'Write down what they can’t do.');
  if (c.illness === 'unformed-brain' && c.brain) ask('race', 'brain', c.brain, `Part of the brain never formed. They can’t: ${c.brain}`);

  // 2 background
  if (!c.background) bad('background', 'background', '', 'No background chosen.'); else if (!bg) gone('background', 'background', c.background);

  // 3 class
  if (!c.cls) bad('class', 'class', '', 'No class chosen.'); else if (!k) gone('class', 'class', c.cls);
  else {
    const w0 = k.ways && k.ways.find((w) => w.id === c.way);
    if (k.ways && !w0) bad('class', 'way', c.way, `Choose what kind of ${k.name.toLowerCase()} this is.`);
    if (w0 && w0.ask) ask('class', 'way', w0.id, w0.ask);
    if (w0 && w0.animals && !w0.animals.some((x) => x.id === c.animal)) bad('class', 'animal', c.animal, 'Choose the animal.');
    const ko = keyOptions(R, c); if (ko.length > 1 && !ko.includes(c.key)) bad('class', 'key', c.key, `Choose ${ko.map((x) => ABILITY_NAMES[x]).join(' or ')} as the key attribute.`);
    const way = (k.ways || []).find((w) => w.id === c.way), opts = k.skillPick || (way && way.skill) || [];
    if (opts.length > 1 && !opts.includes(c.classSkill)) bad('class', 'classSkill', c.classSkill, `Choose ${opts.map(cap).join(' or ')} as the class skill.`);
    if (k.groupMaster && L >= k.groupMaster && !WEAPON_GROUPS.includes(c.group)) bad('class', 'group', c.group, 'Choose a weapon group to master.');
  }

  // 4 attributes
  const set = (key, arr, n, label, test) => {
    const v = arr.join();
    if (arr.length !== n) bad('attributes', key, v, `${label}: ${arr.length} chosen, and the rules give ${n}.`, arr.length < n);
    if (new Set(arr).size !== arr.length) bad('attributes', key + '-dup', v, `${label}: the same attribute is boosted twice.`);
    if (test) test(v);
  };
  if (race) {
    const p = raceBoostPlan(R, c);
    set('boost-race', c.boosts.race, p.free, `${race.name} boosts`, (v) => { const d = c.boosts.race.filter((x) => p.fixed.includes(x)); if (d.length) bad('attributes', 'boost-race-fixed', v, `${race.name} already boosts ${ABILITY_NAMES[d[0]]}, so the free boost must go elsewhere.`); });
  }
  if (bg) set('boost-bg', c.boosts.bg, 2, 'Background boosts', (v) => { if (c.boosts.bg.length && !c.boosts.bg.some((x) => bg.boost.includes(x))) bad('attributes', 'boost-bg-pair', v, `${bg.name}: one of the two boosts must be ${bg.boost.map((x) => ABILITY_NAMES[x]).join(' or ')}.`); });
  set('boost-1', c.boosts.b1, 4, 'Free boosts at level 1');
  if (L >= 5) set('boost-5', c.boosts.b5, 4, 'Boosts at level 5');
  if (L >= 10) set('boost-10', c.boosts.b10, 4, 'Boosts at level 10');
  for (const [x, n] of Object.entries(c.adjust)) bad('attributes', 'adjust-' + x, n, `${ABILITY_NAMES[x]} was changed by hand (${signed(n)}).`);

  // 5 skills
  const allow = trainedAllowance(R, c);
  if (k && c.trained.length !== allow.n) bad('skills', 'trained', c.trained.join() + allow.n, `${c.trained.length} free skill${c.trained.length === 1 ? '' : 's'} trained, and the rules give ${allow.n}.`, c.trained.length < allow.n);
  const { auto } = skillRanks(R, c);
  c.trained.forEach((s, i) => {
    if (auto[s]) bad('skills', 'trained-' + s, 'auto', `${skillName(s)} is already trained through ${auto[s]}.`);
    else if (c.trained.indexOf(s) !== i) bad('skills', 'trained-dup-' + s, i, `${skillName(s)} is trained twice.`);
  });
  for (const l of increaseLevels(R, c)) if (l <= L) {
    const s = c.increases[l]; if (!s) { bad('skills', 'inc-' + l, '', `The level ${l} skill increase hasn’t been used.`); continue; }
    const r = skillRanks(R, c, l).ranks[s] || 0;
    if (r >= 3 && l < 7) bad('skills', 'inc-' + l, s, `${skillName(s)} can’t reach master before level 7.`);
    if (r >= 4) bad('skills', 'inc-' + l, s, `${skillName(s)} can’t reach legendary before level 15.`);
  }
  if (L >= 3 && !c.potency[3]) bad('skills', 'pot-3', '', 'Choose the skill that gains the +1 bonus at level 3.');
  if (L >= 6) { if (!c.potency[6]) bad('skills', 'pot-6', '', 'Choose the second skill that gains a +1 bonus at level 6.'); else if (c.potency[6] === c.potency[3]) bad('skills', 'pot-6', c.potency[6], 'The level 6 skill bonus must go to a different skill.'); }
  if (L >= 9) { if (!c.potency[9]) bad('skills', 'pot-9', '', 'Choose which skill bonus rises to +2 at level 9.'); else if (![c.potency[3], c.potency[6]].includes(c.potency[9])) bad('skills', 'pot-9', c.potency[9], 'The level 9 bonus must raise one of the two skills that already have +1.'); }

  // 6 feats
  const slots = featSlots(R, c), seen = new Map();
  for (const f of heldFeats(R, c)) if (f.at === 0 && !f.extra) seen.set(f.id, f.from);
  const learned = new Set();
  for (const s of slots) {
    const p = c.feats[s.key], label = slotLabel(s);
    if (!p) { bad('feats', s.key, '', `${label}: no feat chosen.`); continue; }
    const f = R.feat.get(p.id); if (!f) { gone('feats', s.key, p.id); continue; }
    for (const x of featProblems(R, c, f, s)) add(x.sev, 'feats', s.key, f.id + ':' + x.text, `${f.name} (${label}): ${x.text}`);
    if (seen.has(f.id) && !REPEATABLE.test(f.text)) bad('feats', s.key, f.id + ':dup', `${f.name} (${label}): this character already has it.`);
    if (f.fx && f.fx.choose && !f.fx.choose.includes(p.note)) bad('feats', s.key, f.id + ':choose', `${f.name}: choose ${f.fx.choose.map(cap).join(', ')}.`, !p.note);
    if (f.fx && f.fx.trick && p.note) { if (learned.has(p.note)) bad('feats', s.key, f.id + ':twice', `${f.name} (${label}): ${p.note} is already known.`); learned.add(p.note); }
    seen.set(f.id, label);
  }
  for (const f of c.extraFeats) { const n = f.name || (R.feat.get(f.id) || {}).name || f.id; bad('feats', 'extra', n + f.note, `${n}: an extra feat, outside the normal slots.`); }
  const valid = new Set(slots.map((s) => s.key));
  for (const key of Object.keys(c.feats)) if (!valid.has(key) && !futureSlot(R, c, key)) bad('feats', key, 'lost', `${(R.feat.get(c.feats[key].id) || {}).name || c.feats[key].id}: this character no longer has the slot it was in.`);

  for (const s of tacticSlots(R, c)) {
    const id = c.tactics[s.key], t = id && k.tactics.find((x) => x.id === id), at = 'tactic-' + s.key;
    if (!id) bad('feats', at, '', `${s.from}: a tactic hasn’t been chosen.`); else if (!t) gone('feats', at, id);
    else for (const x of tacticProblems(R, c, t, s)) bad('feats', at, id + x.text, `${t.name}: ${x.text}`);
  }
  const fo = folio(R, c); if (fo && fo.ready.length > fo.max) bad('feats', 'ready', fo.ready.join(), `${fo.ready.length} tactics prepared, and the rules give ${fo.max}.`);

  for (const s of modSlots(R, c)) {
    const id = c.mods[s.key], m = id && wayOf(R, c).mods.find((x) => x.id === id), at = 'imod-' + s.key;
    if (!id) bad('feats', at, '', `${s.label}: nothing chosen.`); else if (!m) gone('feats', at, id);
    else { if (!s.tiers.includes(m.tier)) bad('feats', at, id + 'tier', `${m.name} doesn’t fit this choice.`); for (const x of innovationProblems(R, c, m, s)) bad('feats', at, id + x.text, `${m.name}: ${x.text}`); }
  }

  for (const s of formulaSlots(R, c)) {
    const id = c.formulas[s.key], x = id && R.alchemy.get(id), at = 'formula-' + s.key;
    if (!id) bad('feats', at, '', `Formula book, level ${s.at}: a formula hasn’t been chosen.`); else if (!x) gone('feats', at, id);
    else for (const q of formulaProblems(R, c, x, s)) bad('feats', at, id + q.text, `${x.name}: ${q.text}`);
  }

  // 7 gear
  const makes = wayFx(R, c).innovation, marked = c.items.filter((i) => i.inn && i.qty);
  if (makes === 'weapon' && !gunInnovation(R, c)) bad('gear', 'innovation', '', 'No gun is marked as the innovation.');
  if (makes && marked.length > 1) bad('gear', 'innovation', marked.length, 'More than one weapon is marked for the innovation.');
  const w = wallet(R, c);
  if (w.left < 0) bad('gear', 'money', w.left, `Spent ${money(w.spent)} with only ${money(w.budget)} to spend.`);
  if (c.earned > 0) ask('gear', 'earned', c.earned, `${money(c.earned)} was added to the purse since the character was made.`);
  const worn = c.items.filter((i) => i.worn && (baseItem(R, i) || {}).t === 'armor');
  if (worn.length > 1) bad('gear', 'worn', worn.length, 'Wearing more than one suit of armor.');
  const kit = new Set([...((wayOf(R, c) || {}).kit || []), ...innovations(R, c).map((m) => m.gives).filter(Boolean)]), mine = gunInnovation(R, c), big = wayFx(R, c).big && c.items.find((i) => i.large && i.found && i.qty === 1 && itemPrice(R, { ...i, found: false }).listed <= 900); // what the subclass hands out
  if (c.items.filter((i) => i.worn && (baseItem(R, i) || {}).t === 'shield').length > 1) bad('gear', 'shields', 2, 'Holding more than one shield.');
  let named = 0;
  for (const it of c.items) {
    const b = baseItem(R, it), n = itemName(R, it), at = 'item-' + it.uid;
    if (it.ref && !b) { gone('gear', at, it.ref); continue; }
    if (!b) { ask('gear', at, n + it.price, `${n}: an item that isn’t in the rules${it.note ? ` (${it.note})` : ''}.`); continue; }
    if (b.ask) ask('gear', at, b.id, `${n} is ${b.t === 'armor' ? 'rare' : 'exotic'}, and no shop sells it.`);
    if (b.level > L) ask('gear', at, 'level', `${n} is a level ${b.level} item.`);
    if (it.large && !wayFx(R, c).big) bad('gear', at, 'large', `${n} is built for someone larger, and only a Gentle Giant can use it.`);
    if (b.own && b.own !== c.way) bad('gear', at, 'own', `${n} only works for the inventor who built it.`);
    if (it === mine && b.ask) bad('gear', at, 'exotic', `${n} is exotic, so it can’t be the innovation.`);
    if (it.found && it !== big && it !== mine && !(kit.has(it.ref) && it.qty === 1)) ask('gear', at, 'found', `${n} is marked as found, so it cost nothing.`);
    const pr = itemPrice(R, it);
    if (it.price != null && pr.listed != null && it.price !== pr.listed && !it.found) ask('gear', at, 'price' + it.price, `${n}: paid ${money(it.price)}, and the price list says ${money(pr.listed)}.`);
    const mods = it.mods || []; const used = mods.reduce((s, m) => s + (m === 'bayonet' && has(R, c, 'bayonet-drill') ? 0 : ((R.mod.get(m) || {}).fx || {}).slots || 1), 0);
    if (used > 2 && !(used === 3 && b.t === 'gun' && has(R, c, 'room-for-one-more') && it === c.items.find((i) => (baseItem(R, i) || {}).t === 'gun' && (i.mods || []).length === 3))) bad('gear', at, 'mods' + mods.join(), `${n} has more mods than its two slots can hold.`);
    for (const m of mods) { const mo = R.mod.get(m); if (!mo) { gone('gear', at, m); continue; } const p = modProblem(R, it, m); if (p) bad('gear', at, 'mod' + m, `${n}: ${p}`); if (mo.level > L) ask('gear', at, 'modlevel' + m, `${n}: ${mo.name} is a level ${mo.level} mod.`); }
    const fit = it.fit || []; if (fit.length > 2) bad('gear', at, 'fit' + fit.join(), `${n} has more than two fittings.`);
    for (const x of fit) { const fo = R.fitting.get(x); if (!fo) gone('gear', at, x); else if (fo.level > L) ask('gear', at, 'fitlevel' + x, `${n}: ${fo.name} is a level ${fo.level} fitting.`); }
    if (it.work) { const wo = R.work.get(it.work); if (!wo) gone('gear', at, it.work); else if (wo.level > L) ask('gear', at, 'work' + it.work, `${n}: ${wo.name} workmanship is level ${wo.level}.`); }
    if (it.plate) { const pl = R.plate.get(it.plate); if (!pl) gone('gear', at, it.plate); else if (pl.level > L) ask('gear', at, 'plate' + it.plate, `${n}: ${pl.name} is a level ${pl.level} upgrade.`); }
    if (it.rune) ask('gear', at, 'rune' + it.rune, `${n} carries the ${(R.rune.get(it.rune) || { name: it.rune }).name} rune, which no shop sells.`);
    if (b.t === 'armor' && it.worn && k) { const d = derive(R, c); if (!d.armorRank) bad('gear', at, 'untrained', `${n}: a ${k.name.toLowerCase()} isn’t trained in ${b.kind} armor.`); }
    if (b.t === 'round' && b.id === 'named') named += it.qty;
  }
  if (named > 1) bad('gear', 'named', named, 'Only one named round at a time.');

  // 8 grudge
  if (!c.grudge.trim()) bad('finish', 'grudge', '', 'No Grudge written down.');
  if (!c.name.trim()) bad('finish', 'name', '', 'No name written down.');
  return out;
}
const futureSlot = (R, c, key) => { const m = key.match(/^(\w+)-(\d+)$/); return !!m && (featLevels(R, c)[m[1]] || []).includes(+m[2]) && +m[2] > c.level; };
export const KIND_NAMES = { ancestry: 'Ancestry feat', class: 'Class feat', skill: 'Skill feat', general: 'General feat' };
export function slotLabel(s) { return `${KIND_NAMES[s.kind]}, ${s.from ? 'from ' + s.from : 'level ' + s.level}`; }

/** Choices touched by rules changes made after this character was built. */
export function rulesChanges(R, c) {
  const newer = R.changes.filter((x) => x.version > c.rv); if (!newer.length) return null;
  const mine = new Set([c.race, c.heritage, c.background, c.cls, c.way, ...heldFeats(R, c).map((f) => f.id), ...c.items.flatMap((i) => [i.ref.split(':').pop(), ...(i.mods || []), ...(i.fit || [])])].filter(Boolean));
  return { notes: newer.map((x) => x.note), hit: [...new Set(newer.flatMap((x) => x.ids))].filter((id) => mine.has(id)) };
}

// ---------- links and files
const b64 = { enc: (u8) => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, dec: (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (ch) => ch.charCodeAt(0)) };
async function pipe(u8, stream) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer()); }
function slim(x) {
  if (Array.isArray(x)) return x.map(slim);
  if (x && typeof x === 'object') { const o = {}; for (const [k, v] of Object.entries(x)) { const s = slim(v); if (s === '' || s == null || s === false || (Array.isArray(s) && !s.length) || (typeof s === 'object' && !Array.isArray(s) && !Object.keys(s).length)) continue; o[k] = s; } return o; }
  return x;
}
export async function encodeCharacter(c) { return b64.enc(await pipe(new TextEncoder().encode(JSON.stringify(slim(c))), new CompressionStream('deflate-raw'))); }
export async function decodeCharacter(R, s) {
  if (s.length > 200000) throw new Error('This link is too long to be a character.');
  let raw; try { raw = new TextDecoder().decode(await pipe(b64.dec(s), new DecompressionStream('deflate-raw'))); } catch { throw new Error('This link is cut off or damaged. Ask for a new one, or for the .json file.'); }
  return sanitize(R, JSON.parse(raw));
}
