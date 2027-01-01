// The GM's page: invite link, imported party, warnings.
import * as E from './engine.js?v=1798846023';
import { h, sure, copy, pickFiles, toast } from './dom.js?v=1798846023';
import { note } from './marks.js?v=1798846023';
import { describe } from './app.js?v=1798846023';
export function addToParty(ctx, c) {
  const g = ctx.store.gm(), old = g.party.find((p) => p.c.id === c.id);
  if (old) old.c = c; else g.party.push({ c, accepted: [] });
  ctx.store.saveGm(g); toast(`${c.name || 'The character'} ${old ? 'was updated' : 'joined the party'}.`);
}
/** Warnings for one party member, including those about the level and money you set. */
export function partyIssues(R, g, c) {
  const out = E.validate(R, c), cash = g.gp == null ? R.rules.money[g.level - 1] : Math.round(g.gp * 100);
  if (c.level !== g.level) out.unshift({ key: 'level=' + c.level + '/' + g.level, sev: c.level > g.level ? 'illegal' : 'ask', text: `Level ${c.level}, and your campaign is at level ${g.level}.` });
  if (c.start.level === g.level && c.start.money !== cash) out.unshift({ key: 'start=' + c.start.money + '/' + cash, sev: c.start.money > cash ? 'illegal' : 'ask', text: `Started with ${E.money(c.start.money)}, and your campaign gives ${E.money(cash)}.` });
  return out;
}
export function gmPage(ctx) {
  const { R, store } = ctx, g = store.gm(), save = () => { store.saveGm(g); ctx.draw(); }; let pasted = '';
  const link = `${ctx.baseUrl()}#/new?level=${g.level}${g.gp == null ? '' : '&money=' + g.gp}`;
  const fromLink = async () => { const all = [...pasted.matchAll(/#\/open\/([\w-]+)/g)]; if (!all.length) return toast('Paste a link that a player copied from their card.'); for (const m of all) try { addToParty(ctx, await E.decodeCharacter(R, m[1])); } catch (e) { toast(e.message); } ctx.draw(); };
  const fromFile = () => pickFiles(async (t, n) => { try { addToParty(ctx, E.sanitize(R, JSON.parse(t))); ctx.draw(); } catch { toast(`${n} isn’t a Three Red Moons character.`); } });
  const one = (p) => {
    const { c } = p, d = E.derive(R, c), all = partyIssues(R, g, c), open = all.filter((x) => !p.accepted.includes(x.key)), done = all.filter((x) => p.accepted.includes(x.key)), bad = open.filter((x) => x.sev === 'illegal').length;
    const accept = (x) => { p.accepted = p.accepted.filter((k) => all.some((y) => y.key === k)); p.accepted.push(x.key); save(); };
    return h('li', { class: 'paper pad member' }, h('div', { class: 'row between' }, h('div', null, h('h2', null, c.name || 'Unnamed'), h('p', { class: 'small' }, describe(R, c), c.player ? `, played by ${c.player}` : '')), open.length ? h('span', { class: bad ? 'flag' : 'flag ask' }, h('b', { class: bad ? 'bang' : 'query' }, bad ? '!' : '?'), ` ${open.length}`) : h('span', { class: 'dim' }, 'In order')),
      h('dl', { class: 'stats' }, [['HP', `${c.play.hp ?? d.hp}/${d.hp}`], ['AC', d.ac], ['Fort', E.signed(d.saves.fortitude.total)], ['Ref', E.signed(d.saves.reflex.total)], ['Will', E.signed(d.saves.will.total)], ['Perc', E.signed(d.perception.total)], ['DC', d.classDc], ['Wounds', c.play.wounds.length]].map(([a, b]) => h('div', null, h('dt', null, a), h('dd', null, b)))),
      c.grudge ? h('p', null, 'Grudge: ', h('b', { class: 'typed' }, c.grudge)) : null,
      open.length ? h('ul', { class: 'warnings' }, open.map((x) => h('li', null, note(x), h('button', { type: 'button', class: 'link', onclick: () => accept(x) }, 'Accept')))) : null,
      done.length ? h('details', { 'data-k': 'ok' + c.id }, h('summary', null, `${done.length} accepted`), h('ul', { class: 'warnings' }, done.map((x) => h('li', null, note(x), h('button', { type: 'button', class: 'link', onclick: () => { p.accepted = p.accepted.filter((k) => k !== x.key); save(); } }, 'Take back'))))) : null,
      h('div', { class: 'row' }, h('a', { href: '#/gm/sheet/' + c.id }, 'Full sheet'), open.length > 1 ? sure('Accept all', 'Accept everything?', () => { p.accepted = all.map((x) => x.key); save(); }, 'link') : null, sure('Remove', 'Remove from the party?', () => { g.party = g.party.filter((x) => x !== p); save(); }, 'link')));
  };
  return [h('section', { class: 'paper pad' }, h('h1', null, 'GM page'), h('h2', null, 'Invite your players'), h('div', { class: 'grid2' },
      h('label', null, 'Starting level', h('select', { 'data-f': 'gl', onchange: (e) => { g.level = +e.target.value; save(); } }, Array.from({ length: E.MAX_LEVEL }, (_, n) => h('option', { value: n + 1, selected: g.level === n + 1 }, n + 1)))),
      h('label', null, 'Starting money in dollars', h('input', { type: 'number', min: 0, 'data-f': 'gg', value: g.gp ?? '', placeholder: `${R.rules.money[g.level - 1] / 100} (standard)`, onchange: (e) => { g.gp = e.target.value === '' ? null : Math.max(0, +e.target.value); save(); } }))),
      h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => copy(link, 'Invite link copied.') }, 'Copy invite link'), h('code', null, link)),
      h('h2', null, 'Bring in a character'), h('div', { class: 'row wrap' }, h('input', { type: 'text', 'aria-label': 'Character link', placeholder: 'Paste a player’s link', oninput: (e) => { pasted = e.target.value; } }), h('button', { type: 'button', class: 'btn', onclick: fromLink }, 'Import link'), h('button', { type: 'button', class: 'plain', onclick: fromFile }, 'Import .json')),
      h('p', { class: 'small' }, 'Importing a character again updates it, and keeps the warnings you accepted.')),
    g.party.length ? h('ul', { class: 'party' }, g.party.map(one)) : h('section', { class: 'paper pad' }, h('p', { class: 'dim' }, 'Nobody has reported yet.'))];
}
