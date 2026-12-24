import { D, h, s, add, head, sec, mgr, crest, by, cls, gwLink, pl, chip, need, week, row, bySlug, top, low, desc, some, plural, int, sign, figs, CHIP, neat } from '../lib.js';
import { bars } from '../charts.js';

function stepper(gw, team) {
  const url = g => `#/gw/${g}${team ? `/${team.slug}` : ''}`, ok = g => D.gws.includes(g) && (!team || team.weeks.some(r => r.gw === g));
  const step = (g, t, name) => ok(g) ? h('a', { href: url(g), 'aria-label': name }, t) : h('span', { class: 'off', 'aria-hidden': 'true' }, t);
  return h('div', { class: 'stepper' }, step(gw - 1, '←', 'Previous gameweek'),
    h('select', { 'aria-label': 'Gameweek', on: { change: e => { location.hash = url(e.target.value); } } }, D.gws.filter(ok).map(g => h('option', { value: g, selected: g === gw }, `Gameweek ${g}`))), step(gw + 1, '→', 'Next gameweek'));
}

function overview(gw) {
  const rows = [...week(gw)].sort((a, b) => a.gwRank - b.gwRank || a.rank - b.rank), w = D.weekOf[gw], win = top(rows, r => r.net), lose = low(rows, r => r.net);
  const missing = D.managers.filter(m => !m.weeks.some(r => r.gw === gw)), beat = rows.filter(r => r.vsAvg > 0).length;
  const names = win.map(r => D.managers[r.m].name);
  return [
    head(`Gameweek ${gw}`, win.length > 2 ? `${win.length} teams tie on ${win[0].net}` : `${names.join(' and ')} ${win.length > 1 ? 'share it' : 'win it'} with ${win[0].net}`,
      [some(lose, r => mgr(r.m)), ` finished last on ${lose[0].net}. The FPL average was ${w.average}, and ${beat} of ${rows.length} teams beat it.`]),
    stepper(gw),
    h('p', { class: 'reads' }, h('a', { class: 'go', href: `#/report/${gw}` }, 'Read the back page')),
    sec('Scores', 'After hits. Tap a team to see its line-up.', bars(rows.map(r => ({
      m: r.m, v: r.net, label: [h('a', { class: 'mgr club', href: `#/gw/${gw}/${D.managers[r.m].slug}` }, crest(r.m, 26), h('span', {}, D.managers[r.m].name, ' ', by(r.m))), ' ', chip(r.chip)],
      sub: [`Captain `, pl(r.scapId ?? r.capId), ` ${r.capTotal}`, r.scapId !== r.capId && [' (', pl(r.capId), ' did not play)'], `. Bench ${r.bench}.`, r.hit > 0 && ` Hit −${r.hit}.`],
    }))), missing.length > 0 && h('p', { class: 'note' }, some(missing, m => m.name), missing.length > 1 ? ' had not joined yet.' : ' had not joined yet.')),
    sec('Captains this week', null, captains(rows)),
  ];
}
function captains(rows) {
  const by = new Map();
  for (const r of rows) { const k = r.scapId ?? 'none'; by.set(k, [...(by.get(k) || []), r]); }
  return h('ul', { class: 'briefs' }, desc([...by], ([, a]) => a[0].capBase).map(([id, a]) => h('li', {}, h('span', { class: 'big num' }, a[0].capBase), h('div', {}, h('b', {}, id === 'none' ? 'No captain played' : pl(id)), h('div', { class: 'names small' }, a.map((r, i) => [i ? ', ' : '', mgr(r.m), r.capMult === 3 && ' (×3)', r.scapId && r.scapId !== r.capId && [' (vice, as ', pl(r.capId), ' did not play)']]))))));
}

/** One player on the pitch. The figure is what counted towards the score. */
function man(p, opp, { sub, off, bench, m }) {
  const q = D.p[p.p], cap = p.mult > 1, pts = bench ? p.pts : p.pts * p.mult;
  const tag = cap ? (p.mult === 3 ? '×3' : p.flag === 2 ? 'V' : 'C') : p.flag === 1 ? 'C' : p.flag === 2 ? 'V' : sub ? '↑' : off ? '↓' : null;
  const say = `${q.name}, ${plural(pts, 'point')}${cap ? `, ${p.flag === 2 ? 'vice-captain, took over as captain' : 'captain'}, ${p.pts} times ${p.mult}` : ''}${sub ? ', came off the bench' : ''}${off ? ', subbed off' : ''}, ${p.mins} minutes, ${opp || 'opponent unknown'}`;
  return h('a', { class: `man ${cls(m)}${cap ? ' cap' : ''}`, href: `#/player/${p.p}`, 'aria-label': say }, h('span', { class: 'pts' }, neat(pts)), tag && h('span', { class: 'badge' }, tag), h('span', { class: 'nm' }, q.name), h('span', { class: 'op' }, p.mins ? opp : `${opp || ''} 0 mins`));
}
function markings() {
  return s('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, [s('path', { d: 'M22 0V15H78V0M37 0V6H63V0M0 100H100' }), s('ellipse', { cx: 50, cy: 100, rx: 15, ry: 11 })]);
}

async function lineUp(gw, m) {
  const r = row(gw, m.i);
  if (!r) return [head(m.name, `Not in the league in gameweek ${gw}`, [`${m.name} joined in `, gwLink(m.start), '.'])];
  const [sq, hist] = await Promise.all([need('squads'), need('player-weeks')]);
  const team = sq.gws[gw][m.i], subs = sq.subs.filter(x => x.gw === gw && x.m === m.i), opp = p => hist[p]?.find(x => x.gw === gw)?.opp;
  const xi = team.filter(p => p.slot <= 11), bench = team.filter(p => p.slot > 11), lines = ['GKP', 'DEF', 'MID', 'FWD'].map(k => xi.filter(p => D.p[p.p].pos === k));
  const best = top(team.filter(p => p.mult), p => p.pts * p.mult), boost = r.chip === 'bboost';
  const others = [...week(gw)].sort((a, b) => a.gwRank - b.gwRank);
  return [
    head([gwLink(gw, `Gameweek ${gw}`), ' line-up'], `${m.name} score ${r.net}`, [some(best, p => pl(p.p)), ` ${best.length > 1 ? 'each ' : ''}returned ${best[0].pts * best[0].mult}. `, r.hit > 0 && `The score includes a −${r.hit} hit. `, r.chip && `${CHIP[r.chip]} played. `, mgr(m, 'Team page')]),
    stepper(gw, m),
    figs([['Week rank', r.gwRank, `of ${others.length}`], ['League rank', r.rank, r.move ? `${r.move > 0 ? 'up' : 'down'} ${Math.abs(r.move)}` : 'no change'], ['v FPL average', sign(r.vsAvg)], ['Bench', r.bench, 'points unused'], ['Best possible', r.best, 'from these 15'], ['Transfers', r.transfers, r.hit ? `−${r.hit} hit` : 'no hit']]),
    h('section', {}, h('h2', {}, lines.slice(1).map(x => x.length).join('-')), h('p', { class: 'note' }, 'C is the captain, whose points are multiplied. V is the vice-captain, who takes over only if the captain does not play. ↑ came off the bench. Tap a player for their season.'),
      h('div', { class: 'pitch' }, markings(), lines.map(l => h('div', { class: 'line-up' }, l.map(p => man(p, opp(p.p), { m, sub: subs.some(x => x.in === p.p) }))))),
      h('div', { class: 'bench' }, h('h3', {}, boost ? 'Bench, all counted' : 'Bench'), h('div', { class: 'line-up' }, bench.map(p => man(p, opp(p.p), { m, bench: true, off: subs.some(x => x.out === p.p) }))))),
    sec('Other line-ups this week', null, h('p', { class: 'names' }, others.filter(x => x.m !== m.i).map((x, i) => [i ? ' · ' : '', h('a', { class: 'mgr', href: `#/gw/${gw}/${D.managers[x.m].slug}` }, h('span', { class: `key ${cls(x.m)}` }), h('span', {}, `${D.managers[x.m].name} ${x.net}`))]))),
  ];
}

export default async function ({ args }) {
  const gw = args[0] ? Number(args[0]) : D.last;
  if (!D.gws.includes(gw)) throw new Error('That gameweek has not been played yet.');
  if (!args[1]) return overview(gw);
  const m = bySlug(args[1]);
  if (!m) throw new Error('There is no team with that name.');
  return lineUp(gw, m);
}
