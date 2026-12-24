import { D, h, head, sec, club, pl, top, desc, asc, sum, some, plural, int, group, chip, POS } from '../lib.js';
import { bars } from '../charts.js';
import { live, when } from '../live.js';
import { movement } from './overview.js';

const MARK = { done: '', now: 'on now', todo: 'to play', out: 'did not play' };

function resting() {
  const next = D.next, begun = next && new Date(next.deadline) < new Date();
  return [
    head('So far this week', begun ? `Gameweek ${next.gw} is under way` : 'Nothing being played', begun ? 'No scores have been added yet. They are added after matches, not minute by minute.' : [`Gameweek ${D.last} is finished and counted. `, next ? `Scores for gameweek ${next.gw} will appear here once it starts. The deadline is ${when(next.deadline)}.` : 'That was the last one of the season.']),
    h('p', { class: 'reads' }, h('a', { class: 'go', href: `#/report/${D.last}` }, `Gameweek ${D.last} back page`), h('a', { class: 'go', href: '#/' }, 'The table')),
  ];
}

export default async function () {
  const L = await live();
  if (!L) return resting();
  const name = p => pl(p, L.players[p][0]), T = desc(L.teams, t => t.net), over = L.matches.filter(x => x[4] === 'done').length, on = L.matches.filter(x => x[4] === 'now').length, started = over + on > 0, all = over === L.matches.length;
  const first = top(T, t => t.net), of = (t, p) => t.squad.find(x => x.p === p);

  /** What the armband has done, following the rule that the vice takes over only if the captain does not play. */
  const armband = t => {
    const c = of(t, t.cap), v = of(t, t.vice), times = t.chip === '3xc' ? 'tripled' : 'doubled', n = t.chip === '3xc' ? 3 : 2;
    const say = x => x.state === 'todo' ? ' still to play' : x.state === 'now' ? [` on now, ${x.pts} so far`] : ` ${x.pts}, ${times} to ${x.pts * n}`;
    if (c.state !== 'out') return ['Captain ', name(c.p), say(c), '.'];
    return ['Captain ', name(c.p), ' did not play. ', v.state === 'out' ? ['Nor did vice-captain ', name(v.p), '.'] : ['Vice-captain ', name(v.p), say(v), '.']];
  };
  const line = (t, x) => h('li', { class: x.state }, h('span', { class: 'big num' }, x.state === 'todo' ? '–' : x.pts * (x.times || 1)), h('span', {}, name(x.p), h('span', { class: 'sub' }, ` ${L.players[x.p][1]}`, x.times > 1 ? `, ${x.p === t.cap ? 'captain' : 'vice-captain'}` : '')), h('span', { class: 'sub' }, MARK[x.state]));
  const squad = t => { const xi = t.squad.filter(x => x.times), rest = t.squad.filter(x => !x.times); return h('details', { class: 'data' }, h('summary', {}, 'See the players', h('span', { class: 'sr' }, `, ${t.m.name}`)), h('ul', { class: 'so-far' }, Object.keys(POS).flatMap(k => xi.filter(x => L.players[x.p][2] === k)).map(x => line(t, x))), rest.length > 0 && [h('h3', {}, 'Not counting'), h('ul', { class: 'so-far' }, rest.map(x => line(t, x)))]); };
  const todo = t => t.left + t.now === 0 ? 'All done. ' : [t.left > 0 && `${t.left} to play`, t.left > 0 && t.now > 0 && ', ', t.now > 0 && `${t.now} on now`, '. '];

  // the league table if it all stopped now
  const place = (a, f) => t => 1 + a.filter(x => f(x) > f(t)).length, total = t => t.before + t.net, now = place(T, total), was = place(T, t => t.before);
  const table = asc(desc(T, t => t.net), now), lead = total(table[0]);

  // players who can still change something
  const waiting = [...group(T.flatMap(t => t.squad.filter(x => x.times && x.state === 'todo').map(x => ({ ...x, t }))), x => x.p)].map(([p, a]) => ({ p, a, caps: a.filter(x => x.times > 1) }));
  const kick = x => x[5] ? new Date(x[5]).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : 'No date yet';
  const game = x => {
    const [a, b, i, j, state] = x, here = desc(waiting.filter(w => [a, b].includes(L.players[w.p][1])), w => w.a.length + w.caps.length * 2);
    return h('li', {}, h('span', { class: 'big num' }, state === 'todo' ? h('small', {}, kick(x)) : `${i}–${j}`), h('div', {}, h('b', {}, `${D.clubs[a] || a} v ${D.clubs[b] || b}`), state !== 'done' && h('div', { class: 'sub' }, state === 'now' ? 'Being played.' : here.length ? some(here, w => [name(w.p), ` (${plural(w.a.length, 'team')}${w.caps.length ? `, captain for ${w.caps.length}` : ''})`], 4) : 'No one in the league has a player in it.')));
  };
  const ahead = L.matches.filter(x => x[4] !== 'done'), past = L.matches.filter(x => x[4] === 'done');

  return [
    head(`Gameweek ${L.gw} so far`, !started ? 'Nobody has kicked a ball yet' : first.length > 2 ? `${first.length} teams level on ${first[0].net}` : `${first.map(t => t.m.name).join(' and ')} ${first.length > 1 ? 'level' : all ? 'finish top' : 'lead'} on ${first[0].net}`,
      [`${over} of ${L.matches.length} matches finished${on ? `, ${on} being played` : ''}. `, all ? 'Waiting for FPL to confirm the scores. ' : `${plural(sum(T, t => t.left), 'player')} still to come across the league. `]),
    h('p', { class: 'asof' }, h('b', {}, `As of ${when(L.at)}.`), ' Not confirmed: scores, captains and substitutes can all still change.'),
    sec('Scores so far', `After hits. Vice-captains and substitutes are brought in only once it is certain that a player will not feature.${L.bonus ? ' Some bonus points are worked out here, as FPL has not added them yet.' : ''}`,
      bars(T.map(t => ({ m: t.m, v: t.net, label: [club(t.m, 26), ' ', chip(t.chip)], sub: [todo(t), armband(t), t.hit > 0 && ` Hit −${t.hit}.`, squad(t)] })))),
    h('div', { class: 'cols two' },
      sec('If it all stopped now', `The league table with this week’s points added. Arrows show places gained or lost since gameweek ${L.gw - 1}.`,
        h('table', { class: 'league' }, h('caption', { class: 'sr' }, 'Provisional league table'), h('thead', {}, h('tr', {}, ['Position', 'Team and movement', 'To play', 'Behind', 'Points'].map((x, i) => h('th', { scope: 'col', class: i > 1 ? 'r' : null }, i ? x : h('span', { class: 'sr' }, x))))),
          h('tbody', {}, table.map(t => h('tr', {}, h('td', { class: 'pos big' }, now(t)), h('td', {}, h('div', { class: 'named' }, club(t.m), movement(was(t) - now(t)))), h('td', { class: 'r' }, t.left + t.now), h('td', { class: 'r muted' }, lead - total(t) ? `−${lead - total(t)}` : 'Leader'), h('td', { class: 'r big' }, int(total(t)))))))),
      h('div', {},
        ahead.length > 0 && sec('Still to come', 'With the players who count for someone in the league.', h('ul', { class: 'moves games' }, ahead.map(game))),
        past.length > 0 && sec('Finished', null, h('ul', { class: 'moves games' }, past.map(game))))),
  ];
}
