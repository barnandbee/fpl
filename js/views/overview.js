import { D, h, head, sec, mgr, club, gwLink, teamWeek, pl, int, sign, plural, week, top, low, desc, some, tableOf, need, mean, dec, cls, chip, pairHref, nth } from '../lib.js';
import { live } from '../live.js';
import { edition, text, HACK } from '../stories.js';

export function movement(n) {
  if (n == null) return h('span', { class: 'mv muted' }, 'new');
  if (!n) return h('span', { class: 'mv muted' }, h('span', { 'aria-hidden': 'true' }, '–'), h('span', { class: 'sr' }, 'no change'));
  return h('span', { class: `mv ${n > 0 ? 'up' : 'down'}` }, h('span', { 'aria-hidden': 'true' }, n > 0 ? '▲' : '▼'), h('span', { class: 'sr' }, n > 0 ? 'up ' : 'down '), Math.abs(n));
}

/** The lead story: who is top, and how that changed. */
function headline() {
  const now = week(D.last), leaders = now.filter(r => r.rank === 1);
  if (leaders.length > 1) return ['Level at the top'];
  const me = leaders[0], second = Math.max(...now.filter(r => r.rank > 1).map(r => r.total)), gap = me.total - second;
  const before = me.move == null ? null : me.rank + me.move, name = D.managers[me.m].name;
  return before > 1 ? `${name} go top by ${gap}` : `${name} stay top by ${gap}`;
}

export default async function () {
  const now = week(D.last), byRank = [...now].sort((a, b) => a.rank - b.rank);
  const [squads, L, { splash }] = await Promise.all([need('squads'), live(), edition(D.last)]), ahead = L && top(L.teams, t => t.net);
  const winners = top(now, r => r.net), lead = byRank[0], chasers = byRank.filter(r => r.rank === byRank.find(x => x.rank > 1)?.rank);
  const swing = D.last > D.gws[0] && chasers[0] ? (() => { const a = D.managers[lead.m].weeks.find(r => r.gw === D.last - 1), b = D.managers[chasers[0].m].weeks.find(r => r.gw === D.last - 1); return a && b ? a.total - b.total : null; })() : null;

  const stand = [some(winners, r => mgr(r.m)), ` ${winners.length > 1 ? 'shared' : 'won'} `, gwLink(D.last, `gameweek ${D.last}`), ` with ${winners[0].net}. `,
    chasers.length && [some(chasers, r => mgr(r.m)), ` ${chasers.length > 1 ? 'are' : 'are'} ${plural(lead.total - chasers[0].total, 'point')} back`, swing != null && (swing < 0 ? `, having led by ${-swing} a week ago` : swing === 0 ? ', having been level a week ago' : `, against ${swing} a week ago`), '.']];

  const rows = byRank.map(r => {
    const m = D.managers[r.m];
    return h('tr', {}, h('td', { class: 'pos big' }, r.rank), h('td', {}, h('div', { class: 'named' }, club(m), movement(r.move))),
      h('td', { class: 'r' }, teamWeek(D.last, m, r.net), r.chip && h('span', { class: 'wide small muted' }, ` ${''}`)),
      h('td', { class: 'r wide' }, dec(mean(m.weeks, w => w.net))), h('td', { class: 'r wide' }, dec(mean(m.weeks.slice(-5), w => w.net))), h('td', { class: 'r wide' }, m.won), h('td', { class: 'r wide' }, int(m.overall)),
      h('td', { class: 'r muted' }, r.gap ? `−${r.gap}` : 'Leader'), h('td', { class: 'r big' }, int(r.total)));
  });
  const th = (t, c) => h('th', { scope: 'col', class: c }, t);
  const league = h('table', { class: 'league' }, h('caption', { class: 'sr' }, `League table after gameweek ${D.last}`),
    h('thead', {}, h('tr', {}, th(h('span', { class: 'sr' }, 'Position')), th('Team and movement'), th('Week', 'r'), th('Per week', 'r wide'), th('Last 5', 'r wide'), th('Weeks won', 'r wide'), th('World rank', 'r wide'), th('Behind', 'r'), th('Points', 'r'))), h('tbody', {}, rows));

  // records
  const all = D.weekly, wins = top(D.managers, m => m.won), best = top(all, r => r.net), worst = low(all, r => r.net), topWeeks = top(D.managers, m => m.top);
  const capped = top(all, r => r.capTotal), bench = top(all.filter(r => r.chip !== 'bboost'), r => r.bench), climb = top(all.filter(r => r.move != null), r => r.move);
  const gaps = D.gws.map(g => { const a = desc(week(g), r => r.net); return { gw: g, v: a[0].net - a.at(-1).net, a: a[0], b: a.at(-1) }; }), wide = top(gaps, x => x.v);
  const at = r => [mgr(r.m), ', ', teamWeek(r.gw, r.m)];
  const brief = (n, title, body) => h('li', {}, h('span', { class: 'big num' }, n), h('div', {}, h('h3', {}, title), h('div', {}, body)));
  const late = D.managers.filter(m => m.start > D.gws[0]);

  return [
    head(`After gameweek ${D.last}`, headline(), stand),
    h('a', { class: 'scoop', href: `#/report/${D.last}` },
      h('span', { class: 'flag' }, h('span', {}, HACK.paper), h('span', {}, `Gameweek ${D.last} report`)),
      h('strong', {}, splash.title), h('span', { class: 'intro' }, text(splash.body)),
      h('span', { class: 'filed' }, h('img', { src: HACK.face, alt: '', width: 64, height: 64 }), h('span', {}, 'By ', h('b', {}, HACK.name), h('small', {}, HACK.job)), h('span', { class: 'press' }, 'Read the full report'))),
    L && h('p', { class: 'asof' }, h('a', { class: 'go', href: '#/live' }, `Gameweek ${L.gw} so far`), ' ', L.matches.some(x => x[4] !== 'todo') ? `${some(ahead, t => t.m.name).flat(9).join('')} ${ahead.length > 1 ? 'are level' : 'lead'} on ${ahead[0].net}, with ${L.matches.filter(x => x[4] === 'done').length} of ${L.matches.length} matches finished.` : 'Line-ups are in.'),
    h('p', { class: 'reads' }, h('a', { class: 'go', href: '#/odds' }, 'Title odds'), h('a', { class: 'go', href: '#/awards' }, 'The trophy cabinet')),
    h('div', { class: 'cols lead' },
      sec('The table', null, league, late.length > 0 && h('p', { class: 'note' }, late.map(m => `${m.name} joined in gameweek ${m.start}, so their total covers ${plural(m.n, 'week')}. `), h('span', { class: 'small' }, 'Arrows show places gained or lost since last week.'))),
      sec('Records', 'Weekly scores are after transfer hits.', h('ul', { class: 'briefs' },
        brief(best[0].net, 'Highest score', some(best, at)),
        brief(worst[0].net, 'Lowest score', some(worst, at)),
        brief(wins[0].won, wins.length > 1 ? 'Most weeks won, shared' : 'Most weeks won', some(wins, m => mgr(m), 4)),
        brief(topWeeks[0].top, 'Most weeks in first place', some(topWeeks, m => mgr(m))),
        brief(capped[0].capTotal, 'Biggest captain score', some(capped, r => [pl(r.scapId), ' for ', at(r)], 2)),
        brief(bench[0].bench, 'Most points left on a bench', some(bench, at)),
        brief(climb[0].move, 'Biggest one-week climb, in places', some(climb, at, 2)),
        brief(wide[0].v, 'Biggest gap between first and last in a week', some(wide, x => [gwLink(x.gw), ', ', h('a', { href: pairHref(x.a.m, x.b.m) }, `${x.a.net} against ${x.b.net}`)], 2))))),
  ];
}
