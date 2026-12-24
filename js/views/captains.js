import { D, h, head, sec, mgr, cls, pl, need, sum, mean, top, desc, asc, group, neat, sign, plural, some, dec, teamWeek, chip, CHIP, week, nth, tableOf, asTable } from '../lib.js';
import { dotRows } from '../charts.js';

export default async function () {
  const [{ chips }, squads] = await Promise.all([need('moves'), need('squads')]);
  const avg = desc(D.managers.map(m => ({ m, v: mean(m.weeks, r => r.capTotal), tot: sum(m.weeks, r => r.capTotal) })), x => x.v), best = top(avg, x => x.v);
  // scapId is whoever wore the armband in the end; capId is who was picked. They differ only when the captain did not play.
  const W = D.weekly.filter(r => r.scapId), stood = r => r.scapId !== r.capId, vices = W.filter(stood);
  const used = desc([...group(D.weekly, r => r.capId)].map(([id, a]) => { const on = a.filter(r => r.scapId === r.capId); return { id, n: a.length, out: a.length - on.length, base: on.length ? mean(on, r => r.capBase) : null, teams: new Set(a.map(r => r.m)).size }; }), x => x.n);
  // the best a captain could have scored: the top scorer among the players who counted
  const bestIn = r => Math.max(...squads.gws[r.gw][r.m].filter(p => p.mult).map(p => p.pts));
  const right = desc(D.managers.map(m => ({ m, n: m.weeks.filter(r => r.scapId && r.capBase === bestIn(r)).length })), x => x.n / x.m.n);
  const pick = r => h('li', {}, h('span', { class: 'big num' }, r.capTotal), h('div', {}, h('b', {}, pl(r.scapId)), h('div', { class: 'sub' }, mgr(r.m), ', ', teamWeek(r.gw, r.m), r.capMult === 3 ? ', Triple Captain' : '', stood(r) && [', vice-captain, as ', pl(r.capId), ' did not play'])));
  // several teams often share a captain in the same week, so show each player and week once
  const byPick = a => [...group(a, r => `${r.gw}-${r.scapId}-${r.capMult}`).values()];
  const pickRow = a => a.length === 1 ? pick(a[0]) : h('li', {}, h('span', { class: 'big num' }, a[0].capTotal), h('div', {}, h('b', {}, pl(a[0].scapId)), `, GW${a[0].gw}`, h('div', { class: 'sub' }, a.map((r, i) => [i ? ', ' : '', mgr(r.m), stood(r) && ' (vice)']))));
  const worstBy = asc(W, r => (r.capBase - bestIn(r)) * (r.capMult - 1)).slice(0, 7);

  const rowsOf = k => desc(chips.filter(c => c.chip === k), c => c.gained ?? (c.net - mean(week(c.gw), r => r.net)));
  const over = c => c.net - mean(week(c.gw), r => r.net), played = new Set(chips.map(c => c.m)), none = D.managers.filter(m => !played.has(m.i));
  const about = { '3xc': 'The extra captain’s share: what a normal captain would not have earned.', bboost: 'Points from the four bench players.', freehit: 'No exact return, so this is the score against the league average that week.', wildcard: 'No exact return, so this is the score against the league average that week. The benefit is meant to last longer.' };
  const topChip = top(chips.filter(c => c.gained != null), c => c.gained);

  return [
    head('Captains and chips', `${best[0].m.name} get the most from the armband`, [`They average ${dec(best[0].v)} captain points a week. `, pl(used[0].id), ` has been picked as captain ${used[0].n} times across the league, more than anyone else.`]),
    sec('Captain points by team', 'Each dot is one gameweek, after doubling or tripling. The upright line is the average. Teams are in order of average. ' + `If a captain does not play, the vice-captain’s score counts instead, which has happened ${vices.length === 1 ? 'once' : `${vices.length} times`}. A captain who plays and scores 0 keeps the armband.`,
      dotRows({ label: 'Captain points by team and gameweek', rows: avg.map(x => ({ m: x.m, avg: x.v, note: `${dec(x.v)} a week`, items: x.m.weeks.map(r => ({ v: r.capTotal, r })) })), tip: (d, r) => [h('span', { class: 't' }, `${r.m.name}, GW${d.r.gw}`), h('span', { class: 'row' }, h('b', {}, d.v), d.r.scapId ? `${D.p[d.r.scapId].name}${stood(d.r) ? ', vice-captain' : ''}${d.r.capMult === 3 ? ', tripled' : ''}` : 'No captain played'), h('a', { href: `#/gw/${d.r.gw}/${r.m.slug}` }, 'Open line-up')] }),
      asTable([{ t: 'Team' }, { t: 'Total', c: 'r' }, { t: 'Per week', c: 'r' }, { t: 'Weeks', c: 'r' }], avg.map(x => [mgr(x.m), x.tot, dec(x.v), x.m.n]))),
    h('div', { class: 'cols two' },
      sec('Best captain picks', 'Points after the multiplier.', h('ul', { class: 'moves' }, byPick(desc(W, r => r.capTotal)).slice(0, 7).map(pickRow))),
      sec('Worst captain picks', 'Ranked by points missed against the best player in the same team, had they worn the armband.', h('ul', { class: 'moves' }, worstBy.map(r => { const b = bestIn(r), who = squads.gws[r.gw][r.m].filter(p => p.mult && p.pts === b)[0]; return h('li', {}, h('span', { class: 'big num down' }, sign((r.capBase - b) * (r.capMult - 1))), h('div', {}, h('b', {}, pl(r.scapId)), ` ${r.capBase}, not `, pl(who.p), ` ${b}`, h('div', { class: 'sub' }, mgr(r.m), ', ', teamWeek(r.gw, r.m), stood(r) && [', vice-captain, as ', pl(r.capId), ' did not play']))); }))),
    ),
    h('div', { class: 'cols two' },
      sec('Right call', 'Weeks when the player wearing the armband was the top scorer in the team.', tableOf([{ t: 'Team' }, { t: 'Right', c: 'r' }, { t: 'Weeks', c: 'r' }, { t: 'Rate', c: 'r' }], right.map(x => [mgr(x.m), h('b', {}, x.n), x.m.n, `${Math.round(x.n / x.m.n * 100)}%`]))),
      sec('Most trusted captains', 'Times picked as captain, with points per week before doubling. Weeks when they did not play are left out of the average.', tableOf([{ t: 'Player' }, { t: 'Picked', c: 'r' }, { t: 'Teams', c: 'r' }, { t: 'Points', c: 'r' }], used.slice(0, 10).map(x => [[pl(x.id), x.out > 0 && h('span', { class: 'sub' }, ` ${x.out === x.n ? 'never played' : `missed ${x.out}`}`)], h('b', {}, x.n), x.teams, x.base == null ? '–' : dec(x.base)])))),
    sec('What each chip returned', [chips.length ? [plural(chips.length, 'chip'), ' played so far. '] : 'No chips played yet. ', topChip[0] && ['Best return: ', some(topChip, c => [CHIP[c.chip], ' by ', mgr(c.m), `, +${c.gained}`]), '. '], none.length > 0 && [some(none, m => mgr(m), 5), ` ${none.length > 1 ? 'have' : 'has'} not played one.`]],
      h('div', { class: 'cols two' }, Object.keys(about).filter(k => rowsOf(k).length).map(k => h('div', { class: 'block' }, h('h3', {}, CHIP[k]), h('p', { class: 'note' }, about[k]), h('ul', { class: 'moves' }, rowsOf(k).map(c => h('li', {}, h('span', { class: `big num ${(c.gained ?? over(c)) < 0 ? 'down' : ''}` }, sign(c.gained ?? over(c), c.gained == null ? 1 : undefined)), h('div', {}, mgr(c.m), h('div', { class: 'sub' }, teamWeek(c.gw, c.m), `, scored ${c.net}, ${nth(c.gwRank)} that week`))))))))),
  ];
}
