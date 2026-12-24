import { D, h, head, sec, mgr, club, cls, need, desc, top, sum, some, choose, pct, int, plural, dec, remember, tableOf } from '../lib.js';
import { lines, bars } from '../charts.js';
import { picker } from './race.js';
import { prize } from '../prizes.js';

const WHAT = [['first', 'Winning'], ['three', 'Top three'], ['last', 'Finishing last']];
export default async function ({ q }) {
  const x = await need('extras');
  if (!x.odds) return head('Title odds', 'Too early to call', 'The odds appear once there are enough gameweeks to go on.');
  const O = D.managers.map((m, i) => ({ m, first: x.odds[i][0], three: sum(x.odds[i].slice(0, 3)), last: x.odds[i].at(-1), all: x.odds[i] })), left = x.weeks - D.last;
  const fav = top(O, o => o.first), doom = top(O, o => o.last), prev = x.oddsByWeek.at(-2)?.[1], was = o => prev?.[o.m.i]?.[0];
  const at = Object.fromEntries(WHAT.map(([k], j) => [k, D.managers.map(m => ({ m, at: Object.fromEntries(x.oddsByWeek.filter(([, a]) => a[m.i]).map(([g, a]) => [g, a[m.i][j]])) }))]));
  const chosen = new Set((q.get('team') || '').split(',').filter(s => D.managers.some(m => m.slug === s))), holder = h('div'); let c, view = WHAT.some(w => w[0] === q.get('view')) ? q.get('view') : 'first';
  const draw = v => { view = v; remember({ view: v === 'first' ? '' : v }); c = lines({ label: `${WHAT.find(w => w[0] === v)[1]}: chance by gameweek`, series: at[v], zero: true, fmt: n => `${Math.round(n)}%`, picked: () => chosen, height: 340 }); holder.replaceChildren(c); };
  const seg = choose('Chance of', WHAT, view, draw), pick = picker(chosen, () => { remember({ team: [...chosen].join(',') }); c.redraw(); }); draw(view);
  const chart = (k, min) => { const a = desc(O, o => o[k]), show = a.filter(o => o[k] >= min), rest = a.filter(o => o[k] < min); return [bars(show.map(o => ({ m: o.m, v: o[k], text: pct(o[k]), label: club(o.m) })), { max: 100 }), rest.length > 0 && h('p', { class: 'note' }, 'Everyone else is under ', pct(min), ': ', some(rest, o => o.m.name, 9), '.')]; };
  return [
    head('Title odds', `${fav[0].m.name} are ${pct(fav[0].first)} to win it`, [was(fav[0]) != null && `They were ${pct(was(fav[0]))} a week ago. `, `The rest of the season was played out ${int(x.sims)} times, with ${plural(left, 'gameweek')} to go.`]),
    h('div', { class: 'cols two' },
      h('section', { class: 'stake' }, prize('champion', fav[0].m, 'League winner', 8), h('div', {}, h('h2', {}, 'First prize'), h('p', { class: 'note' }, 'Chance of finishing top.')), h('div', { class: 'full' }, chart('first', 1))),
      h('section', { class: 'stake' }, prize('spoon', doom[0].m, 'Wooden spoon', 8), h('div', {}, h('h2', {}, 'The forfeit'), h('p', { class: 'note' }, 'Chance of finishing last.')), h('div', { class: 'full' }, chart('last', 1)))),
    sec('Prizes for the top three', 'Chance of finishing first, second or third.', chart('three', 1)),
    sec('How the odds have moved', 'Worked out again after each gameweek, using only what was known then.', h('div', { class: 'controls' }, seg), pick, holder),
    sec('Every finishing place', 'Chance of each place, in %. A dot means it hardly ever happened.', h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Chance of every finishing place' }, h('table', { class: 'coupon places' },
      h('thead', {}, h('tr', {}, h('td'), O[0].all.map((_, i) => h('th', { scope: 'col' }, i + 1)))),
      h('tbody', {}, O.map(o => h('tr', {}, h('th', { scope: 'row' }, h('a', { href: `#/manager/${o.m.slug}`, 'aria-label': o.m.name }, h('span', { class: `key ${cls(o.m)}` }), h('span', { class: 'short' }, o.m.tag), h('span', { class: 'full' }, o.m.name))), o.all.map(v => h('td', { style: { background: `color-mix(in srgb,var(--up) ${Math.round(Math.min(55, v * .75))}%,var(--paper))` } }, v < .5 ? h('span', { class: 'muted' }, '·') : Math.round(v)))))))),
      h('p', { class: 'note' }, 'Each run replays this season’s weeks in a random order, keeping all ten scores from a week together because teams share players. Hot starts are pulled back towards the pack, since part of any lead is luck. It knows nothing about injuries or chips still to play.')),
  ];
}
