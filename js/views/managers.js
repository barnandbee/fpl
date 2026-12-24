import { D, h, head, sec, mgr, crest, by, cls, months, gwLink, teamWeek, pl, need, bySlug, sum, mean, top, low, desc, asc, group, some, list, int, dec, sign, neat, money, plural, nth, figs, tableOf, asTable, short, chip, pairHref, week, POS } from '../lib.js';
import { lines, columns, bars } from '../charts.js';
import { moveItem, valueIn } from './transfers.js';
import { awards } from './awards.js';
import { career, tale } from './history.js';
import { arcs } from '../arcs.js';
import { prize } from '../prizes.js';

const leagueMean = (g, f) => mean(week(g), f);

function index() {
  const last5 = m => m.weeks.slice(-5), hot = top(D.managers, m => mean(last5(m), r => r.net)), hi = Math.max(...D.managers.flatMap(m => last5(m).map(r => r.net)));
  return [
    head('Managers', `${hot[0].name} have the best form`, [`They averaged ${dec(mean(last5(hot[0]), r => r.net))} over the last five gameweeks. Pick a team for its full season.`]),
    sec('All ten teams'.replace('ten', D.managers.length === 10 ? 'ten' : D.managers.length), 'Bars show the last five weekly scores.', h('ul', { class: 'rows' }, D.managers.map(m => h('li', {}, h('a', { href: `#/manager/${m.slug}`, class: `team ${cls(m)}` },
      crest(m, 44), h('span', {}, h('b', {}, m.name), ' ', by(m), h('span', { class: 'sub' }, `${nth(m.rank)}, ${int(m.points)} points, ${dec(mean(m.weeks, r => r.net))} a week`)),
      h('span', { class: 'spark', 'aria-label': `Last five scores: ${last5(m).map(r => r.net).join(', ')}`, role: 'img' }, last5(m).map(r => h('i', { style: { height: `${r.net / hi * 100}%` } }))))))))
  ];
}

export default async function ({ args, name }) {
  if (name === 'managers') return index();
  const m = bySlug(args[0]);
  if (!m) throw new Error('There is no team with that name.');
  const [moves, squads, won] = await Promise.all([need('moves'), need('squads'), awards()]);
  const W = m.weeks, avg = mean(W, r => r.net), others = D.managers.filter(x => x !== m), active = D.gws.filter(g => g >= W[0].gw);
  const best = top(W, r => r.net), worst = low(W, r => r.net), late = m.start > D.gws[0];

  // form
  const last5 = W.slice(-5), form = mean(last5, r => r.net), diff = form - avg;
  const vs = D.gws.map(g => { const r = W.find(x => x.gw === g); return { gw: g, r, v: r ? r.net - leagueMean(g, x => x.net) : null }; });
  const above = vs.filter(d => d.v > 0).length;

  // points by position, per week so late joiners compare fairly
  const keys = ['gkp', 'def', 'mid', 'fwd'], names = ['Goalkeepers', 'Defenders', 'Midfielders', 'Forwards'];
  const mine = keys.map(k => mean(W, r => r[k])), them = keys.map(k => mean(D.managers.map(x => mean(x.weeks, r => r[k]))));
  const stack = (label, v) => h('div', {}, h('h3', {}, label), h('div', { class: 'stack', role: 'img', 'aria-label': names.map((n, i) => `${n} ${dec(v[i])}`).join(', ') }, v.map((x, i) => h('span', { class: `p${i + 1}`, style: { flex: `${Math.max(x, .01)} 1 0` } }, x / sum(v) > .09 ? dec(x) : ''))));
  const big = names.map((n, i) => ({ n, d: mine[i] - them[i] })), strong = top(big, x => x.d)[0], weak = low(big, x => x.d)[0];

  // captains
  const caps = desc([...group(W.filter(r => r.scapId), r => r.scapId)].map(([id, a]) => ({ id, n: a.length, vice: a.filter(r => r.scapId !== r.capId).length, pts: sum(a, r => r.capTotal), best: top(a, r => r.capTotal)[0] })), x => x.pts);
  const right = W.filter(r => { const xi = squads.gws[r.gw][m.i].filter(p => p.mult); return r.scapId && r.capBase === Math.max(...xi.map(p => p.pts)); }).length;
  const blanks = W.filter(r => r.capBase <= 2).length;

  // most valuable players, all spells joined
  const spells = moves.spells.filter(s => s.m === m.i);
  const mvps = desc([...group(spells, s => s.p)].map(([p, a]) => ({ p, counted: sum(a, s => s.counted), started: sum(a, s => s.started), cap: sum(a, s => s.captained) })), x => x.counted).slice(0, 8);
  const plain = moves.transfers.filter(t => t.m === m.i && valueIn(t, 'netHeld') != null), chips = moves.chips.filter(c => c.m === m.i);
  const good = desc(plain, t => valueIn(t, 'netHeld')).slice(0, 3).filter(t => valueIn(t, 'netHeld') > 0), bad = asc(plain, t => valueIn(t, 'netHeld')).slice(0, 3).filter(t => valueIn(t, 'netHeld') < 0);
  const recs = D.h2h.filter(r => r.a === m.i), prey = top(recs, r => r.won / r.played)[0], bogey = top(recs, r => r.lost / r.played)[0];
  const past = [...m.past].reverse(), peak = m.past.length ? low(m.past, x => x[2])[0] : null;
  // the trophy cabinet
  const past7 = career(m), held = [...won.filter(a => a.winners.includes(m)).map(a => [a.model, a.title]), ...months().filter(x => x.done && x.win.includes(m)).map(x => ['rosette', x.name]), ...past7.titles.map(x => ['champion', `${x.season} title`]), ...past7.spoons.map(x => ['spoon', x.season])];
  const place = Object.fromEntries(past7.r.map(x => [x.season, `${nth(x.pos)} of ${x.n}`]));
  const v0 = W[0].value, v1 = W.at(-1).value;

  return [
    h('div', { class: 'splash' }, h('div', {}, head(`Manager: ${m.by}`, `${m.name}: ${nth(m.rank)} on ${int(m.points)}`, [
      `${plural(m.n, 'gameweek')}, ${dec(avg)} a week. `, late && [`Joined in `, gwLink(m.start), `, so use the weekly average to compare. `],
      `Averaged ${dec(form)} over the last ${last5.length}, ${Math.abs(diff) < .05 ? 'level with' : `${dec(Math.abs(diff))} ${diff > 0 ? 'above' : 'below'}`} their season rate.`])), h('div', { class: 'badge-big' }, crest(m, 150))),
    figs([['World rank', short(m.overall)], ['Weeks won', m.won, m.last ? `${m.last} last` : 'never last'], ['Weeks top', m.top], ['Transfers', m.transfers, m.hits ? `−${m.hits} in hits` : 'no hits'], ['Team value', money(m.value), `${money(m.bank)} in the bank`], ['Bench points', m.bench, `${dec(m.bench / m.n)} a week`]]),
    sec('Trophy cabinet', held.length ? 'Awards held now, months won, and titles and wooden spoons from past seasons.' : 'Bare, for now.', held.length > 0 && h('ul', { class: 'cabinet' }, held.map(([k, t]) => h('li', {}, prize(k, m, t, 6), h('span', {}, t))))),
    h('div', { class: 'cols two' },
      sec('Form', `Weekly score against the league average that week. Above it in ${above} of ${m.n}.`,
        columns({ label: 'Weekly score against the league average', items: vs, tone: true, fmt: neat0, tip: d => d.r ? [h('span', { class: 't' }, `Gameweek ${d.gw}`), h('span', { class: 'row' }, h('b', {}, d.r.net), 'points'), h('span', { class: 'row' }, h('b', {}, sign(d.v, 1)), 'v league average'), h('a', { href: `#/gw/${d.gw}/${m.slug}` }, 'Open line-up')] : [h('span', { class: 't' }, `Gameweek ${d.gw}`), 'Not in the league yet'] }),
        asTable([{ t: 'GW' }, { t: 'Score', c: 'r' }, { t: 'League average', c: 'r' }, { t: 'Rank', c: 'r' }], [...W].reverse().map(r => [teamWeek(r.gw, m), r.net, dec(leagueMean(r.gw, x => x.net)), r.rank]))),
      sec('Best and worst weeks', null, h('ul', { class: 'briefs' },
        [...desc(W, r => r.net).slice(0, 3).map(r => [r, 'Best']), ...asc(W, r => r.net).slice(0, 3).reverse().map(r => [r, 'Worst'])].map(([r, k]) => h('li', {}, h('span', { class: 'big num' }, r.net), h('div', {}, h('h3', {}, k), teamWeek(r.gw, m), `, ${nth(r.gwRank)} that week. Captain `, pl(r.scapId ?? r.capId), r.scapId && r.scapId !== r.capId ? ' (vice)' : '', ` ${r.capTotal}. `, chip(r.chip))))))),
    h('div', { class: 'cols two' },
      sec('Points by position', `Points per week. Strongest against the league: ${strong.n.toLowerCase()} (${sign(strong.d, 1)}). Weakest: ${weak.n.toLowerCase()} (${sign(weak.d, 1)}).`,
        h('div', { class: 'legend' }, names.map((n, i) => h('span', {}, h('i', { class: `p${i + 1}`, 'aria-hidden': 'true' }), n))), stack(m.name, mine), stack('League average', them)),
      sec('Team value', `Squad plus bank, in £m. ${v1 === v0 ? 'Unchanged' : `${sign(v1 - v0, 1)}m`} since ${late ? 'joining' : 'gameweek 1'}.`,
        lines({ label: 'Team value', height: 200, fmt: v => dec(v), series: [{ m, at: Object.fromEntries(W.map(r => [r.gw, r.value])) }], ref: { name: 'League average', at: Object.fromEntries(active.map(g => [g, leagueMean(g, r => r.value)])) } }), h('p', { class: 'note' }, 'The dashed line is the league average.'))),
    h('div', { class: 'cols two' },
      sec('Captaincy', `${dec(mean(W, r => r.capTotal))} points a week from the armband. It was on the best player in the team ${right} times out of ${m.n}, and ${blanks === 1 ? 'once' : `${blanks} times`} got 2 or fewer before doubling.`,
        tableOf([{ t: 'Captain' }, { t: 'Weeks', c: 'r' }, { t: 'Points', c: 'r' }, { t: 'Best', c: 'r' }], caps.map(c => [[pl(c.id), c.vice > 0 && h('span', { class: 'sub' }, c.vice === c.n ? ' as vice' : ` ${c.vice} as vice`)], c.n, h('b', {}, c.pts), [c.best.capTotal, ' in ', teamWeek(c.best.gw, m)]]))),
      sec('Most valuable players', 'Points that counted, with captaincy doubled and bench weeks ignored.',
        bars(mvps.map(p => ({ m, v: p.counted, label: pl(p.p), sub: `Started ${p.started}${p.cap ? `, captain ${p.cap}` : ''}` }))))),
    h('div', { class: 'cols two' },
      sec('Transfers', plain.length ? `Points gained against the player replaced, while held and after hits. ${plural(plain.length, 'ordinary move')}, ${sign(sum(plain, t => valueIn(t, 'netHeld')))} in all.` : 'No ordinary transfers this season.',
        plain.length > 0 && [good.length > 0 && [h('h3', {}, 'Best'), h('ul', { class: 'moves' }, good.map(t => moveItem(t, 'netHeld', true)))], bad.length > 0 && [h('h3', { style: { 'margin-top': '1rem' } }, 'Worst'), h('ul', { class: 'moves' }, bad.map(t => moveItem(t, 'netHeld', true)))]],
        chips.length > 0 && h('p', { class: 'note' }, 'Chips played: ', list(chips.map(c => [c.chip && chip(c.chip), ' ', teamWeek(c.gw, m)])), '.')),
      sec('Against the others', [`Best record: `, h('a', { href: pairHref(m, prey.b) }, `${prey.won}–${prey.drawn}–${prey.lost} v ${D.managers[prey.b].name}`), '. Worst: ', h('a', { href: pairHref(m, bogey.b) }, `${bogey.won}–${bogey.drawn}–${bogey.lost} v ${D.managers[bogey.b].name}`), '.'],
        tableOf([{ t: 'Opponent' }, { t: 'W–D–L', c: 'r' }, { t: 'Points', c: 'r' }], recs.map(r => [mgr(r.b), h('a', { href: pairHref(m, r.b) }, `${r.won}–${r.drawn}–${r.lost}`), sign(r.diff)])))),
    past7.r.length > 0 && sec('The story so far', null, h('div', { class: 'tales' }, tale(m, arcs(D.managers.map(x => career(x)).filter(c => c.r.length)).get(m), true))),
    sec('Past seasons', peak ? `${plural(m.past.length, 'season')} before this one. Best finish: ${int(peak[2])} in ${peak[0]}.` : 'This is their first season.',
      peak && tableOf([{ t: 'Season' }, { t: 'In this league' }, { t: 'Points', c: 'r' }, { t: 'World rank', c: 'r' }], past.map(([y, p, r]) => [y, place[y] || h('span', { class: 'muted' }, '–'), int(p), r === peak[2] ? h('b', {}, int(r)) : int(r)]))),
    sec('Other teams', null, h('p', { class: 'names spaced' }, others.map(x => mgr(x)))),
  ];
}
const neat0 = v => neat(Math.round(v));
