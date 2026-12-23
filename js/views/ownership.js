import { D, h, head, sec, mgr, cls, pl, need, sum, top, desc, asc, group, neat, plural, some, dec, money, teamWeek, gwLink, tableOf, remember } from '../lib.js';
import { bars } from '../charts.js';

export default async function ({ q }) {
  const [squads, { spells }] = await Promise.all([need('squads'), need('moves')]);
  const at = g => { const o = new Map(); for (const [m, team] of Object.entries(squads.gws[g])) for (const p of team) { const x = o.get(p.p) || { p: p.p, own: [], start: [], cap: [], pts: p.pts }; x.own.push(+m); if (p.mult) x.start.push(+m); if (p.flag === 1) x.cap.push(+m); o.set(p.p, x); } return [...o.values()]; };
  const start = D.gws.includes(+q.get('week')) ? +q.get('week') : D.last, body = h('div');

  const draw = g => {
    remember({ week: g === D.last ? '' : g });
    const all = at(g), n = Object.keys(squads.gws[g]).length, most = desc(all, x => x.own.length * 100 + x.cap.length * 10 + x.pts / 100).slice(0, 12), diff = desc(all.filter(x => x.own.length <= 2 && x.start.length), x => x.pts).slice(0, 10);
    body.replaceChildren(h('div', { class: 'cols two' },
      h('div', {}, h('h3', {}, 'Most owned'), bars(most.map(x => ({ v: x.own.length, text: `${x.own.length} of ${n}`, label: [pl(x.p), h('span', { class: 'sub' }, ` ${D.p[x.p].club}`)], sub: `${plural(x.pts, 'point')}. Started by ${x.start.length}${x.cap.length ? `, captain for ${x.cap.length}` : ''}.` })), { max: n })),
      h('div', { class: 'gap' }, h('h3', {}, 'Differentials'), h('p', { class: 'note' }, 'Best scores from players that only one or two teams owned, and at least one started.'),
        h('ul', { class: 'moves' }, diff.map(x => h('li', {}, h('span', { class: 'big num' }, x.pts), h('div', {}, h('b', {}, pl(x.p)), h('div', { class: 'sub' }, x.own.map((m, i) => [i ? ', ' : '', mgr(m), x.start.includes(m) ? '' : ' (benched)'])))))))));
  };
  const sel = h('div', { class: 'stepper' }, h('select', { 'aria-label': 'Gameweek', on: { change: e => draw(+e.target.value) } }, [...D.gws].reverse().map(g => h('option', { value: g, selected: g === start }, `Gameweek ${g}`))));
  draw(start);

  // whole season
  const backers = [...group(spells, s => s.p)].map(([p, a]) => ({ p, a, teams: [...new Set(a.map(s => s.m))] })), solo = backers.filter(x => x.teams.length === 1).map(x => ({ p: x.p, m: x.teams[0], counted: sum(x.a, s => s.counted), owned: sum(x.a, s => s.owned) }));
  const every = backers.filter(x => x.teams.length === D.managers.length), widest = top(backers, x => x.teams.length), lone = desc([...group(solo, x => x.m)].map(([m, a]) => ({ m, a: desc(a, x => x.counted), pts: sum(a, x => x.counted) })), x => x.pts);
  const nowAll = at(D.last), chief = top(nowAll, x => x.own.length), never = desc(Object.values(D.p).filter(p => !p.owned), p => p.points).slice(0, 8);
  return [
    head('League ownership', `${chief.length > 1 ? `${chief.length} players share top billing` : `${D.p[chief[0].p].name} is in ${chief[0].own.length} of ${D.managers.length} teams`}`, [`The league has owned ${plural(backers.length, 'player')} this season, not counting Free Hit squads. ${solo.length} of them have only ever had one backer. `, every.length ? [some(every, x => pl(x.p)), ` ${every.length > 1 ? 'have' : 'has'} been owned by everyone.`] : [some(widest, x => pl(x.p)), ` ${widest.length > 1 ? 'have' : 'has'} been owned by the most teams, with ${widest[0].teams.length}.`]]),
    sec('Who owns whom', 'Squads as picked for the chosen week, including Free Hit squads.', sel, body),
    sec('Only they believed', 'Players that one team, and no other, has owned at any point this season. Figures are points that counted for them. Free Hit squads are ignored.',
      h('ul', { class: 'rows solo' }, lone.map(x => h('li', {}, h('div', { class: 'top' }, mgr(x.m), h('span', { class: 'big num' }, x.pts)), h('p', { class: 'small names' }, x.a.map((s, i) => [i ? ', ' : '', pl(s.p), ` ${s.counted}`])))))),
    sec('The ones that got away', 'Highest scorers that no one in this league has owned.', tableOf([{ t: 'Player' }, { t: 'Price', c: 'r' }, { t: 'Points', c: 'r' }, { t: 'FPL owners', c: 'r' }], never.map(p => [[pl(p.id), h('span', { class: 'sub' }, ` ${p.club}`)], money(p.now), h('b', {}, p.points), `${dec(p.global)}%`]))),
  ];
}
