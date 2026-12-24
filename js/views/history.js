import { D, h, head, sec, club, mgr, cls, seasons, group, desc, asc, top, low, sum, mean, some, list, plural, int, nth, tableOf, short } from '../lib.js';
import { prize } from '../prizes.js';
import { arcs } from '../arcs.js';
import { s, crest, by } from '../lib.js';

/** Finishing places as a line: the top of the box is first, the bottom is last. */
function climb(c) {
  const w = 320, H = 64, p = 8, n = c.r.length, X = i => n < 2 ? w / 2 : p + i * (w - 2 * p) / (n - 1), Y = x => p + (x.n < 2 ? 0 : (x.pos - 1) / (x.n - 1)) * (H - 2 * p);
  return h('div', { class: `climb ${cls(c.m)}` }, s('svg', { viewBox: `0 0 ${w} ${H}`, role: 'img', 'aria-label': `Finishing places: ${c.r.map(x => `${x.season}, ${nth(x.pos)} of ${x.n}`).join('; ')}` },
    s('line', { class: 'grid', x1: 0, x2: w, y1: p, y2: p }), s('line', { class: 'grid', x1: 0, x2: w, y1: H - p, y2: H - p }), s('path', { class: 'line', d: c.r.map((x, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(x).toFixed(1)}`).join('') }),
    c.r.map((x, i) => s('circle', { cx: X(i).toFixed(1), cy: Y(x).toFixed(1), r: x.pos === 1 || x.last ? 5.5 : 3, class: x.pos === 1 ? 'gold' : x.last ? 'wood' : 'dot' }))),
    h('div', { class: 'axis' }, h('span', {}, c.r[0].season), n > 1 && h('span', {}, c.r.at(-1).season)));
}
/** One team's story, its line and its twin. */
export const tale = (m, a, own) => h('article', {}, !own && crest(m, 56), h('div', {}, !own && h('p', { class: 'whose' }, mgr(m), ' ', by(m)), h('h3', {}, a.name), h('p', {}, a.story), climb(a.c), a.twin && h('p', { class: 'twin' }, h('b', {}, 'Football twin: ', a.twin, '. '), a.why)));

/** Titles, spoons and places for one team. */
export function career(m, S = seasons()) {
  const r = S.flatMap(s => s.rows.filter(x => x.m === m).map(x => ({ ...x, n: s.rows.length, last: s.last.includes(m) })));
  return { m, r, titles: r.filter(x => x.pos === 1), spoons: r.filter(x => x.last), podium: r.filter(x => x.pos <= 3).length, beat: sum(r, x => x.n - x.pos) / (sum(r, x => x.n - 1) || 1), best: m.past.length ? low(m.past, x => x[2])[0] : null };
}
export default function () {
  const S = seasons(), C = D.managers.map(m => career(m, S)).filter(c => c.r.length), kings = top(C, c => c.titles.length), spoon = top(C, c => c.spoons.length), names = a => list(a.map(c => c.m.name)).join('');
  if (!S.length) return head('All-time records', 'No past seasons yet', null);
  const holder = h('div');
  const draw = i => { const s = S[i]; holder.replaceChildren(tableOf([{ t: '' }, { t: 'Team' }, { t: 'World rank', c: 'r' }, { t: 'Points', c: 'r' }], s.rows.map(x => [h('span', { class: 'big' }, x.pos), club(x.m), int(x.world), h('b', { class: 'big' }, int(x.pts))]))); };
  const pick = h('div', { class: 'stepper' }, h('select', { 'aria-label': 'Season', on: { change: e => draw(+e.target.value) } }, S.map((s, i) => h('option', { value: i, selected: i === S.length - 1 }, s.season)).reverse())); draw(S.length - 1);
  // records
  const all = S.flatMap(s => s.rows.map(x => ({ ...x, s }))), high = top(all, x => x.pts), ranks = D.managers.flatMap(m => m.past.map(([season, pts, world]) => ({ m, season, pts, world }))), best = low(ranks, x => x.world);
  const next = y => `${+y.slice(0, 4) + 1}/${String((+y.slice(0, 4) + 2) % 100).padStart(2, '0')}`, jumps = ranks.flatMap(a => ranks.filter(b => b.m === a.m && b.season === next(a.season)).map(b => ({ m: a.m, from: a, to: b, up: b.pts - a.pts })));
  const rise = top(jumps, x => x.up), fall = low(jumps, x => x.up), gap = s => { const o = s.rows.filter(x => x.pos > 1); return o.length ? s.rows[0].pts - o[0].pts : 0; }, tight = low(S.filter(s => s.champs.length === 1), gap), wide = top(S, gap);
  const brief = (n, t, body) => h('li', {}, h('span', { class: 'big num' }, n), h('div', {}, h('h3', {}, t), h('div', {}, body)));
  return [
    head('All-time records', `${names(kings)} ${kings.length > 1 ? 'share the record:' : 'lead the way with'} ${plural(kings[0].titles.length, 'title')}${kings.length > 1 ? ' each' : ''}`,
      [`${S.length} finished seasons, from ${S[0].season}. The league may not have existed for all of them, so each season ranks whoever had an FPL team that year. This season does not count until it is over.`]),
    sec('Champions', null, h('ol', { class: 'roll' }, desc(C.filter(c => c.titles.length), c => c.titles.length).map(c => h('li', {}, prize('champion', c.m, plural(c.titles.length, 'title'), 6), h('div', {}, h('p', { class: 'who' }, club(c.m)), h('p', {}, h('b', {}, plural(c.titles.length, 'title')), ': ', c.titles.map(x => x.season).join(', '))))))),
    sec('Club histories', 'Lines run from first place at the top to last at the bottom. Gold is a title, brown is last. The stories come from the results, so a team can earn a new one when a season ends.', h('div', { class: 'tales' }, (A => [...A.keys()].sort((a, b) => a.i - b.i).map(m => tale(m, A.get(m))))(arcs(C)))),
    sec('Season by season', 'Place among the teams that played that year. A blank means no FPL team.', h('table', { class: 'coupon seasons' }, h('caption', { class: 'sr' }, 'Finishing place in each season'),
      h('thead', {}, h('tr', {}, h('td'), D.managers.map(m => h('th', { scope: 'col' }, h('a', { href: `#/manager/${m.slug}`, 'aria-label': m.name }, h('span', { class: `key ${cls(m)}` }), m.tag))))),
      h('tbody', {}, [...S].reverse().map(s => h('tr', {}, h('th', { scope: 'row' }, s.season.slice(2)), D.managers.map(m => { const x = s.rows.find(r => r.m === m); return x ? h('td', { class: s.champs.includes(m) ? 'won' : s.last.includes(m) ? 'lost' : '' }, x.pos) : h('td', { class: 'self' }, h('span', { class: 'sr' }, 'No team')); }))))),
      h('div', { class: 'legend gap-s' }, h('span', {}, h('i', { class: 'won' }), 'Champions'), h('span', {}, h('i', { class: 'lost' }), 'Last'))),
    sec('The all-time table', 'Rivals beaten is the share of the other teams finished above, over every season played. It is the fairest measure when some have played more seasons. A wooden spoon is a season finished last among the teams that played that year.',
      tableOf([{ t: 'Team' }, { t: 'Seasons', c: 'r wide' }, { t: 'Titles', c: 'r' }, { t: 'Top 3', c: 'r' }, { t: 'Wooden spoons', c: 'r' }, { t: 'Best world rank', c: 'r wide' }, { t: 'Rivals beaten', c: 'r' }], desc(C, c => c.beat).map(c => [club(c.m), c.r.length, c.titles.length || '–', c.podium || '–', c.spoons.length || '–', short(c.best[2]), h('b', { class: 'big' }, `${Math.round(c.beat * 100)}%`)]))),
    h('div', { class: 'cols two' },
      sec('Records', null, h('ul', { class: 'briefs' },
        brief(short(best[0].world), 'Best finish in the world', some(best, x => [mgr(x.m), `, ${x.season}`])),
        brief(int(high[0].pts), 'Most points in a season', some(high, x => [mgr(x.m), `, ${x.season}`])),
        rise.length > 0 && rise[0].up > 0 && brief(sign2(rise[0].up), 'Most improved from one season to the next', some(rise, x => [mgr(x.m), `, ${x.from.season} to ${x.to.season}`])),
        fall.length > 0 && fall[0].up < 0 && brief(sign2(fall[0].up), 'Biggest drop', some(fall, x => [mgr(x.m), `, ${x.from.season} to ${x.to.season}`])),
        tight.length > 0 && brief(gap(tight[0]), 'Closest title race, in points', some(tight, s => [mgr(s.champs[0]), `, ${s.season}`])),
        brief(gap(wide[0]), 'Biggest winning margin', some(wide, s => [mgr(s.champs[0]), `, ${s.season}`])))),
      h('section', { class: 'stake' }, spoon[0].spoons.length > 0 && prize('spoon', spoon[0].m, 'Most wooden spoons', 8), h('div', {}, h('h2', {}, 'Wooden spoons'), h('p', { class: 'who' }, some(spoon, c => club(c.m))), h('p', {}, `${plural(spoon[0].spoons.length, 'last-place finish', 'last-place finishes')}.`)),
        h('div', { class: 'full' }, h('ul', { class: 'rows' }, desc(C.filter(c => c.spoons.length), c => c.spoons.length).map(c => h('li', {}, h('div', { class: 'top' }, club(c.m), h('span', { class: 'big num' }, c.spoons.length)), h('div', { class: 'sub' }, c.spoons.map(x => x.season).join(', ')))))))),
    sec('Final tables', null, pick, holder),
  ];
}
const sign2 = n => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
