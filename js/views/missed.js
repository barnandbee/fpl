import { D, h, head, sec, mgr, pl, need, sum, mean, top, desc, asc, group, neat, sign, plural, some, dec, teamWeek, asTable, int, chip } from '../lib.js';
import { bars } from '../charts.js';

export default async function () {
  const { subs } = await need('squads');
  const T = D.managers.map(m => ({ m, real: mean(m.weeks, r => r.gross), best: mean(m.weeks, r => r.best), missed: mean(m.weeks, r => r.missed), bench: mean(m.weeks, r => r.bench), benchTot: m.bench, eff: sum(m.weeks, r => r.gross) / sum(m.weeks, r => r.best) }));
  const sharp = top(T, x => x.eff)[0], waste = top(T, x => x.missed)[0];
  const perfect = desc(T, x => x.best), now = desc(T, x => x.real);
  const weeks = desc(D.weekly, r => r.missed).slice(0, 7), benches = desc(D.weekly.filter(r => r.chip !== 'bboost'), r => r.bench).slice(0, 7), exact = D.weekly.filter(r => r.missed === 0);
  const res = desc(D.managers.map(m => { const a = subs.filter(x => x.m === m.i); return { m, n: a.length, v: sum(a, x => x.gain) }; }), x => x.v / x.m.n), topSubs = desc(subs, x => x.gain).slice(0, 7);
  return [
    head('What might have been', `${waste.m.name} leave the most behind`, [`They miss ${dec(waste.missed)} points a week against the best team they could have picked from their own 15. `, mgr(sharp.m), ` come closest to perfect, collecting ${Math.round(sharp.eff * 100)}% of what was there.`]),
    sec('Actual against best possible', 'Points per week before hits. The pale bar is the best legal team and captain from the same 15 players, picked with hindsight.',
      bars(perfect.map(x => ({ m: x.m, v: x.real, ghost: x.best, text: `−${dec(x.missed)}`, label: mgr(x.m), sub: `${dec(x.real)} of a possible ${dec(x.best)}` }))),
      h('p', { class: 'note' }, perfect[0].m === now[0].m ? [`With perfect selection every week, `, mgr(perfect[0].m), ' would still have the best weekly average.'] : ['With perfect selection every week, ', mgr(perfect[0].m), ' would have the best weekly average, not ', mgr(now[0].m), '.'], ' Averages are used because not everyone has played every week.')),
    h('div', { class: 'cols two' },
      sec('Worst single weeks', 'Biggest gap between the score and the best possible.', h('ul', { class: 'moves' }, weeks.map(r => h('li', {}, h('span', { class: 'big num down' }, `−${r.missed}`), h('div', {}, mgr(r.m), h('div', { class: 'sub' }, teamWeek(r.gw, r.m), `, ${r.gross} scored, ${r.best} possible`))))),
        h('p', { class: 'note' }, exact.length ? [`Perfect weeks: `, some(exact, r => [mgr(r.m), ' ', teamWeek(r.gw, r.m)]), '.'] : 'No one has managed a perfect week.')),
      sec('Best benches', 'Points scored by players left on the bench. Bench Boost weeks do not count.', h('ul', { class: 'moves' }, benches.map(r => h('li', {}, h('span', { class: 'big num' }, r.bench), h('div', {}, mgr(r.m), h('div', { class: 'sub' }, teamWeek(r.gw, r.m), `, scored ${r.net}`))))))),
    sec('Points left on the bench', 'Average per week, with the season total underneath. Auto-subs are not included, because those points counted.',
      bars(desc(T, x => x.bench).map(x => ({ m: x.m, v: x.bench, text: dec(x.bench), label: mgr(x.m), sub: `${x.benchTot} in ${plural(x.m.n, 'week')}` })))),
    h('div', { class: 'cols two' },
      sec('Auto-sub rescues', 'Points gained when a bench player replaced someone who did not play, per week.', bars(res.map(x => ({ m: x.m, v: x.v / x.m.n, text: dec(x.v / x.m.n), label: mgr(x.m), sub: `${plural(x.v, 'point')} from ${plural(x.n, 'substitution')}` })))),
      sec('Best rescues', null, h('ul', { class: 'moves' }, topSubs.map(x => h('li', {}, h('span', { class: 'big num up' }, sign(x.gain)), h('div', {}, h('b', {}, pl(x.in)), ' for ', pl(x.out), h('div', { class: 'sub' }, mgr(x.m), ', ', teamWeek(x.gw, x.m)))))))),
  ];
}
