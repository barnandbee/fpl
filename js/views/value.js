import { D, h, head, sec, mgr, cls, pl, need, sum, top, low, desc, asc, group, choose, remember, neat, sign, plural, some, money, dec, asTable, int, POS } from '../lib.js';
import { bars, scatter } from '../charts.js';

export default async function ({ q }) {
  const { spells } = await need('moves');
  const n = D.gws.length, choices = [3, 5, 8].filter(x => x <= n), out = h('div', { class: 'cols two' });
  // the same player bought by several teams appears once, with the best (or worst) owner named
  const item = ([s, also]) => h('li', {}, h('span', { class: 'big num' }, dec(s.perGwM, 2)), h('div', {}, h('b', {}, pl(s.p)), `, ${money(s.buy)}`,
    h('div', { class: 'sub' }, mgr(s.m), `, GW${s.from}${s.to > s.from ? `–${s.to}` : ''}, ${s.initial ? 'in the first squad' : 'transferred in'}. ${plural(s.points, 'point')}, ${neat(s.perGw)} a week.`, also ? ` Also owned by ${plural(also, 'other team')}.` : '')));
  const pickOne = (a) => { const seen = new Map(); for (const s of a) seen.has(s.p) ? seen.get(s.p)[1].add(s.m) : seen.set(s.p, [s, new Set()]); return [...seen.values()].map(([s, x]) => { x.delete(s.m); return [s, x.size]; }); };
  const draw = k => {
    remember({ weeks: k === 5 ? '' : k });
    const ok = spells.filter(s => s.owned >= k);
    out.replaceChildren(h('div', {}, h('h3', {}, 'Best'), h('ul', { class: 'moves' }, pickOne(desc(ok, s => s.perGwM)).slice(0, 8).map(item))), h('div', { class: 'gap' }, h('h3', {}, 'Worst'), h('ul', { class: 'moves' }, pickOne(asc(ok, s => s.perGwM - s.buy * s.owned / 1e6)).slice(0, 8).map(item))));
  };
  const start = choices.includes(+q.get('weeks')) ? +q.get('weeks') : choices.includes(5) ? 5 : choices.at(-1) || 1;
  const seg = choose('Owned for at least', choices.map(x => [x, `${x} weeks`]), start, draw); draw(start);

  const P = Object.values(D.p), owned = P.filter(p => p.owned), pts = P;
  const bestVal = top(owned, p => p.ppm)[0], name = [...new Set([...desc(owned, p => p.points).slice(0, 7), ...desc(owned, p => p.ppm).slice(0, 6), ...desc(owned, p => p.now).slice(0, 5), ...asc(owned.filter(p => p.now >= 7), p => p.points).slice(0, 4)])];
  const up = desc(owned.filter(p => p.change > 0), p => p.change).slice(0, 8), down = asc(owned.filter(p => p.change < 0), p => p.change).slice(0, 8);
  const cap = Math.max(...up.map(p => p.change), ...down.map(p => -p.change), .1);
  const change = p => ({ v: p.change, text: `${p.change > 0 ? '+' : '−'}£${dec(Math.abs(p.change))}m`, label: pl(p.id), sub: `${money(p.start)} to ${money(p.now)}. ${p.ownersNow ? `Owned by ${p.ownersNow} now.` : 'No owners now.'}` });
  const rich = top(D.managers, m => m.value);
  // price movement while each team held a player
  const gain = D.managers.map(m => ({ m, v: sum(spells.filter(s => s.m === m.i), s => (s.still ? D.p[s.p].now : s.sell ?? s.buy) - s.buy) }));
  const trader = top(gain, x => Math.round(x.v * 10));

  return [
    head('Value', `${bestVal.name} gives the most for the money`, [pl(bestVal.id), ` has ${bestVal.points} points at ${money(bestVal.now)}, the best rate of anyone owned in this league. The most valuable squad belongs to `, some(rich, m => mgr(m)), `, at ${money(rich[0].value)}.`]),
    sec('Best and worst buys', 'Points per week for each £1m paid, while the player was owned. Bench weeks count, because the money was still spent. Level scores are ordered by cost.', seg, out),
    sec('Price against points', 'Each dot is a player, at today’s price. Higher and further left is better value. Solid dots have been owned in this league; hollow ones have not. Tap for details.',
      scatter({ points: pts.map(p => ({ x: p.now, y: p.points, name: p.name, p, fill: p.owned })), name: name.map(p => ({ x: p.now, y: p.points, name: p.name, id: p.id })), label: 'Players by price and points', xName: 'Price now, £m', yName: 'Season points',
        tip: d => [h('span', { class: 't' }, `${d.p.name}, ${d.p.club}`), h('span', { class: 'row' }, h('b', {}, d.p.points), 'points'), h('span', { class: 'row' }, h('b', {}, money(d.p.now)), 'now'), h('span', { class: 'row' }, h('b', {}, d.p.ppm), 'points per £1m'), h('a', { href: `#/player/${d.p.id}` }, 'Open player')] }),
      asTable([{ t: 'Player' }, { t: 'Price', c: 'r' }, { t: 'Points', c: 'r' }, { t: 'Per £1m', c: 'r' }], desc(owned, p => p.ppm).slice(0, 30).map(p => [pl(p.id), dec(p.now), p.points, dec(p.ppm)]))),
    h('div', { class: 'cols two' },
      sec('Biggest price rises', 'Since the start of the season, among players this league has owned.', bars(up.map(change), { tone: true, max: cap })),
      sec('Biggest price falls', 'Same measure, the other way.', down.length ? bars(down.map(change).map(d => ({ ...d, v: d.v })), { tone: true, min: -cap }) : h('p', {}, 'None yet.'))),
    sec('Made and lost on prices', ['Change in price of every player while each team held them, in £m. Sold players count at the price received. ', some(trader, x => mgr(x.m)), ` ${trader.length > 1 ? 'have' : 'has'} done best.`],
      bars(desc(gain, x => x.v).map(x => ({ m: x.m, v: x.v, text: `${x.v < -.04 ? '−' : x.v > .04 ? '+' : ''}£${dec(Math.abs(x.v))}m`, label: mgr(x.m) })))),
  ];
}
