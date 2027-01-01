import { sanitize } from './engine.js?v=1798823660';
const KEY = 'trm-characters', GM = 'trm-gm';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export function makeStore(R, onFail) {
  const tidy = (x) => { try { return sanitize(R, x); } catch { return null; } };
  const put = (k, v) => { if (!write(k, v)) onFail(); };
  return {
    all: () => Object.values(read(KEY, {})).map(tidy).filter(Boolean),
    get: (id) => { const m = read(KEY, {}); return Object.hasOwn(m, id) ? tidy(m[id]) : null; },
    save: (c) => { const m = read(KEY, {}); m[c.id] = c; put(KEY, m); },
    remove: (id) => { const m = read(KEY, {}); delete m[id]; put(KEY, m); },
    gm: () => { const g = read(GM, {}); return { level: g.level || 3, gp: g.gp ?? null, party: (g.party || []).map((p) => ({ c: tidy(p.c), accepted: Array.isArray(p.accepted) ? p.accepted : [] })).filter((p) => p.c) }; },
    saveGm: (g) => put(GM, g),
  };
}
