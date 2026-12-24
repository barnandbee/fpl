import { D, h, head, sec, mgr, cls, pl, need, sum, top, desc, group, plural, some, dec, money, teamWeek, gwLink, figs, asTable, sign, int } from '../lib.js';
import { columns } from '../charts.js';

const ROLE = { GKP: 'Goalkeeper', DEF: 'Defender', MID: 'Midfielder', FWD: 'Forward' };

export default async function ({ args }) {
  const p = D.p[args[0]];
  if (!p) throw new Error('This player has not featured in the league.');
  const [hist, { spells, transfers }, squads] = await Promise.all([need('player-weeks'), need('moves'), need('squads')]);
  const H = hist[p.id] || [], at = Object.fromEntries(H.map(x => [x.gw, x])), mine = spells.filter(s => s.p === p.id);
  const teams = desc([...group(mine, s => s.m)].map(([m, a]) => ({ m, a, counted: sum(a, s => s.counted), cap: sum(a, s => s.captained), bench: sum(a, s => s.benched) })), x => x.counted), n = D.gws.length, best = H.length ? top(H, x => x.pts) : [];
  const owners = Object.entries(squads.gws[D.last]).filter(([, t]) => t.some(x => x.p === p.id)).length, pc = g => `${(g - D.gws[0]) / n * 100}%`;
  const free = [...new Set(D.gws.flatMap(g => D.managers.filter(m => m.weeks.find(r => r.gw === g)?.chip === 'freehit' && squads.gws[g][m.i].some(x => x.p === p.id)).map(m => `${g}|${m.i}`)))].map(x => x.split('|').map(Number));
  return [
    head(`${ROLE[p.pos]}, ${D.clubs[p.club]}`, p.name, [`${plural(p.points, 'point')} this season, ${dec(p.ppg)} a game. `, best[0]?.pts > 0 && [`Best week: ${best[0].pts} in `, some(best, x => gwLink(x.gw)), '. '], p.full !== p.name && `Full name: ${p.full}.`]),
    figs([['Price', money(p.now), p.change ? `${sign(p.change)} this season` : 'no change'], ['Per £1m', dec(p.ppm), 'points'], ['Owned here', `${owners} of ${D.managers.length}`, `${dec(p.global)}% of all FPL`], ['Goals', p.goals], ['Assists', p.assists], ['Clean sheets', p.cs]]),
    sec('Points by week', null, columns({ label: `${p.name}, points by gameweek`, items: D.gws.map(g => ({ gw: g, v: at[g]?.pts ?? null, x: at[g] })), tip: d => [h('span', { class: 't' }, `Gameweek ${d.gw}`), d.x ? [h('span', { class: 'row' }, h('b', {}, d.v), `points${d.x.opp ? `, ${d.x.opp}` : ''}`), h('span', { class: 'row' }, h('b', {}, d.x.mins), 'minutes'), (d.x.goals || d.x.assists) ? h('span', { class: 'row' }, h('b', {}, d.x.goals + d.x.assists), `goals and assists`) : null] : 'Did not play', h('a', { href: `#/gw/${d.gw}` }, 'Open this week')] }),
      asTable([{ t: 'GW' }, { t: 'Opponent' }, { t: 'Mins', c: 'r' }, { t: 'Points', c: 'r' }], [...H].reverse().map(x => [gwLink(x.gw), x.opp || 'Not known', x.mins, h('b', {}, x.pts)]))),
    sec('Who has owned them', mine.length ? 'Bars show the weeks in each squad. The figure is points that counted for that team, with captaincy doubled.' : 'No one in this league.',
      mine.length > 0 && [h('ul', { class: 'rows' }, teams.map(t => h('li', {}, h('div', { class: 'top' }, mgr(t.m), h('span', { class: 'big num' }, t.counted)),
        h('div', { class: `spell ${cls(t.m)}`, 'aria-hidden': 'true' }, t.a.map(s => h('i', { style: { left: pc(s.from), width: `calc(${(s.to - s.from + 1) / n * 100}% - 2px)` } }))),
        h('div', { class: 'sub' }, t.a.map((s, i) => [i ? ' and ' : '', teamWeek(s.from, t.m), s.to > s.from ? [' to ', teamWeek(s.to, t.m)] : '', ` at ${money(s.buy)}`]), t.cap ? `. Wore the armband ${t.cap === 1 ? 'once' : `${t.cap} times`}` : '', t.bench ? `. ${plural(t.bench, 'point')} left on the bench` : '', '.')))),
      h('div', { class: 'axis', 'aria-hidden': 'true' }, h('span', {}, `GW${D.gws[0]}`), h('span', {}, `GW${D.last}`))],
      free.length > 0 && h('p', { class: 'note' }, 'Also in a Free Hit squad: ', free.map(([g, m], i) => [i ? ', ' : '', mgr(m), ' ', teamWeek(g, m)]), '.')),
  ];
}
