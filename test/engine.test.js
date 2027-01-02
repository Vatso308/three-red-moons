// Each expected number below was worked out by hand from the rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../js/engine.js';
const load = (f) => JSON.parse(readFileSync(new URL(`../data/${f}.json`, import.meta.url)));
const R = E.indexRules(Object.fromEntries(['version', 'races', 'backgrounds', 'classes', 'feats', 'armory', 'rules'].map((f) => [f, load(f)])));
const item = (ref, o = {}) => ({ uid: E.newId(), ref, qty: 1, ...o });
const ill = (c) => E.validate(R, c).filter((x) => x.sev === 'illegal').map((x) => x.text);

function fighter() {
  const c = E.blankCharacter(R, { level: 3 });
  Object.assign(c, { name: 'Ned', grudge: 'The sergeant', race: 'human', heritage: 'versatile-human', background: 'railway-hand', cls: 'fighter', way: 'ironclad', key: 'str', classSkill: 'acrobatics' });
  c.boosts = { race: ['str', 'con'], bg: ['str', 'con'], b1: ['str', 'con', 'dex', 'wis'], b5: [], b10: [] };
  c.trained = ['intimidation', 'medicine', 'survival']; c.increases = { 3: 'athletics' }; c.potency = { 3: 'athletics' };
  c.feats = { 'general-heritage': { id: 'toughness' }, 'ancestry-1': { id: 'cooperative-nature' }, 'class-1': { id: 'sudden-charge' }, 'class-2': { id: 'drag-them-out' }, 'skill-2': { id: 'battle-medicine' }, 'general-3': { id: 'fleet' } };
  c.items = [item('armor:boiler-plate-suit', { worn: true }), item('melee:felling-axe'), item('gun:winchester-1873', { loaded: 15 })];
  return c;
}
function slinger(level = 5) {
  const c = E.blankCharacter(R, { level });
  Object.assign(c, { name: 'Kid', grudge: 'A banker', race: 'elf', heritage: 'cavern-elf', background: 'card-sharp', cls: 'gunslinger', way: 'desperado', classSkill: 'deception' });
  c.boosts = { race: ['cha'], bg: ['dex', 'con'], b1: ['dex', 'con', 'wis', 'cha'], b5: ['dex', 'con', 'wis', 'cha'], b10: ['dex', 'con', 'wis', 'cha'] };
  return c;
}
const strike = (d, n) => d.strikes.find((s) => s.name === n);

test('level 3 fighter', () => {
  const c = fighter(), d = E.derive(R, c);
  assert.deepEqual(d.a, { str: 4, dex: 1, con: 3, int: 0, wis: 1, cha: 0 });
  assert.equal(d.hp, 8 + 3 * (10 + 3 + 1)); // human 8, fighter 10, Con 3, Toughness 1
  assert.equal(d.ac, 10 + 1 + 2 + 5);
  assert.deepEqual([d.saves.fortitude.total, d.saves.reflex.total, d.saves.will.total, d.perception.total], [7, 5, 5, 5]);
  assert.equal(d.speed, 25 + 5 - 10 + 5 + 5); // Fleet, heavy armor, Strength met, Used to the Weight
  assert.equal(d.classDc, 16);
  assert.deepEqual([strike(d, 'Felling axe').attack, strike(d, 'Felling axe').damage], [4 + 4 + 1, '1d12 + 4 S']);
  assert.equal(strike(d, 'Winchester 1873, .44-40').attack, 1 + 2 + 1); // only trained with guns
  assert.equal(d.skills.find((s) => s.id === 'athletics').total, 4 + 4 + 1);
  assert.equal(d.skills.find((s) => s.id === 'arcana').total, -2);
  assert.equal(d.wallet.left, 7500 - 1800 - 200 - 900); // suit $18, axe $2, Winchester $9
  assert.deepEqual(ill(c), []);
});
test('level 5 desperado', () => {
  const c = slinger(); c.items = [item('armor:leather-duster', { worn: true, work: 'fitted' }), item('gun:colt-single-action-army'), item('gun:colt-walker'), item('melee:bowie-knife')];
  const d = E.derive(R, c);
  assert.deepEqual(d.a, { str: 0, dex: 4, con: 2, int: 1, wis: 2, cha: 3 }); // dex 4 takes two boosts to rise; elf con flaw
  assert.equal(d.hp, 6 + 5 * (8 + 2));
  assert.equal(d.ac, 10 + 4 + 2 + 1 + 1);
  assert.deepEqual([strike(d, 'Colt Peacemaker').attack, strike(d, 'Colt Peacemaker').damage], [4 + 6 + 1, '2d8 P + 1d4 precision']);
  assert.deepEqual([strike(d, 'Colt Walker').attack, strike(d, 'Colt Walker').damage], [4 + 6 + 1 - 2, '2d10 + 1 P + 1d4 precision']); // kickback, Str 0
  assert.equal(strike(d, 'Bowie knife').attack, 4 + 4 + 1);
  assert.equal(d.vision, 'Darkvision');
  assert.equal(E.trainedAllowance(R, c).n, 3 + 1);
  assert.equal(E.reloadSize(R, c, item('gun:colt-walker')), 6); // Full Cylinder
});
test('level 10 numbers', () => {
  const s = slinger(10); s.items = [item('gun:sharps-1874')]; const d = E.derive(R, s);
  assert.equal(d.a.dex, 5); assert.equal(strike(d, 'Sharps 1874').attack, 5 + 6 + 2); assert.equal(strike(d, 'Sharps 1874').damage, '2d12 + 3 P + 1d4 precision');
  assert.equal(d.perception.total, 3 + 6 + 1); assert.equal(d.classDc, 10 + 5 + 4);
  const f = fighter(); f.level = 10; f.group = 'axe'; f.boosts.b5 = ['str', 'con', 'dex', 'wis']; f.boosts.b10 = ['str', 'con', 'dex', 'wis']; f.items[0].work = 'masterwork';
  const g = E.derive(R, f);
  assert.equal(g.a.str, 5); assert.equal(strike(g, 'Felling axe').attack, 5 + 6 + 2); assert.equal(strike(g, 'Felling axe').damage, '2d12 + 8 S');
  assert.equal(strike(g, 'Winchester 1873, .44-40').attack, 3 + 4 + 2); assert.equal(g.saves.fortitude.total, 4 + 6 + 1); assert.equal(g.ac, 10 + 1 + 2 + 5 + 1);
});
test('wounds and scars', () => {
  const c = fighter(), before = E.derive(R, c);
  c.play.wounds = ['bad-arm', 'bad-leg', 'cracked-ribs'].map((id, slot) => ({ slot, id, days: null })); c.play.scars = ['lost-eye'];
  const d = E.derive(R, c);
  assert.equal(strike(d, 'Felling axe').attack, strike(before, 'Felling axe').attack - 1); assert.equal(d.speed, before.speed - 10);
  assert.equal(d.saves.fortitude.total, before.saves.fortitude.total - 1); assert.equal(d.perception.total, before.perception.total - 1); assert.equal(d.breath, Math.floor(d.hp / 2));
  c.play.wounds = [{ slot: 0, id: 'gut-wound', days: null }]; assert.equal(E.derive(R, c).breath, Math.floor(d.hp / 4));
});
test('gun mods', () => {
  const g = E.gunStats(R, item('gun:coach-gun', { mods: ['cut-down'] })); assert.deepEqual([g.die, g.range, g.hands], [8, 15, 1]);
  assert.equal(E.gunStats(R, item('gun:sharps-1874', { mods: ['long-barrel'] })).range, 225);
  assert.match(E.modProblem(R, item('gun:sharps-1874'), 'speedloader'), /revolvers/);
});
test('illegal choices are kept and reported', () => {
  const has = (f, re) => { const c = fighter(); f(c); assert.ok(ill(c).some((t) => re.test(t)), `${re} not in ${ill(c).join(' | ')}`); };
  has((c) => { c.boosts.b1.push('int'); }, /5 chosen, and the rules give 4/);
  has((c) => { c.boosts.bg = ['int', 'cha']; }, /must be Strength or Constitution/);
  has((c) => { c.adjust.str = 2; }, /changed by hand \(\+2\)/);
  has((c) => { c.trained.push('stealth'); }, /rules give 3/);
  has((c) => { c.feats['class-1'] = { id: 'fan-the-hammer' }; }, /another class/);
  has((c) => { c.feats['class-1'] = { id: 'human-shield' }; }, /level 4 feat in a level 1 slot/);
  has((c) => { c.feats['ancestry-1'] = { id: 'dwarven-lore' }; }, /another race/);
  has((c) => { c.feats['general-3'] = { id: 'toughness' }; }, /already has it/);
  has((c) => { c.start.money = 100; }, /^Spent/);
  has((c) => { c.items[2].mods = ['bayonet', 'scope', 'long-barrel']; }, /more mods/);
  has((c) => { c.items.push(item('round:named', { qty: 2 })); }, /one named round/);
  has((c) => { c.feats['class-1'] = { id: 'no-such-feat' }; }, /isn’t in the current rules/);
});
test('half-gnome and half-orc can take feats from both parents', () => {
  const c = fighter(); c.heritage = 'dromaar'; c.illness = 'healthy'; assert.ok(['human', 'orc'].every((x) => E.featTraits(R, c).has(x)));
  c.heritage = 'half-gnome'; c.race = 'orc'; assert.ok(ill(c).some((t) => /needs a human or gnome parent/.test(t)));
});
test('links and files round-trip, and hostile input is cut down', async () => {
  const c = fighter(); c.notes = 'Żółć “quotes” 🐊'; const s = await E.encodeCharacter(c);
  assert.ok(s.length < 1900, `link is ${s.length} long`); const back = await E.decodeCharacter(R, s);
  assert.deepEqual(back, E.sanitize(R, JSON.parse(JSON.stringify(c)))); assert.deepEqual(E.derive(R, back), E.derive(R, c));
  await assert.rejects(E.decodeCharacter(R, s.slice(0, 50)));
  assert.throws(() => E.sanitize(R, { v: 2 })); assert.throws(() => E.sanitize(R, null));
  const x = E.sanitize(R, JSON.parse('{"v":1,"id":"<img>","level":99,"name":{"a":1},"boosts":{"b1":["str","hack"]},"feats":{"__proto__":{"id":"x"},"class-1":{"id":5}},"items":[null,{"qty":-5,"uid":"\\"><script>"}],"play":{"wounds":"x"}}'));
  assert.equal(x.level, 10); assert.equal(x.name, ''); assert.deepEqual(x.boosts.b1, ['str']); assert.equal(x.items.length, 1); assert.equal(x.items[0].qty, 0); E.derive(R, x); E.validate(R, x);
});
test('rules changes only name choices this character made', () => {
  const c = fighter(); const R2 = { ...R, version: 99, changes: [...R.changes, { version: 99, note: 'x', ids: ['sudden-charge', 'fan-the-hammer'] }] };
  assert.deepEqual(E.rulesChanges(R2, c).hit, ['sudden-charge']); assert.equal(E.rulesChanges(R, c), null);
});
test('data hangs together, and holds nothing meant for the GM', () => {
  assert.equal(R.feat.size, R.feats.length); for (const b of R.backgrounds) assert.ok(R.feat.get(b.feat), b.feat);
  for (const f of R.feats) { assert.ok(f.name && f.text && f.level >= 1, f.id); assert.doesNotMatch(f.text, /@UUID|\[\[|undefined/); }
  for (const r of R.races.races) assert.ok(R.races.heritages.some((h) => h.race === r.id), r.id);
  // every feat can be checked in every kind of slot without an error
  const c = fighter(); for (const s of E.featSlots(R, c)) for (const f of R.feats) E.featProblems(R, c, f, s);
});

test('the unformed brain is an illness a mixed character chooses', () => {
  const c = fighter(); c.heritage = 'dromaar'; c.illness = 'unformed-brain';
  const about = () => E.validate(R, c).filter((w) => w.at === 'brain' || w.at === 'illness').map((w) => w.sev);
  assert.deepEqual(about(), ['illegal']); c.brain = 'Read'; assert.deepEqual(about(), ['ask']);
  c.illness = 'weak-lungs'; assert.deepEqual(about(), []);
  assert.equal(E.sanitize(R, { ...fighter(), brain: 'Read' }).illness, 'unformed-brain');
});

test('fighter subclasses', () => {
  const at = (way) => { const c = fighter(); c.way = way; return c; };
  const gun = (way, name = 'Winchester 1873, .44-40') => strike(E.derive(R, at(way)), name).attack;
  assert.deepEqual([gun('ironclad'), gun('brawler'), gun('soldier')], [4, 4, 6]); // Dex 1, +1 potency, trained or expert
  const c = at('soldier'); c.level = 10; assert.equal(strike(E.derive(R, c), 'Winchester 1873, .44-40').rank, 2);
  c.items.push(item('gun:colt-single-action-army')); c.level = 1; assert.equal(strike(E.derive(R, c), E.itemName(R, c.items.at(-1))).rank, 1); // one-handed
  assert.equal(E.derive(R, at('soldier')).speed, 25);
  const fist = (w) => strike(E.derive(R, at(w)), 'Fist'); assert.equal(fist('brawler').damage, '1d6 + 4 B'); assert.ok(!fist('brawler').traits.includes('Nonlethal')); assert.equal(fist('soldier').damage, '1d4 + 4 B');
  assert.equal(E.skillRanks(R, at('soldier')).auto.acrobatics, 'Fighter');
  assert.deepEqual(ill(at('')), ['Choose what kind of fighter this is.']);
});
test('Bayonet Drill frees the mod slot', () => {
  const c = fighter(); c.way = 'soldier'; c.level = 10; c.items[2].mods = ['long-barrel', 'scope', 'bayonet'];
  const over = () => ill(c).some((t) => /more mods/.test(t)); assert.ok(over()); c.feats['class-1'] = { id: 'bayonet-drill' };
  assert.ok(!over()); assert.match(strike(E.derive(R, c), 'Winchester 1873, .44-40, bayonet').damage, /^2d8/);
});
test('the two-pistol Drifter, and characters saved with the older one', () => {
  const c = slinger(); c.way = 'drifter'; c.classSkill = 'performance'; assert.ok(!ill(c).some((t) => /class skill|kind of/.test(t)));
  const old = E.sanitize(R, { ...slinger(), way: 'drifter', classSkill: '', rv: 1, feats: { 'class-1': { id: 'pistol-whip' }, 'class-6': { id: 'drifters-juke' }, 'class-4': { id: 'count-his-shots' } }, level: 6 });
  assert.equal(old.way, 'drifter'); const t = ill(old).join('\n');
  assert.equal(E.sanitize(R, { ...old, way: 'two-gun' }).way, 'drifter'); assert.match(t, /Choose Acrobatics or Performance/); assert.match(t, /Pistol-Whip.*another class/); assert.match(t, /Juke.*no longer/); assert.doesNotMatch(t, /Count His Shots/);
  assert.deepEqual(E.rulesChanges(R, old).hit.sort(), ['count-his-shots', 'drifter', 'drifters-juke', 'pistol-whip']); assert.ok(E.derive(R, old).hp > 0);
});

test('money is shown in dollars and cents', () => {
  assert.deepEqual([0, 5, 50, 100, 1250, 123400, -7500, 1205].map(E.money), ['$0', '5¢', '50¢', '$1', '$12.50', '$1,234', '–$75', '$12.05']);
  assert.equal(E.sanitize(R, { ...fighter(), rv: 1 }).start.money, 7500);
});
test('the Commander', () => {
  const c = E.sanitize(R, { v: 1, level: 7, cls: 'commander', way: 'officer', tactics: { 't1-0': 'strike-hard', 't1-1': 'strike-hard', 't1-2': 'reload', 't1-3': 'buckle-cut-blitz', 't7-0': 'demoralizing-charge', bogus: 'x' }, feats: { 'class-2': { id: 'tactical-expansion' }, 'class-6': { id: 'efficient-preparation' } }, play: { ready: ['strike-hard', 'strike-hard', 'nonsense'] } });
  const t = E.validate(R, c).map((x) => x.text).join('\n'), d = E.derive(R, c), f = E.folio(R, c), { ranks } = E.skillRanks(R, c);
  assert.match(t, /Strike Hard!: This tactic is already/); assert.match(t, /Reload!: Your subclass already/); assert.match(t, /Buckle-Cut Blitz: Expert tactics need level 7/); assert.doesNotMatch(t, /Demoralizing Charge/);
  assert.equal(E.tacticSlots(R, c).length, 9); assert.equal(f.max, 5); assert.deepEqual(f.ready, ['strike-hard']); assert.equal(f.always.name, 'Reload!'); assert.equal(c.tactics.bogus, undefined);
  assert.equal(ranks['lore:Warfare Lore'], 3); assert.equal(ranks.society, 1); assert.equal(ranks.medicine, 1); assert.equal(E.attributes(R, c).int, 1);
  assert.equal(d.saves.will.rank, 2); assert.equal(d.saves.fortitude.rank, 1); assert.equal(E.weaponRank(R, c, { t: 'gun', prof: 'martial' }), 2); assert.equal(E.weaponRank(R, c, { t: 'gun', prof: 'advanced' }), 0);
  c.cls = 'fighter'; assert.equal(E.folio(R, c), null);
});
test('shields', () => {
  const c = E.sanitize(R, { v: 1, level: 7, cls: 'fighter', items: [{ ref: 'shield:boiler-door', worn: true, up: true, plate: 'armored', hp: 50, junk: 1 }] });
  const d = E.derive(R, c), s = d.shield; assert.deepEqual([s.hard, s.max, s.hp, s.broken, s.up], [10, 80, 50, false, true]); assert.equal(E.itemPrice(R, c.items[0]).each, 31000);
  c.items[0].hp = 40; const b = E.derive(R, c); assert.ok(b.shield.broken); assert.equal(b.ac, d.ac - 2); assert.equal(strike(d, 'Tower shield, bash').rank, 2);
  delete c.items[0].worn; assert.equal(E.derive(R, c).speed, d.speed); // no race, so Speed is at its floor
  assert.equal(E.checkPrereq(R, c, 'shield block', 7, new Set()), 'ok'); c.cls = 'gunslinger'; assert.equal(E.checkPrereq(R, c, 'shield block', 7, new Set()), 'fail');
});
test('the Barbarian', () => {
  const c = E.sanitize(R, { v: 1, level: 7, race: 'human', cls: 'barbarian', way: 'gentle-giant', adjust: { str: 3 }, items: [{ ref: 'melee:spear', large: true, found: true }, { ref: 'melee:bowie-knife' }], play: { wounds: [{ slot: 0, id: 'bad-leg' }] }, feats: { 'class-6': { id: 'scouring-rage' } } });
  const a = E.derive(R, c); c.play.rage = true; const b = E.derive(R, c), n = (d, x) => +(strike(d, x).damage.match(/\+ (\d+)/) || [0, 0])[1];
  assert.equal(n(b, 'Spear') - n(a, 'Spear'), 10); assert.equal(n(b, 'Bowie knife') - n(a, 'Bowie knife'), 1); assert.equal(b.speed - a.speed, 15); // +5 more from the rage, and the bad leg stops mattering
  assert.ok(!E.validate(R, c).some((x) => /marked as found/.test(x.text))); assert.ok(ill(c).some((t) => /Scouring Rage.*requires/.test(t)));
  c.way = 'haunted'; assert.ok(!ill(c).some((t) => /Scouring Rage/.test(t))); assert.ok(ill(c).some((t) => /built for someone larger/.test(t)));
  c.way = 'mad-dog'; assert.ok(E.featSlots(R, c).some((s) => s.key === 'class-way')); assert.equal(E.rageDamage(R, c, 'rage'), 7);
  c.way = 'animal-instinct'; c.animal = 'bear'; const j = strike(E.derive(R, c), 'Jaws'); assert.match(j.damage, /^2d12 \+ 1\d|^2d12 \+ \d/); assert.ok(E.validate(R, c).some((x) => x.sev === 'ask' && /bitten/.test(x.text)));
  c.play.rage = false; assert.equal(strike(E.derive(R, c), 'Jaws'), undefined); assert.equal(E.derive(R, c).saves.fortitude.rank, 3);
});
test('the Ranger', () => {
  const c = E.sanitize(R, { v: 1, level: 6, cls: 'ranger', way: 'huntsman', key: 'dex', feats: { 'class-1': { id: 'hunters-trick', note: 'Hand-Loaded' }, 'class-2': { id: 'hunters-trick', note: 'Hand-Loaded' }, 'class-4': { id: 'old-trick', note: 'Yarrow and Whiskey' }, 'class-6': { id: 'mature-animal-companion' } }, play: { spent: 1 } });
  const t = ill(c).join('\n'); assert.match(t, /Hand-Loaded is already known/); assert.doesNotMatch(t, /already has it|Mature Animal Companion/);
  const x = E.tricks(R, c); assert.deepEqual([x.known.length, x.max, x.left], [2, 2, 1]);
  const { ranks } = E.skillRanks(R, c); assert.equal(ranks.nature, 1); assert.equal(ranks.survival, 1);
  c.way = 'bounty-hunter'; c.items = [item('gear:manacles-simple', { found: true })]; assert.ok(!E.validate(R, c).some((v) => /found/.test(v.text))); assert.match(ill(c).join(), /Mature Animal Companion.*requires: Animal Companion/);
});
test('the Rogue', () => {
  const c = E.sanitize(R, { v: 1, level: 5, cls: 'rogue', way: 'gangster', key: 'str', adjust: { str: 1, dex: 3 }, items: [{ ref: 'melee:bowie-knife' }, { ref: 'gun:colt-single-action-army' }], increases: { 2: 'stealth', 3: 'athletics', 11: 'x' } });
  assert.deepEqual(E.featSlots(R, c).filter((s) => s.kind === 'skill').map((s) => s.level), [1, 2, 3, 4, 5]); assert.equal(c.increases[11], undefined);
  const { ranks } = E.skillRanks(R, c); assert.equal(ranks.stealth, 2); assert.equal(ranks.athletics, 1); assert.equal(ranks.intimidation, 1); assert.equal(E.keyAbility(R, c), 'str');
  assert.match(strike(E.derive(R, c), 'Bowie knife').damage, /\+2d6 sneak/); assert.match(strike(E.derive(R, c), 'Colt Peacemaker').damage, /\+2d6 sneak/);
  for (const [p, r] of [['ruffian racket', 'ok'], ['thief racket', 'fail'], ['Ruffian Rogue', 'ok'], ['sneak attack 2d6', 'ok'], ['Debilitating Strike', 'fail']]) assert.equal(E.checkPrereq(R, c, p, 5, new Set()), r, p);
  const n = () => +(strike(E.derive(R, c), 'Bowie knife').damage.match(/\+ (\d+)/) || [0, 0])[1], before = n();
  c.way = 'card-sharp'; assert.equal(E.keyAbility(R, c), ''); assert.ok(ill(c).some((t) => /Dexterity or Charisma as the key/.test(t)));
  c.way = 'thief'; assert.equal(E.keyAbility(R, c), 'dex'); assert.ok(n() > before); assert.equal(E.skillRanks(R, c).ranks.thievery, 1);
});
test('the Investigator', () => {
  const c = E.sanitize(R, { v: 1, level: 9, cls: 'investigator', way: 'sawbones', adjust: { dex: 2 }, items: [{ ref: 'gun:colt-single-action-army' }, { ref: 'gear:healers-toolkit', found: true }], feats: { 'skill-3': { id: 'combat-climber' }, 'skill-4': { id: 'combat-climber' } } });
  const s = strike(E.derive(R, c), 'Colt Peacemaker'), a = E.attributes(R, c); assert.match(s.damage, /\+3d6 strategic/); assert.equal(s.stratagem - s.attack, a.int - a.dex);
  const t = E.validate(R, c).filter((x) => /odd level/.test(x.text)); assert.equal(t.length, 1); assert.ok(!E.validate(R, c).some((x) => /marked as found/.test(x.text)));
  assert.equal(E.skillRanks(R, c).ranks.medicine, 1); assert.equal(E.featSlots(R, c).filter((x) => x.kind === 'skill').length, 8);
  assert.equal(E.checkPrereq(R, c, 'forensic medicine methodology', 9, new Set()), 'ok'); assert.equal(E.checkPrereq(R, c, 'empiricism or interrogation methodology', 9, new Set()), 'fail');
});
test('the Inventor', () => {
  const c = E.sanitize(R, { v: 1, level: 9, cls: 'inventor', way: 'gunsmith', adjust: { int: 2 }, mods: { m1: 'complex-simplicity', m7: 'advanced-rangefinder', m9: 'jolt', bogus: 'x' }, items: [item('gun:colt-1851-navy', { inn: true, found: true }), item('gun:colt-1851-navy', { found: true })] });
  const [a, b] = E.derive(R, c).strikes; assert.match(a.damage, /^2d8/); assert.match(a.damage, /\+ 1d6 electricity/); assert.equal(a.range - b.range, 20); assert.match(b.damage, /^2d6/); assert.doesNotMatch(b.damage, /electricity/);
  assert.equal(E.validate(R, c).filter((x) => /marked as found/.test(x.text)).length, 1); assert.equal(c.mods.bogus, undefined); assert.equal(E.skillRanks(R, c).ranks.crafting, 3);
  const int = E.attributes(R, c).int; assert.deepEqual(['crit', 'hit', 'miss'].map((h) => E.overDamage(R, c, h)), [int + 2, Math.floor(int / 2) + 2, 1]); c.play.over = 'crit'; assert.match(E.derive(R, c).strikes[1].damage, new RegExp(`\\+ ${int + 4}`));
  c.items[0].ref = 'gun:colt-walker'; assert.match(ill(c).join(), /only fits a simple gun/); c.mods.m7 = 'rope-shot'; delete c.items[0].inn; assert.match(ill(c).join(), /No gun is marked/); assert.equal(E.checkPrereq(R, c, 'armor innovation', 9, new Set()), 'fail');
});
test('the Steamfitter and the Clockmaker', () => {
  const c = E.sanitize(R, { v: 1, level: 7, race: 'human', cls: 'inventor', way: 'steamfitter', adjust: { str: 3 }, mods: { suit: 'power-suit', m1: 'speed-boosters' }, items: [item('armor:power-suit', { worn: true, found: true })] });
  const v = () => E.derive(R, c), a = v(); assert.equal(a.armor.ac, 5); assert.ok(a.armorRank); c.play.over = 'hit'; assert.equal(v().speed - a.speed, 5); c.mods.m7 = 'heavy-construction'; assert.equal(v().speed - a.speed, 5);
  c.mods.m7 = 'camouflage-pigmentation'; assert.match(ill(c).join(), /needs the Subterfuge Suit/); assert.ok(!E.validate(R, c).some((x) => /marked as found/.test(x.text)));
  assert.equal(E.construct(R, c), null); c.way = 'clockmaker'; c.mods = { m1: 'projectile-launcher', m7: 'durable-construction' }; c.play.over = ''; assert.match(ill(c).join(), /only works for the inventor/);
  const k = E.construct(R, c); assert.deepEqual([k.hp, k.ac, k.speed, k.strikes.length], [73, 15, 25, 3]); assert.match(k.strikes[0].damage, /^1d8 \+ 3 B$/);
  c.feats = { 'class-4': { id: 'advanced-construct-companion' } }; const u = E.construct(R, c); assert.deepEqual([u.hp, u.ac, u.strikes[0].attack], [80, 16, 6]); assert.match(u.strikes[0].damage, /^2d8 \+ 4 B$/); assert.ok(!ill(c).some((t) => /Advanced Construct/.test(t)));
});
test('the Alchemist', () => {
  const c = E.sanitize(R, { v: 1, level: 5, cls: 'alchemist', way: 'prospector', adjust: { int: 3, dex: 2 }, formulas: { 'f1-0': 'kerosene-bottle', 'f1-1': 'antidote', 'f1-2': 'kerosene-bottle', 'f1-3': 'curare', 'f5-1': 'spider-venom', 'f9-9': 'x' }, feats: { 'class-4': { id: 'efficient-alchemy' } }, play: { vials: 2, brew: { 'kerosene-bottle': 3, 'no good': 2 } } });
  const t = ill(c).join('\n'), a = E.alchemy(R, c), int = E.attributes(R, c).int, d = E.derive(R, c);
  assert.match(t, /Antidote: This formula must be a bomb/); assert.match(t, /Kerosene Bottle: This formula is already/); assert.match(t, /Curare: It’s a level 8/); assert.doesNotMatch(t, /Spider Venom|Efficient Alchemy/); assert.equal(c.formulas['f9-9'], undefined);
  assert.equal(E.formulaSlots(R, c).length, 16); assert.deepEqual([a.max, a.left, a.daily, a.made, a.dice], [2 + int, int, 6 + int, 3, 2]); assert.equal(strike(d, 'Short stick of dynamite').damage, `2d6 bludgeoning + ${Math.max(2, int)} splash`);
  assert.match(strike(d, 'Kerosene Bottle (moderate), ×3').damage, /^2d8 fire \+ 2 persistent/); assert.equal(E.weaponRank(R, c, { t: 'gun', prof: 'martial' }), 0);
  c.way = 'poisoner'; assert.ok(!E.derive(R, c).strikes.some((s) => /tonic/i.test(s.name))); c.feats['class-4'] = { id: 'thin-it-out' }; assert.ok(strike(E.derive(R, c), 'Viscous tonic, thinned'));
  c.way = 'apothecary'; assert.equal(E.derive(R, c).skills.find((s) => s.id === 'medicine').total, E.derive(R, c).skills.find((s) => s.id === 'crafting').total); assert.equal(E.checkPrereq(R, c, 'trained in Medicine', 5, new Set()), 'ok'); assert.equal(E.checkPrereq(R, c, 'expert in Fortitude saves', 5, new Set()), 'ok');
  c.cls = 'fighter'; assert.equal(E.alchemy(R, c), null);
});
