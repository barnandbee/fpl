// Data loading, small DOM helpers and the links that join the sections together.

const NS = 'http://www.w3.org/2000/svg';

function build(el, attrs, kids) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'on') for (const [e, f] of Object.entries(v)) el.addEventListener(e, f);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
export function add(el, kids) {
  for (const k of [kids].flat(9)) if (k != null && k !== false) el.append(k.nodeType ? k : String(k));
  return el;
}
export const h = (tag, attrs, ...kids) => build(document.createElement(tag), attrs, kids);
export const s = (tag, attrs, ...kids) => build(document.createElementNS(NS, tag), attrs, kids);

// ---------- data ----------
export const D = {};
const cache = {};

const table = ({ cols, rows }) => rows.map(r => Object.fromEntries(cols.map((c, i) => [c, r[i]])));

async function json(name, opts) {
  const r = await fetch(`data/${name}.json${D.version ? `?v=${D.version}` : ''}`, opts);
  if (!r.ok) throw new Error(`${name} did not load (${r.status})`);
  return r.json();
}

export async function loadCore() {
  const c = await json('core', { cache: 'no-cache' });
  Object.assign(D, c);
  D.weekly = table(c.weekly);
  D.h2h = table(c.h2h);
  D.managers.forEach((m, i) => { m.i = i; m.weeks = D.weekly.filter(r => r.m === i); m.n = m.weeks.length; m.idle = m.transfers === 0; });
  D.last = D.gws.at(-1);
  D.leader = D.managers[0];
  D.weekOf = Object.fromEntries(D.weeks.map(w => [w.gw, w]));
  D.players = await need('players');
}

export function need(name) {
  return cache[name] ??= json(name).then(j => {
    if (name === 'players') { D.clubs = j.clubs; D.p = Object.fromEntries(table(j).map(p => [p.id, p])); return Object.values(D.p); }
    if (name === 'moves') return { transfers: table(j.transfers), spells: table(j.spells), chips: table(j.chips) };
    if (name === 'squads') {
      const gws = {};
      for (const [g, ms] of Object.entries(j.gws)) { gws[g] = {}; for (const [m, rows] of Object.entries(ms)) gws[g][m] = table({ cols: j.cols, rows }); }
      return { gws, subs: j.subs.map(([gw, m, into, out, gain]) => ({ gw, m, in: into, out, gain })) };
    }
    if (name === 'player-weeks') return Object.fromEntries(Object.entries(j.rows).map(([p, rows]) => [p, table({ cols: j.cols, rows })]));
    return j;
  }).catch(e => { delete cache[name]; throw e; });
}

export const row = (gw, m) => D.managers[m].weeks.find(r => r.gw === gw);
export const bySlug = slug => D.managers.find(m => m.slug === slug);
export const week = gw => D.weekly.filter(r => r.gw === gw);

/** Each FPL month so far. Only teams that played every week of it are ranked. */
export function months() {
  return [...group(D.months, x => x[0])].map(([name, a]) => {
    const gws = a.map(x => x[1]), played = gws.filter(g => D.gws.includes(g));
    const rows = desc(D.managers.map(m => ({ m, w: m.weeks.filter(r => played.includes(r.gw)) })).filter(x => played.length && x.w.length === played.length).map(x => ({ m: x.m, w: x.w, pts: sum(x.w, r => r.net) })), x => x.pts);
    return { name, gws, played, done: played.length === gws.length, rows, win: rows.length ? top(rows, x => x.pts).map(x => x.m) : [], out: D.managers.filter(m => played.length && !rows.some(x => x.m === m)) };
  }).filter(x => x.played.length);
}

/** Past seasons in which at least this many of the teams had an FPL side. */
const ENOUGH = 5;
export function seasons() {
  const all = D.managers.flatMap(m => m.past.map(([season, pts, world]) => ({ season, m, pts, world })));
  return asc([...group(all, x => x.season)], x => x[0].slice(0, 4)).filter(([, a]) => a.length >= ENOUGH).map(([season, a]) => {
    const rows = desc(a, x => x.pts).map(x => ({ ...x, pos: 1 + a.filter(y => y.pts > x.pts).length }));
    return { season, rows, champs: rows.filter(x => x.pos === 1).map(x => x.m), last: low(rows, x => x.pts).map(x => x.m) };
  });
}

// ---------- sums ----------
export const sum = (a, f = x => x) => a.reduce((t, x) => t + (f(x) || 0), 0);
export const mean = (a, f = x => x) => a.length ? sum(a, f) / a.length : 0;
export const desc = (a, f) => [...a].sort((x, y) => f(y) - f(x));
export const asc = (a, f) => [...a].sort((x, y) => f(x) - f(y));
/** Everything tied for the highest value, so shared records are never credited to one team. */
export function top(a, f) { const m = Math.max(...a.map(f)); return a.filter(x => f(x) === m); }
export const low = (a, f) => top(a, x => -f(x));
export const group = (a, f) => { const o = new Map(); for (const x of a) { const k = f(x); o.has(k) ? o.get(k).push(x) : o.set(k, [x]); } return o; };

// ---------- words ----------
export const int = n => Math.round(n).toLocaleString('en-GB');
export const dec = (n, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toFixed(d).replace('-', '−');
export const neat = n => { const x = Math.round(n * 10) / 10; return (x === Math.round(x) ? String(x) : dec(x)).replace('-', '−'); };
export const sign = (n, d) => (n > 0 ? '+' : '') + (d == null ? neat(n) : dec(n, d));
export const money = n => `£${dec(n)}m`;
/** A chance, without ever claiming a certainty the simulation cannot support. */
export const pct = n => n <= 0 ? 'under 0.1%' : n >= 100 ? 'over 99.9%' : n < 1 || n > 99 ? `${dec(n)}%` : `${Math.round(n)}%`;
export const plural = (n, one, many = one + 's') => `${typeof n === 'number' ? int(n) : n} ${n === 1 ? one : many}`;
export const nth = n => n + (['st', 'nd', 'rd'][((n + 90) % 100 - 10) % 10 - 1] || 'th');
export const short = n => n >= 1e6 ? `${dec(n / 1e6)}m` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : int(n);
export const CHIP = { bboost: 'Bench Boost', '3xc': 'Triple Captain', freehit: 'Free Hit', wildcard: 'Wildcard' };
export const CHIP_TAG = { bboost: 'BB', '3xc': 'TC', freehit: 'FH', wildcard: 'WC' };
export const POS = { GKP: 'Goalkeepers', DEF: 'Defenders', MID: 'Midfielders', FWD: 'Forwards' };
export function list(a, end = 'and') {
  const out = [];
  a.forEach((x, i) => { if (i) out.push(i === a.length - 1 ? ` ${end} ` : ', '); out.push(x); });
  return out;
}
/** Names a few, then counts the rest. */
export const some = (a, f, max = 3) => a.length <= max ? list(a.map(f)) : [a.slice(0, max - 1).flatMap((x, i) => i ? [', ', f(x)] : [f(x)]), ` and ${a.length - max + 1} more`];

// ---------- links ----------
const M = m => typeof m === 'number' ? D.managers[m] : m;
export const cls = m => `c${M(m).colour}`;
export const key = m => h('span', { class: `key ${cls(m)}`, 'aria-hidden': 'true' });
/** The team's crest. A team without one yet gets a plain shield in its colour. */
export const crest = (m, size = 30) => {
  m = M(m);
  return m.crest ? h('img', { class: 'crest', src: `crests/${m.slug}.svg`, alt: '', width: Math.round(size / 1.2), height: size, style: { height: `${size / 16}rem` } })
    : s('svg', { class: `crest ${cls(m)}`, viewBox: '0 0 200 240', 'aria-hidden': 'true', style: { height: `${size / 16}rem` } }, s('path', { d: 'M20 16H180V118C180 174 140 206 100 232C60 206 20 174 20 118Z', fill: 'var(--c)', stroke: 'var(--ink)', 'stroke-width': 8 }), s('text', { x: 100, y: 140, 'text-anchor': 'middle', fill: 'var(--paper)', style: { font: '80px "League Gothic",sans-serif' } }, m.tag));
};
/** The manager's initials, so people know whose team it is. */
export const by = m => h('small', { class: 'by' }, h('span', { class: 'sr' }, 'managed by '), M(m).by);
/** Crest and name together, for tables and lists with room for it. */
export const club = (m, size = 30) => h('a', { class: 'mgr club', href: `#/manager/${M(m).slug}` }, crest(m, size), h('span', {}, M(m).name, ' ', by(m)));
export const mgr = (m, label) => h('a', { class: 'mgr', href: `#/manager/${M(m).slug}` }, key(m), h('span', {}, label || M(m).name));
export const gwLink = (g, label) => h('a', { href: `#/gw/${g}` }, label || `GW${g}`);
export const teamWeek = (g, m, label) => h('a', { href: `#/gw/${g}/${M(m).slug}` }, label || `GW${g}`);
// someone new to the league has no page until their first week is counted
export const pl = (id, label) => id == null ? 'No one' : D.p[id] ? h('a', { href: `#/player/${id}` }, label || D.p[id].name) : h('span', {}, label || 'Unknown');
export const pairHref = (a, b) => `#/h2h/${M(a).slug}/${M(b).slug}`;
export const chip = c => c ? h('span', { class: 'chip' }, CHIP[c]) : null;

// ---------- page furniture ----------
export const head = (kicker, title, stand) => [h('p', { class: 'kicker' }, kicker), h('h1', { tabindex: '-1' }, title), stand && h('p', { class: 'stand' }, stand)];
export const sec = (title, note, ...kids) => h('section', {}, h('h2', {}, title), note && h('p', { class: 'note' }, note), kids);
export const figs = items => h('dl', { class: 'figs', style: { '--n': items.length } }, items.map(([k, v, x]) => h('div', {}, h('dt', {}, k), h('dd', {}, v, x && h('small', {}, x)))));

export function tableOf(cols, rows, cl) {
  return h('table', { class: cl },
    h('thead', {}, h('tr', {}, cols.map(c => h('th', { scope: 'col', class: c.c }, c.t)))),
    h('tbody', {}, rows.map(r => h('tr', {}, r.map((v, i) => h('td', { class: cols[i].c }, v))))));
}
export const asTable = (cols, rows) => h('details', { class: 'data' }, h('summary', {}, 'Show as a table'), h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Data table' }, tableOf(cols, rows)));

/** Buttons where one is chosen. Calls draw with the choice, now and on every change. */
export function choose(label, options, start, draw) {
  const btns = options.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(v === start), on: { click: () => { btns.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === v))); draw(v); } } }, t));
  return h('div', { class: 'ctl' }, h('span', {}, label), h('div', { class: 'seg', role: 'group', 'aria-label': label }, btns));
}

/** Changes the address without reloading the page, so the view can be shared. */
export function remember(params) {
  const [path, q] = location.hash.split('?');
  const u = new URLSearchParams(q);
  for (const [k, v] of Object.entries(params)) v ? u.set(k, v) : u.delete(k);
  history.replaceState(null, '', path + (u.size ? `?${u}` : ''));
}
