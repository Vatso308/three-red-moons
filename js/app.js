import * as E from './engine.js?v=1798820556';
import { h, $, toast, sure, copy, download, pickFiles, modal, closeModal } from './dom.js?v=1798820556';
import { makeStore } from './store.js?v=1798820556';
import { builder, STEPS } from './builder.js?v=1798820556';
import { card } from './card.js?v=1798820556';
import { sheet } from './sheet.js?v=1798820556';
import { gmPage, addToParty } from './gm.js?v=1798820556';
const BUILD = 1798820556;

const FILES = ['version', 'races', 'backgrounds', 'classes', 'feats', 'armory', 'rules'];
const base = () => location.origin + location.pathname;

async function main() {
  const raw = {};
  try {
    const v = await (await fetch('data/version.json', { cache: 'no-cache' })).json(); raw.version = v;
    await Promise.all(FILES.slice(1).map(async (f) => { const r = await fetch(`data/${f}.json?v=${BUILD}`); if (!r.ok) throw new Error(f); raw[f] = await r.json(); }));
  } catch { $('#app').replaceChildren(h('p', { class: 'paper pad' }, 'The records didn’t load. Check your connection and reload the page.')); return; }
  const R = E.indexRules(raw);
  const store = makeStore(R, () => toast('This browser won’t save any more. Export the character as a .json file now.'));
  const ctx = { R, store, go: (x) => { location.hash = x; }, draw, share, exportJson, baseUrl: base };

  function exportJson(c) { download((c.name || 'character').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-three-red-moons.json', JSON.stringify(c, null, 1)); }
  async function share(c) {
    const url = base() + '#/open/' + await E.encodeCharacter(c);
    await copy(url, url.length > 1900 ? 'Link copied. It’s too long for one Discord message, so send the .json file there instead.' : 'Link copied. It holds the character as it is now.');
  }
  let last = '';
  function draw() {
    const [, page = '', id = '', sub = ''] = location.hash.split('?')[0].split('/'); const q = new URLSearchParams(location.hash.split('?')[1] || '');
    const same = last === location.hash; const y = scrollY;
    const open = new Set([...document.querySelectorAll('details[data-k][open]')].map((d) => d.dataset.k));
    const focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.f : null;
    let view;
    if (page === 'new') { const c = E.blankCharacter(R, { level: +(q.get('level') || 3), gp: q.has('gp') && Number.isFinite(+q.get('gp')) ? +q.get('gp') : null }); store.save(c); location.replace('#/build/' + c.id + '/race'); return; }
    if (['build', 'card', 'sheet'].includes(page)) {
      const c = store.get(id); if (!c) view = missing();
      else view = page === 'build' ? builder(ctx, c, STEPS.some((s) => s.id === sub) ? sub : 'race') : page === 'card' ? card(ctx, c) : sheet(ctx, c, '#/card/' + c.id);
    } else if (page === 'gm') { const p = id === 'sheet' && store.gm().party.find((x) => x.c.id === sub); view = p ? sheet(ctx, p.c, '#/gm') : gmPage(ctx); }
    else if (page === 'open') { view = opening(id); }
    else if (page === 'rules') view = rulesPage(R);
    else if (page === 'legal') view = legalPage(R);
    else view = home();
    $('#app').replaceChildren(...[view].flat());
    document.querySelectorAll('details[data-k]').forEach((d) => { if (open.has(d.dataset.k)) d.open = true; });
    document.querySelectorAll('nav.top a').forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#/' + (page === 'gm' || page === 'rules' ? page : '')));
    const here = document.querySelector('.steps [aria-current]'); if (here) here.parentElement.scrollLeft = here.offsetLeft - here.parentElement.offsetLeft - 12;
    if (same) { scrollTo(0, y); if (focus) { const f = [...document.querySelectorAll('[data-f]')].find((x) => x.dataset.f === focus); if (f) f.focus({ preventScroll: true }); } } else { scrollTo(0, 0); closeModal(); }
    last = location.hash;
  }
  const missing = () => h('section', { class: 'paper pad' }, h('h1', null, 'No such record'), h('p', null, 'This character isn’t saved in this browser. If it was made on another device, open its link or import its .json file here.'), h('p', null, h('a', { class: 'btn', href: '#/' }, 'Back to characters')));

  function bring(c) {
    const old = store.get(c.id);
    const finish = (x) => { store.save(x); closeModal(); location.hash = '#/card/' + x.id; draw(); };
    if (!old) return finish(c);
    modal('Already saved here', () => [h('p', null, `${old.name || 'This character'} is already in this browser.`), h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn', onclick: () => finish(c) }, 'Replace it'), h('button', { type: 'button', class: 'plain', onclick: () => finish({ ...c, id: E.newId(), name: (c.name || 'Unnamed') + ' (copy)' }) }, 'Keep both'))]);
  }
  const importFiles = () => pickFiles(async (text, name) => { try { bring(E.sanitize(R, JSON.parse(text))); } catch { toast(`${name} isn’t a Three Red Moons character.`); } });

  function home() {
    const list = store.all();
    return [h('section', { class: 'paper pad poster' },
      h('p', { class: 'office' }, 'County Records Office'), h('hr', { class: 'dbl' }), h('h1', { class: 'huge' }, 'Three Red Moons'), h('p', { class: 'kicker' }, 'Character records'), h('hr'),
      h('ol', { class: 'notice' }, R.rules.notice.map((n) => h('li', null, n))), h('hr', { class: 'dbl' }),
      h('div', { class: 'row center' }, h('a', { class: 'btn', href: '#/new' }, 'New character'), h('button', { type: 'button', class: 'plain', onclick: importFiles }, 'Import .json'))),
    h('section', { class: 'paper pad' }, h('h2', null, 'On file'),
      list.length ? h('ul', { class: 'files' }, list.map((c) => {
        const bad = E.validate(R, c).filter((x) => x.sev === 'illegal').length;
        return h('li', null, h('a', { class: 'who', href: '#/card/' + c.id }, c.name || 'Unnamed'), h('span', { class: 'dim' }, describe(R, c)), bad ? h('span', { class: 'flag' }, h('b', { class: 'bang' }, '!'), ` ${bad}`) : null,
          h('span', { class: 'row tight' }, h('a', { href: '#/build/' + c.id + '/race' }, 'Edit'), sure('Delete', 'Delete for good?', () => { store.remove(c.id); draw(); }, 'link')));
      })) : h('p', { class: 'dim' }, 'No characters are saved in this browser.'),
      h('p', { class: 'small' }, 'Characters are saved in this browser only. Export a .json file to keep a backup or to move to another device.'))];
  }
  function opening(data) {
    const box = h('section', { class: 'paper pad' }, h('p', null, 'Reading the record…'));
    E.decodeCharacter(R, data).then((c) => {
      const d = E.derive(R, c);
      box.replaceChildren(h('h1', null, c.name || 'Unnamed'), h('p', { class: 'lead' }, describe(R, c), c.player ? `, played by ${c.player}` : ''),
        h('p', null, `Hit Points ${d.hp}, AC ${d.ac}, Speed ${d.speed} feet.`),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn', onclick: () => bring(c) }, 'Save to my characters'), h('button', { type: 'button', class: 'plain', onclick: () => { addToParty(ctx, c); location.hash = '#/gm'; } }, 'I’m the GM: add to my party')));
    }).catch((e) => box.replaceChildren(h('h1', null, 'The record can’t be read'), h('p', null, e instanceof SyntaxError ? 'This link is damaged. Ask for a new one, or for the .json file.' : e.message)));
    return box;
  }
  addEventListener('hashchange', draw);
  addEventListener('storage', () => { if (!document.querySelector('dialog')) draw(); });
  draw();
}
export function describe(R, c) {
  const r = R.race.get(c.race), he = R.heritage.get(c.heritage), k = R.cls.get(c.cls), w = k && (k.ways || []).find((x) => x.id === c.way);
  const who = he && !he.race ? (he.alias ? he.alias : he.id === 'moonborn' || he.id === 'dhampir' ? `${he.name} ${r ? r.name.toLowerCase() : ''}` : he.name.toLowerCase()) : r ? r.name.toLowerCase() : '';
  return E.cap([`level ${c.level}`, c.people, who, w ? w.name.toLowerCase() : k ? k.name.toLowerCase() : ''].filter(Boolean).join(' '));
}
function rulesPage(R) {
  return h('section', { class: 'paper pad rules' }, h('h1', null, 'House rules'), h('p', { class: 'lead' }, 'Everything else works as it does in Pathfinder 2e.'),
    R.rules.pages.map((p) => [h('h2', null, p.title), h('dl', null, p.items.map(([a, b]) => [h('dt', null, a), h('dd', null, b)]))]),
    h('h2', null, 'What a Wound does'), h('table', null, h('thead', null, h('tr', null, ['1d6', 'Wound', 'Effect'].map((x) => h('th', null, x)))), h('tbody', null, R.rules.wounds.map((w) => h('tr', null, h('td', null, w.n), h('td', null, w.name), h('td', null, w.text))))),
    h('h2', null, 'Days to heal once treated'), h('table', null, h('thead', null, h('tr', null, ['Slot', 'DC', 'Failure', 'Success', 'Critical'].map((x) => h('th', null, x)))), h('tbody', null, R.rules.healing.map((w) => h('tr', null, [w.slot, w.dc, w.fail, w.success, w.crit].map((x) => h('td', null, x)))))),
    h('h2', null, 'Gear traits'), h('dl', null, Object.entries(R.armory.traits).sort().map(([a, b]) => [h('dt', null, E.cap(a)), h('dd', null, b)])));
}
function legalPage(R) {
  const src = [...new Map([...R.feats, ...R.races.races, ...R.races.heritages].filter((x) => x.lic).map((x) => [x.src + x.lic, x])).values()];
  const names = (l) => [...new Set(src.filter((x) => x.lic === l).map((x) => 'Pathfinder ' + x.src))].sort().join('; ');
  return h('section', { class: 'paper pad' }, h('h1', null, 'Licenses'),
    h('p', null, 'Three Red Moons is an unofficial, free supplement. It isn’t published, endorsed or approved by Paizo Inc.'),
    h('h2', null, 'ORC License'), h('p', null, 'Game rules from these books are used under the ', h('a', { href: 'licenses/ORC.md' }, 'ORC License'), ', held in the Library of Congress at TX 9-307-067: ', names('ORC'), '. Their authors are credited in each book, © Paizo Inc. The Three Red Moons rules text on this site is Licensed Material under the same license. Its names, story and setting are Reserved Material.'),
    h('h2', null, 'Open Game License 1.0a'), h('p', null, 'Game rules from these older books are Open Game Content under the ', h('a', { href: 'licenses/OGL.md' }, 'Open Game License'), ': ', names('OGL'), '. Each feat on the site names the book it comes from.'),
    h('h2', null, 'Fonts'), h('p', null, 'Bevan, Anton and Old Standard are under the SIL Open Font License. Special Elite is under the Apache License 2.0.'));
}
main();
