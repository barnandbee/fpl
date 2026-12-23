import { D, h, head, sec, mgr, pl, need, sum, mean, top, low, desc, asc, group, neat, sign, plural, some, dec, money, teamWeek, gwLink, pairHref, int } from '../lib.js';
import { valueIn } from './transfers.js';

export default async function () {
  const [{ transfers, spells }, squads] = await Promise.all([need('moves'), need('squads')]);
  // Teams that have made no transfers sit out any award that doing nothing would win.
  const busy = D.managers.filter(m => !m.idle), inPlay = m => !D.managers[m].idle, W = D.weekly.filter(r => inPlay(r.m)), n = D.gws.length;
  const plain = transfers.filter(t => valueIn(t, 'netHeld') != null), val = t => valueIn(t, 'netHeld');
  const out = [];
  const give = (title, winners, body) => winners?.length && out.push(h('article', {}, h('h2', {}, title), h('p', { class: 'who' }, some(winners, m => mgr(m))), h('p', {}, body)));
  const uniq = a => [...new Set(a)];

  if (plain.length) {
    const a = top(plain, val), b = low(plain, val), say = t => [pl(t.in), ' for ', pl(t.out), ' in ', teamWeek(t.gw, t.m)];
    give('Best transfer', uniq(a.map(t => t.m)), [some(a, say), `. Worth ${sign(val(a[0]))} points over ${plural(a[0].held, 'week')}, after hits.`]);
    give('Worst transfer', uniq(b.map(t => t.m)), [some(b, say), `. ${sign(val(b[0]))} points over ${plural(b[0].held, 'week')}, after hits.`]);
  }
  const bench = top(W.filter(r => r.chip !== 'bboost'), r => r.bench);
  give('Bench disaster', uniq(bench.map(r => r.m)), [`${bench[0].bench} points left unused in `, some(bench, r => teamWeek(r.gw, r.m)), `. The team that did play scored ${bench[0].net}.`]);
  const cap = top(busy, m => mean(m.weeks, r => r.capTotal));
  give('Captaincy genius', cap, `${dec(mean(cap[0].weeks, r => r.capTotal))} captain points a week, the best in the league. ${sum(cap[0].weeks, r => r.capTotal)} in all.`);
  const flop = top(busy, m => m.weeks.filter(r => r.capBase <= 2).length / m.n);
  give('Armband curse', flop, `${flop[0].weeks.filter(r => r.capBase <= 2).length} captains out of ${flop[0].n} scored 2 or fewer before doubling.`);
  const still = low(busy, m => m.transfers);
  give('Most stubborn manager', still, `${plural(still[0].transfers, 'transfer')} in ${plural(still[0].n, 'gameweek')}, the fewest of anyone who has made one.`);
  const hits = top(busy, m => m.hits);
  if (hits[0].hits) give('Cannot leave it alone', hits, [`${hits[0].hits} points spent on extra transfers. Their ordinary moves came out ${sign(sum(plain.filter(t => t.m === hits[0].i), val))} overall, after paying for them.`]);
  const miss = top(busy, m => mean(m.weeks, r => r.missed));
  give('Hindsight award', miss, `${dec(mean(miss[0].weeks, r => r.missed))} points a week short of the best team in their own squad.`);
  const wild = top(busy, m => m.bestWeek - m.worstWeek);
  give('Rollercoaster', wild, `A best week of ${wild[0].bestWeek} and a worst of ${wild[0].worstWeek}: ${wild[0].bestWeek - wild[0].worstWeek} points apart.`);
  const solo = [...group(spells, s => s.p).values()].filter(a => new Set(a.map(s => s.m)).size === 1 && inPlay(a[0].m)).map(a => ({ p: a[0].p, m: a[0].m, v: sum(a, s => s.counted) })), loner = solo.length ? top(solo, x => x.v) : [];
  if (loner.length) give('Lone wolf', uniq(loner.map(x => x.m)), [`${loner[0].v} points from `, some(loner, x => pl(x.p)), ', whom no one else has ever owned.']);
  // longest run of head-to-head wins over one opponent
  const runs = [];
  for (const a of busy) for (const b of busy) if (a !== b) { let c = 0, from = 0; for (const g of D.gws) { const x = a.weeks.find(r => r.gw === g), y = b.weeks.find(r => r.gw === g); if (x && y && x.net > y.net) { if (!c++) from = g; runs.push({ a, b, c, from, to: g }); } else c = 0; } }
  if (runs.length) { const r = top(runs, x => x.c); give('Living rent-free', uniq(r.map(x => x.a)), [some(r, x => [h('a', { href: pairHref(x.a, x.b) }, `Beat ${x.b.name}`), ` ${x.c} weeks running, GW${x.from} to GW${x.to}`], 2), '.']); }
  const lucky = top(busy, m => sum(squads.subs.filter(s => s.m === m.i), s => s.gain) / m.n), saved = squads.subs.filter(s => s.m === lucky[0].i);
  if (saved.length) give('Saved by the bench', lucky, `${plural(sum(saved, s => s.gain), 'point')} from ${plural(saved.length, 'automatic substitution')}.`);
  // the one award for inactivity, given only to teams marked as fair game
  const idle = D.managers.filter(m => m.idle && m.joke);
  if (idle.length) { const r = top(idle, m => m.bank), m = r[0]; give('Savings account of the year', r, `${money(m.bank)} in the bank and ${plural(m.transfers, 'transfer')} in ${plural(m.n, 'gameweek')}. ${m.bank === Math.max(...D.managers.map(x => x.bank)) ? 'The most cash of any team.' : ''}`); }

  return [
    head('Awards', 'Honours, of a kind', `${out.length} awards after ${n} gameweeks. They are worked out from the data and can change hands every week.`),
    h('section', {}, h('div', { class: 'honours' }, out)),
    D.managers.some(m => m.idle) && h('p', { class: 'note' }, 'Teams that have made no transfers are left out of awards that doing nothing would win.'),
  ];
}
