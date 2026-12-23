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
export const mgr = (m, label) => h('a', { class: 'mgr', href: `#/manager/${M(m).slug}` }, key(m), h('span', {}, label || M(m).name));
export const gwLink = (g, label) => h('a', { href: `#/gw/${g}` }, label || `GW${g}`);
export const teamWeek = (g, m, label) => h('a', { href: `#/gw/${g}/${M(m).slug}` }, label || `GW${g}`);
export const pl = (id, label) => id == null ? 'No one' : h('a', { href: `#/player/${id}` }, label || D.p[id]?.name || 'Unknown');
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
