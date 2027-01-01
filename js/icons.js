// Small line icons, drawn for this site.
const NS = 'http://www.w3.org/2000/svg';
const P = {
  home: 'M4 11 12 4l8 7M6 10v10h12V10M10 20v-6h4v6', hammer: 'M5 20l8-8M11 6l7 7 2-2-7-7-4 1zM14 9l-3 3', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20c0-4 3-6 7-6s7 2 7 6',
  race: 'M12 21v-8M12 13c-5 0-6-3-6-5s2-5 6-5 6 3 6 5-1 5-6 5zM12 17l3-2', background: 'M5 21V9a7 7 0 0 1 14 0v12zM12 2v19M5 12h14', class: 'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14',
  plus: 'M12 5v14M5 12h14', upload: 'M12 16V4M7 9l5-5 5 5M5 20h14', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5', left: 'M19 12H5M11 6l-6 6 6 6', right: 'M5 12h14M13 6l6 6-6 6', x: 'M6 6l12 12M18 6 6 18', swap: 'M4 8h13M14 5l3 3-3 3M20 16H7M10 13l-3 3 3 3',
  skills: 'M12 3l7 4v5c0 5-3 7-7 9-4-2-7-4-7-9V7zM9 12l2 2 4-4', bag: 'M6 9h12l1 11H5zM9 9V7a3 3 0 0 1 6 0v2', feats: 'M12 4l2.5 5 5.5.8-4 3.9 1 5.5-5-2.6-5 2.6 1-5.5-4-3.9 5.5-.8z', details: 'M4 6h5v5H4zM4 14h5v5H4zM12 7h8M12 10h5M12 15h8M12 18h5', notes: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7M9 7h3',
};
function svg(cls, box, ...paths) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', box); s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true'); for (const [d, c] of paths) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); if (c) p.setAttribute('class', c); s.append(p); } return s; }
export const icon = (n) => svg('ic', '0 0 24 24', [P[n]]);
const dia = (x) => `M${x} 10l7-7 7 7-7 7z`;
/** One, two or three diamonds, a hollow one for a free action, an arrow for a reaction. */
export function glyph(act) {
  if (!act || /^passive/i.test(act)) return null;
  const n = (act.match(/^[123](?=$|,| or | action)/) || [])[0]; let s;
  if (n) s = svg('act', `0 0 ${8 + 9 * n} 20`, ...Array.from({ length: +n }, (_, i) => [dia(1 + i * 9)]));
  else if (/^free/i.test(act)) s = svg('act', '0 0 17 20', [dia(1.5), 'hollow']);
  else if (/^reaction/i.test(act)) s = svg('act', '0 0 20 20', ['M4 15c7 2 12-1 12-5s-5-5-9-4M10 2 6 6l5 3', 'hollow']);
  else return null;
  s.setAttribute('aria-hidden', 'false'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', n ? `${n} action${n > 1 ? 's' : ''}` : act.toLowerCase()); return s;
}
