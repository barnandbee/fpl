import { D, h, head, sec, club, mgr, pl, need, desc, top, low, some, sign, int, dec, choose, remember, tableOf, plural, neat } from '../lib.js';
import { bars } from '../charts.js';

const IFS = {
  untouched: ['Never touched it', 'Everyone keeps the squad, captain and bench order from their first week. No transfers and no chips.'],
  nocaptain: ['No captains', 'Nobody’s score is doubled or tripled.'],
  nohits: ['No hits', 'Extra transfers are free.'],
};
export default async function ({ q }) {
  const x = await need('extras'), T = D.managers.map((m, i) => ({ m, ...x.whatif[i], luck: x.luck[i], real: 1 + x.whatif.filter(y => y.actual > x.whatif[i].actual).length }));
  const busy = T.filter(t => !t.m.idle), gain = t => t.actual - t.untouched, least = busy.length ? low(busy, gain) : [], most = busy.length ? top(busy, gain) : [];
  const holder = h('div'), start = IFS[q.get('if')] ? q.get('if') : 'untouched';
  const draw = k => {
    remember({ if: k === 'untouched' ? '' : k });
    const rows = desc(T, t => t[k]).map(t => ({ t, pos: 1 + T.filter(y => y[k] > t[k]).length }));
    holder.replaceChildren(h('p', { class: 'note' }, IFS[k][1]), tableOf([{ t: '' }, { t: 'Team' }, { t: 'Real place', c: 'r' }, { t: 'Change', c: 'r' }, { t: 'Points', c: 'r' }],
      rows.map(({ t, pos }) => [h('span', { class: 'big' }, pos), club(t.m), t.real, h('span', { class: t[k] > t.actual ? 'up' : t[k] < t.actual ? 'down' : 'muted' }, t[k] === t.actual ? '0' : sign(t[k] - t.actual)), h('b', { class: 'big' }, int(t[k]))])));
  };
  const seg = choose('What if', Object.entries(IFS).map(([k, v]) => [k, v[0]]), start, draw); draw(start);
  const L = desc(T, t => t.luck.total), week = desc(T, t => t.m.won - t.luck.deserved), late = D.managers.filter(m => m.start > D.gws[0]);
  const title = least.length ? (gain(least[0]) > 0 ? `${least[0].m.name}: ${plural(least[0].m.transfers, 'transfer')}, ${plural(gain(least[0]), 'point')} better off` : `${least[0].m.name} should have left it alone`) : 'Luck and what ifs';
  return [
    head('Luck and what ifs', title, least.length ? [`That is against leaving their first squad untouched all season, chips included. `, some(most, t => mgr(t.m)), ` ${most.length > 1 ? 'have' : 'have'} gained the most from managing: ${plural(gain(most[0]), 'point')}.`] : null),
    sec('The table that never was', null, seg, holder, late.length > 0 && h('p', { class: 'note' }, late.map(m => `${m.name} joined in gameweek ${m.start}, so “first squad” means that one. `))),
    sec('Who has been lucky', 'Points from goals, assists and clean sheets, against what the chances behind them were worth to an average player. Captains count double. Good finishers beat the odds too, so a plus is part luck and part taste.',
      bars(L.map(t => ({ m: t.m, v: t.luck.total, text: sign(Math.round(t.luck.total)), label: club(t.m), sub: [`Goals ${sign(Math.round(t.luck.goals))}, assists ${sign(Math.round(t.luck.assists))}, clean sheets ${sign(Math.round(t.luck.sheets))}. `, t.luck.most[0] && ['Luckiest pick ', pl(t.luck.most[0][0]), ` (${sign(Math.round(t.luck.most[0][1]))})`], t.luck.least[0] && [', unluckiest ', pl(t.luck.least[0][0]), ` (${sign(Math.round(t.luck.least[0][1]))}).`]] })))),
    sec('Weeks won against weeks deserved', 'Deserved wins count how often each score would have won a typical week. A high score is wasted when someone else has a higher one.',
      tableOf([{ t: 'Team' }, { t: 'Won', c: 'r' }, { t: 'Deserved', c: 'r' }, { t: 'Luck', c: 'r' }], week.map(t => { const d = t.m.won - t.luck.deserved; return [club(t.m), t.m.won, dec(t.luck.deserved), h('b', { class: Math.abs(d) < .05 ? '' : d > 0 ? 'up' : 'down' }, Math.abs(d) < .05 ? '0' : sign(d, 1))]; }))),
  ];
}
