import { D, h, head, sec, mgr, club, cls, gwLink, teamWeek, pl, need, sum, top, desc, asc, group, choose, remember, neat, sign, plural, some, list, money, CHIP_TAG, CHIP } from '../lib.js';
import { bars } from '../charts.js';

export const WINDOWS = [['net3', '3 weeks'], ['net1', '1 week'], ['net5', '5 weeks'], ['netHeld', 'While held']];

/** Points gained by a move after its share of any hit. Null when it should not be ranked. */
export const valueIn = (t, k) => (t.chip || !t.final || t[k] == null ? null : t[k] - (t.hit || 0));

export function moveItem(t, k, plain) {
  const v = valueIn(t, k), n = k === 'netHeld' ? plural(t.held, 'week') : null;
  return h('li', {}, h('span', { class: `big num ${v > 0 ? 'up' : v < 0 ? 'down' : ''}` }, sign(v)), h('div', {}, h('b', {}, pl(t.in)), ' for ', pl(t.out),
    h('div', { class: 'sub' }, !plain && [mgr(t.m), ', '], teamWeek(t.gw, t.m), n && `, held ${n}`, t.hit > 0 && `, includes a −${neat(t.hit)} hit`)));
}

// ---------- habits ----------
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const LANES = [['Over 4', 'days'], ['2 to 4', 'days'], ['1 to 2', 'days'], ['6 to 24', 'hours'], ['1 to 6', 'hours'], ['Last', 'hour']];
const SPOKEN = ['more than 4 days before', '2 to 4 days before', '1 to 2 days before', '6 to 24 hours before', '1 to 6 hours before', 'in the last hour'];

/** A two-word verdict on when a team does its business. */
function habit(x) {
  if (x.night * 2 > x.trips) return 'Night shift';
  if (x.lanes[0] && x.lanes.at(-1)) return 'Any time at all';
  return x.typical < 3 ? 'Last minute' : x.typical < 12 ? 'Leaves it late' : x.typical < 36 ? 'Day before' : 'Early bird';
}

function habitRow({ m, x }) {
  const fav = top(DAYS.map((d, i) => ({ d, n: x.days[i] })), a => a.n), often = fav.length === 1 && fav[0].n > 1 && fav[0].n / x.trips >= .6;
  const about = x.trips
    ? [`${plural(x.trips, 'trip')}, ${plural(x.moves, 'move')}. Typically ${x.typical < 1 ? 'under an hour' : plural(x.typical, 'hour')} before.`, often && (fav[0].n === x.trips ? ` Always on a ${fav[0].d}.` : ` ${fav[0].n} were on a ${fav[0].d}.`), x.night > 0 && ` ${x.night === x.trips ? (x.trips === 2 ? 'Both' : 'All') : x.night} between midnight and 6am.`]
    : `No transfers in ${plural(m.n, 'gameweek')}. The squad they picked in GW${m.weeks[0].gw} is the squad they have now.`;
  return h('li', { class: cls(m) }, h('div', { class: 'top' }, club(m), x.trips > 0 && h('b', { class: 'tag' }, habit(x))),
    x.trips ? h('div', { class: 'lanes', role: 'img', 'aria-label': list(x.lanes.flatMap((n, i) => n ? [`${n} ${SPOKEN[i]}`] : [])).join('') }, x.lanes.map(n => h('span', {}, Array.from({ length: n }, () => h('i')))))
      : h('div', { class: 'lanes shut-shop' }, h('em', {}, '#ANTIBOSMAN')),
    h('p', { class: 'sub' }, about));
}

function habitsOf(habits) {
  const rows = D.managers.map(m => ({ m, x: habits[m.i] })), active = rows.filter(r => r.x.trips), never = rows.filter(r => !r.x.trips);
  const trips = sum(active, r => r.x.trips), day = sum(active, r => sum(r.x.lanes.slice(3))), late = sum(active, r => r.x.lanes.at(-1));
  return sec('Transfer habits', `Each dot is one trip to the transfer market, placed by how long was left before the deadline. Moves within an hour of each other count as one trip, and Wildcard and Free Hit moves are included.${trips ? ` ${day} of the ${trips} trips came in the last 24 hours, ${late} of them in the last hour.` : ''} Days and times are UK time.`,
    h('ul', { class: 'rows habits' }, active.length > 0 && h('li', { class: 'lanes head', 'aria-hidden': 'true' }, LANES.map(([a, b]) => h('span', {}, a, ' ', b))), desc(active, r => r.x.typical).map(habitRow), never.map(habitRow)),
    never.length > 0 && h('p', { class: 'note' }, h('b', {}, '#ANTIBOSMAN: '), `in 1995 Jean-Marc Bosman won footballers the right to leave for free when their contract ends. ${never.length > 1 ? `These ${never.length === 2 ? 'two' : never.length} teams have` : 'This team has'} never let anyone leave at all.`));
}

export default async function ({ q }) {
  const [{ transfers }, { habits }] = await Promise.all([need('moves'), need('extras')]);
  const last = D.last, W = D.weekly, busiest = top(D.managers, m => m.transfers), hits = top(D.managers, m => m.hits), none = D.managers.filter(m => !m.transfers);
  const held = D.managers.map(m => {
    const mine = transfers.filter(t => t.m === m.i && t.final), a = sum(mine.filter(t => !t.chip), t => t.netHeld), b = sum(mine.filter(t => t.chip), t => t.netHeld);
    return { m, a, b, hits: m.hits, net: a - m.hits, moves: mine.filter(t => !t.chip).length };
  });
  const winner = top(held, x => x.net)[0], ranked = desc(held.filter(x => x.m.transfers > 0), x => x.net);

  // weekly tally: gameweeks down, teams across, which fits a phone for a whole season
  const most = Math.max(...W.map(r => r.transfers));
  const tally = h('table', { class: 'coupon tally' }, h('caption', { class: 'sr' }, 'Transfers by gameweek and team'),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'GW'), D.managers.map(m => h('th', { scope: 'col' }, h('a', { href: `#/manager/${m.slug}`, 'aria-label': m.name }, h('span', { class: `key ${cls(m)}` }), m.tag))))),
    h('tbody', {}, [...D.gws].reverse().map(g => h('tr', {}, h('th', { scope: 'row' }, h('a', { href: `#/gw/${g}` }, g)), D.managers.map(m => {
      const r = m.weeks.find(x => x.gw === g);
      if (!r) return h('td', {}, h('span', { class: 'muted', 'aria-label': 'not in the league' }, 'n/a'));
      const sq = r.chip === 'wildcard' || r.chip === 'freehit';
      return h('td', {}, h('b', { style: r.transfers || sq ? { '--tone': sq ? 'var(--ink)' : `color-mix(in srgb,var(--ink) ${Math.round(10 + r.transfers / most * 22)}%,var(--paper))`, '--txt': sq ? 'var(--paper)' : 'var(--ink)' } : {}, title: r.hit ? `${r.transfers} transfers, −${r.hit} hit` : null }, sq ? CHIP_TAG[r.chip] : r.transfers ? [r.transfers, r.hit ? '*' : ''] : h('span', { class: 'none' }, '·')));
    })))));

  const out = h('div', { class: 'cols two' }), note = h('p', { class: 'note' });
  const draw = k => {
    remember({ window: k === 'net3' ? '' : k });
    const ok = transfers.filter(t => valueIn(t, k) != null), skipped = transfers.filter(t => !t.chip && t.final).length - ok.length, f = t => valueIn(t, k);
    note.textContent = `Points from the player bought, minus points from the player replaced, minus any hit. ${k === 'netHeld' ? 'Counted for as long as the new player stayed, so recent moves have had less time to pay off.' : `Counted over the first ${k === 'net1' ? 'gameweek' : `${k.slice(3)} gameweeks`}, so old and new moves compare fairly.`} ${plural(ok.length, 'move')} qualify${skipped ? `; ${skipped} are too recent` : ''}. Wildcard and Free Hit moves are left out.`;
    out.replaceChildren(h('div', {}, h('h3', {}, 'Best'), h('ul', { class: 'moves' }, desc(ok, f).slice(0, 8).map(t => moveItem(t, k)))), h('div', { class: 'gap' }, h('h3', {}, 'Worst'), h('ul', { class: 'moves' }, asc(ok, f).slice(0, 8).map(t => moveItem(t, k)))));
  };
  const start = WINDOWS.some(w => w[0] === q.get('window')) ? q.get('window') : 'net3';
  const seg = choose('Count points over', WINDOWS, start, draw); draw(start);

  return [
    head('Transfers', `${winner.m.name} gained most from the market`, [`Their ordinary moves are ${neat(winner.net)} points up on the players they replaced, after hits. `, some(busiest, m => mgr(m)), ` made the most transfers (${busiest[0].transfers})`, hits[0].hits > 0 && [' and ', hits.length === busiest.length && hits.every((m, i) => m === busiest[i]) ? '' : [some(hits, m => mgr(m)), ' '], `gave away the most in hits (${hits[0].hits} points)`], '.']),
    sec('Best and worst moves', null, seg, note, out),
    habitsOf(habits),
    sec('Gained or lost overall', 'All ordinary moves added up while each player was held, minus every hit taken. The second line shows Wildcard and Free Hit moves separately: they replace whole squads, so they swamp the rest.',
      bars(ranked.map(x => ({ m: x.m, v: x.net, text: sign(x.net), label: mgr(x.m), sub: `${plural(x.moves, 'move')} ${sign(x.a)}, hits ${x.hits ? `−${x.hits}` : 'none'}. ${x.b ? `Wildcard and Free Hit: ${sign(x.b)}.` : 'No squad-changing chip.'}` }))),
      none.length > 0 && h('p', { class: 'note' }, some(none, m => mgr(m)), ` ${none.length > 1 ? 'have' : 'has'} made no transfers.`)),
    h('div', { class: 'cols two' },
      sec('Week by week', 'Transfers made. * means a hit was taken. WC and FH are Wildcard and Free Hit weeks, which FPL leaves out of the count.', tally),
      sec('Hits taken', 'Points paid for extra transfers, at 4 each.', D.managers.some(m => m.hits) ? bars(desc(D.managers.filter(m => m.hits), m => m.hits).map(m => ({ m, v: m.hits, text: `−${m.hits}`, label: mgr(m), sub: ['In ', some(m.weeks.filter(r => r.hit), r => teamWeek(r.gw, m), 6)] }))) : h('p', {}, 'No one has taken a hit.'),
        h('p', { class: 'note' }, `The other ${D.managers.filter(m => !m.hits).length} teams have not taken one.`))),
  ];
}
