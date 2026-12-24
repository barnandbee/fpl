import { D, h, head, sec, mgr, crest, by, cls, gwLink, pl, need, bySlug, top, desc, sum, sign, plural, some, pairHref, dec, group, tableOf, asTable, POS } from '../lib.js';
import { columns } from '../charts.js';

const rec = (a, b) => D.h2h.find(r => r.a === a.i && r.b === b.i);
const share = r => (r.won + r.drawn / 2) / r.played;

function grid() {
  const total = m => { const r = D.h2h.filter(x => x.a === m.i); return { m, w: sum(r, x => x.won), d: sum(r, x => x.drawn), l: sum(r, x => x.lost) }; };
  const all = D.managers.map(total), king = top(all, t => (t.w + t.d / 2) / (t.w + t.d + t.l))[0];
  const uneven = top(D.h2h.filter(r => r.won > r.lost), r => share(r)), late = D.managers.filter(m => m.start > D.gws[0]);
  const cell = (a, b) => {
    if (a === b) return h('td', { class: 'self' }, h('span', { class: 'sr' }, 'Same team'));
    const r = rec(a, b), k = share(r) - .5, tone = k >= 0 ? 'var(--up)' : 'var(--down)';
    return h('td', {}, h('a', { href: pairHref(a, b), style: { '--tone': tone, '--amt': `${Math.round(Math.abs(k) * 90)}%` }, 'aria-label': `${a.name} against ${b.name}: won ${r.won}, drew ${r.drawn}, lost ${r.lost}` }, h('span', { class: 'short' }, `${r.won}–${r.lost}`), h('span', { class: 'full' }, `${r.won}–${r.drawn}–${r.lost}`)));
  };
  const hd = m => h('a', { href: `#/manager/${m.slug}`, 'aria-label': m.name }, h('span', { class: `key ${cls(m)}` }), m.tag);
  return [
    head('Head to head', `${king.m.name} have the best record`, [`Each week, every team plays every other team on points after hits. We work this out ourselves: it is not an official FPL league. `, mgr(king.m), ` have won ${king.w} of ${king.w + king.d + king.l}.`]),
    sec('The coupon', ['Read across: a team’s wins and losses against the team above. Green is a winning record, orange a losing one. Tap a square for the full story.'],
      h('table', { class: 'coupon h2h' }, h('caption', { class: 'sr' }, 'Head-to-head records, row team first'),
        h('thead', {}, h('tr', {}, h('td'), D.managers.map(m => h('th', { scope: 'col' }, hd(m))))),
        h('tbody', {}, D.managers.map(a => h('tr', {}, h('th', { scope: 'row' }, h('a', { href: `#/manager/${a.slug}`, 'aria-label': a.name }, h('span', { class: `key ${cls(a)}` }), h('span', { class: 'short' }, a.tag), h('span', { class: 'full' }, a.name))), D.managers.map(b => cell(a, b)))))),
      h('p', { class: 'note' }, h('span', { class: 'phone' }, 'Squares show wins and losses; draws are on the pair’s own page. '), late.map(m => `${m.name} joined in gameweek ${m.start} and have played ${m.n} each. `))),
    h('div', { class: 'cols two' },
      sec('Overall', 'All opponents combined.', tableOf([{ t: 'Team' }, { t: 'Won', c: 'r' }, { t: 'Drawn', c: 'r' }, { t: 'Lost', c: 'r' }, { t: 'Win rate', c: 'r' }], desc(all, t => t.w / (t.w + t.d + t.l)).map(t => [mgr(t.m), t.w, t.d, t.l, `${Math.round(t.w / (t.w + t.d + t.l) * 100)}%`]))),
      sec('Most one-sided', null, h('ul', { class: 'briefs' }, desc(D.h2h.filter(r => r.won > r.lost), r => share(r) + r.diff / 1e5).slice(0, 5).map(r => h('li', {}, h('a', { class: 'big num', href: pairHref(r.a, r.b) }, `${r.won}–${r.drawn}–${r.lost}`), h('div', {}, mgr(r.a), ' over ', mgr(r.b), h('div', { class: 'sub' }, `${r.diff >= 0 ? sign(r.diff) : sign(r.diff)} points overall`))))))),
  ];
}

async function pair(a, b) {
  const r = rec(a, b), squads = await need('squads');
  const games = D.gws.map(g => { const x = a.weeks.find(w => w.gw === g), y = b.weeks.find(w => w.gw === g); return { gw: g, x, y, v: x && y ? x.net - y.net : null }; }), played = games.filter(g => g.v != null);
  const ids = (g, m) => squads.gws[g][m.i].map(p => p.p), both = g => { const s = new Set(ids(g, b)); return ids(g, a).filter(p => s.has(p)); };
  const now = both(D.last), often = new Map(); for (const g of played) for (const p of both(g.gw)) often.set(p, (often.get(p) || 0) + 1);
  const bigA = top(played, g => g.v), bigB = top(played, g => -g.v);
  const verdict = r.won === r.lost ? `${a.name} and ${b.name} are level` : r.won > r.lost ? `${a.name} lead ${b.name}` : `${b.name} lead ${a.name}`;
  const pick = (m, other, first) => h('select', { 'aria-label': first ? 'First team' : 'Second team', on: { change: e => { const n = bySlug(e.target.value); location.hash = first ? pairHref(n, other) : pairHref(other, n); } } }, D.managers.filter(x => x !== other).map(x => h('option', { value: x.slug, selected: x === m }, x.name)));
  const biggest = (g, w, l) => g[0] && (g[0].v !== 0) ? h('li', {}, h('span', { class: 'big num' }, Math.abs(g[0].v)), h('div', {}, h('h3', {}, `Biggest ${w.name} win`), some(g, x => [gwLink(x.gw), ` (${w === a ? x.x.net : x.y.net}–${w === a ? x.y.net : x.x.net})`]))) : null;
  return [
    head([h('a', { href: '#/h2h' }, 'Head to head')], verdict, null),
    h('div', { class: 'duel' }, h('div', {}, crest(a, 72), mgr(a), ' ', by(a)), h('div', { class: 'score' }, `${r.won}–${r.lost}`, h('small', {}, `${plural(r.drawn, 'draw')}`)), h('div', {}, crest(b, 72), mgr(b), ' ', by(b))),
    h('div', { class: 'stepper two' }, pick(a, b, true), pick(b, a, false)),
    sec('Week by week', `Winning margin. Up is a ${a.name} win, down is a ${b.name} win.`,
      columns({ label: `Margin between ${a.name} and ${b.name}`, items: games, height: 210, tone: false, m: null, tip: g => [h('span', { class: 't' }, `Gameweek ${g.gw}`), g.v == null ? `Only one of them was in the league` : [h('span', { class: 'row' }, h('i', { class: cls(a) }), h('b', {}, g.x.net), a.name), h('span', { class: 'row' }, h('i', { class: cls(b) }), h('b', {}, g.y.net), b.name)], h('a', { href: `#/gw/${g.gw}` }, 'Open this week')], pair: [a, b] }),
      asTable([{ t: 'GW' }, { t: a.name, c: 'r' }, { t: b.name, c: 'r' }, { t: 'Margin', c: 'r' }, { t: 'Shared', c: 'r' }], [...played].reverse().map(g => [gwLink(g.gw), g.x.net, g.y.net, sign(g.v), both(g.gw).length]))),
    h('div', { class: 'cols two' },
      sec('Extremes', null, h('ul', { class: 'briefs' }, bigA[0].v > 0 && biggest(bigA, a), bigB[0].v < 0 && biggest(bigB, b), h('li', {}, h('span', { class: 'big num' }, Math.abs(r.diff)), h('div', {}, h('h3', {}, 'Points between them'), r.diff ? [`In favour of `, mgr(r.diff > 0 ? a : b), ` over ${plural(r.played, 'week')}`] : 'Dead level')))),
      sec('Shared players', `${dec(r.shared)} of 15 in common in an average week.`,
        h('h3', {}, `Both own now (${now.length})`), h('p', { class: 'names' }, now.length ? now.map((p, i) => [i ? ', ' : '', pl(p)]) : 'No one.'),
        h('h3', { style: { 'margin-top': '1rem' } }, 'Shared for longest'), h('p', { class: 'names' }, desc([...often], x => x[1]).slice(0, 6).map(([p, n], i) => [i ? ', ' : '', pl(p), ` (${n})`])))),
  ];
}

export default function ({ args }) {
  if (!args[0]) return grid();
  const [a, b] = args.map(bySlug);
  if (!a || !b || a === b) throw new Error('Pick two different teams.');
  return pair(a, b);
}
