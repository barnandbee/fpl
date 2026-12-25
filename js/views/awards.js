import { D, h, head, sec, club, pl, need, sum, mean, top, low, desc, group, list, neat, sign, plural, some, dec, money, teamWeek, gwLink, pairHref, int } from '../lib.js';
import { valueIn } from './transfers.js';
import { prize } from '../prizes.js';

const SHELVES = [
  ['Silverware', null, 'champion cup armband medal house lifebelt padlock cannon'],
  ['Best by position', 'Average points for each player who counted, before any captain’s doubling.', 'glove wall gears net'],
  ['The odd shelf', 'Nobody set out to win these.', 'gavel upturned tiles candlestick sheep guitar blocks signpost book bouquet worm owl clock'],
  ['Regrets', null, 'dented bench brokenband barn bath button crystal coaster cards rowz piggy spoon'],
];
const SHELF = Object.fromEntries(SHELVES.flatMap(([, , models], i) => models.split(' ').map(m => [m, i])));

// ---------- surnames ----------
const PLAIN = { ø: 'o', ł: 'l', đ: 'd', ð: 'd', ı: 'i', æ: 'ae', œ: 'oe', ß: 'ss', þ: 'th' };
/** The name on the shirt, without initials or accents: "N.Jackson" gives "jackson". */
const surname = p => p.name.toLowerCase().replace(/(^|[\s.])\p{L}\.(?=\s*\p{L}|$)/gu, '$1').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z]/g, c => PLAIN[c] ?? c);
const TILES = { 1: 'eaionrtlsu', 2: 'dg', 3: 'bcmp', 4: 'fhvwy', 5: 'k', 8: 'jx', 10: 'qz' };
const worth = word => sum([...word], c => +(Object.keys(TILES).find(n => TILES[n].includes(c)) || 0));
// how many of each letter an English set has
const BAG = { a: 9, b: 2, c: 2, d: 4, e: 12, f: 2, g: 3, h: 2, i: 9, j: 1, k: 1, l: 4, m: 2, n: 6, o: 8, p: 2, q: 1, r: 6, s: 4, t: 6, u: 4, v: 2, w: 2, x: 1, y: 2, z: 1 };
// the British edition: six suspects, six weapons and nine rooms
const CLUEDO = new Set('scarlett mustard white green peacock plum candlestick dagger rope revolver spanner piping pipe hall lounge library study kitchen ballroom conservatory billiard'.split(' '));
const prime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };

/** Works out every award. Each one names its trophy, its winners and why. */
export async function awards() {
  const [{ transfers, spells }, squads, { odd, habits, clubs: byClub }] = await Promise.all([need('moves'), need('squads'), need('extras')]);
  // Teams that have made no transfers sit out any award that doing nothing would win.
  const busy = D.managers.filter(m => !m.idle), inPlay = m => !D.managers[m].idle, W = D.weekly.filter(r => inPlay(r.m)), n = D.gws.length;
  const plain = transfers.filter(t => valueIn(t, 'netHeld') != null), val = t => valueIn(t, 'netHeld');
  const out = [];
  const give = (model, title, winners, body) => winners?.length && out.push({ shelf: SHELF[model], model, title, winners: winners.map(m => typeof m === 'number' ? D.managers[m] : m), body });
  const uniq = a => [...new Set(a)];

  const now = D.weekly.filter(r => r.gw === D.last), first = now.filter(r => r.rank === 1), rest = now.filter(r => r.rank > 1), end = low(now, r => r.total), above = now.filter(r => r.total > end[0].total);
  give('champion', 'Top of the table', first.map(r => r.m), rest.length ? `${int(first[0].total)} points after ${plural(n, 'gameweek')}, ${Math.min(...rest.map(r => r.gap))} clear of second.` : 'Everyone is level.');

  if (plain.length) {
    const a = top(plain, val), b = low(plain, val), say = t => [pl(t.in), ' for ', pl(t.out), ' in ', teamWeek(t.gw, t.m)];
    give('cup', 'Best transfer', uniq(a.map(t => t.m)), [some(a, say), `. Worth ${sign(val(a[0]))} points over ${plural(a[0].held, 'week')}, after hits.`]);
    give('dented', 'Worst transfer', uniq(b.map(t => t.m)), [some(b, say), `. ${sign(val(b[0]))} points over ${plural(b[0].held, 'week')}, after hits.`]);
  }
  const bench = top(W.filter(r => r.chip !== 'bboost'), r => r.bench);
  give('bench', 'Bench disaster', uniq(bench.map(r => r.m)), [`${bench[0].bench} points left unused in `, some(bench, r => teamWeek(r.gw, r.m)), `. The team that did play scored ${bench[0].net}.`]);
  const cap = top(busy, m => mean(m.weeks, r => r.capTotal));
  give('armband', 'Captaincy genius', cap, `${dec(mean(cap[0].weeks, r => r.capTotal))} captain points a week, the best in the league. ${sum(cap[0].weeks, r => r.capTotal)} in all.`);
  const flop = top(busy, m => m.weeks.filter(r => r.capBase <= 2).length / m.n);
  give('brokenband', 'Armband curse', flop, `The armband brought in 2 points or fewer, before doubling, in ${flop[0].weeks.filter(r => r.capBase <= 2).length} weeks out of ${flop[0].n}.`);
  const still = low(busy, m => m.transfers);
  give('padlock', 'Most stubborn manager', still, `${plural(still[0].transfers, 'transfer')} in ${plural(still[0].n, 'gameweek')}, the fewest of anyone who has made one.`);
  const loyal = low(D.managers, m => m.transfers), t0 = loyal[0].transfers;
  give('cannon', 'Stick to your guns', loyal, `${t0 ? plural(t0, 'transfer') : 'No transfers at all'}${loyal.length < 2 ? '' : t0 ? ' each' : loyal.length > 2 ? ' from any of them' : ' from either of them'}, the fewest in the league. They picked a squad and stood by it.`);
  const hits = top(busy, m => m.hits);
  if (hits[0].hits) give('button', 'Cannot leave it alone', hits, [`${hits[0].hits} points spent on extra transfers. Their ordinary moves came out ${sign(sum(plain.filter(t => t.m === hits[0].i), val))} overall, after paying for them.`]);
  const miss = top(busy, m => mean(m.weeks, r => r.missed));
  give('crystal', 'Hindsight award', miss, `${dec(mean(miss[0].weeks, r => r.missed))} points a week short of the best team in their own squad.`);
  const wild = top(busy, m => m.bestWeek - m.worstWeek);
  give('coaster', 'Rollercoaster', wild, `A best week of ${wild[0].bestWeek} and a worst of ${wild[0].worstWeek}: ${wild[0].bestWeek - wild[0].worstWeek} points apart.`);
  const solo = [...group(spells, s => s.p).values()].filter(a => new Set(a.map(s => s.m)).size === 1 && inPlay(a[0].m)).map(a => ({ p: a[0].p, m: a[0].m, v: sum(a, s => s.counted) })), loner = solo.length ? top(solo, x => x.v) : [];
  if (loner.length) give('medal', 'Lone wolf', uniq(loner.map(x => x.m)), [`${loner[0].v} points from `, some(loner, x => pl(x.p)), ', whom no one else has ever owned.']);
  // longest run of head-to-head wins over one opponent
  const runs = [];
  for (const a of busy) for (const b of busy) if (a !== b) { let c = 0, from = 0; for (const g of D.gws) { const x = a.weeks.find(r => r.gw === g), y = b.weeks.find(r => r.gw === g); if (x && y && x.net > y.net) { if (!c++) from = g; runs.push({ a, b, c, from, to: g }); } else c = 0; } }
  if (runs.length) { const r = top(runs, x => x.c); give('house', 'Living rent-free', uniq(r.map(x => x.a)), [some(r, x => [h('a', { href: pairHref(x.a, x.b) }, `Beat ${x.b.name}`), ` ${x.c} weeks running, GW${x.from} to GW${x.to}`], 2), '.']); }
  const lucky = top(busy, m => sum(squads.subs.filter(s => s.m === m.i), s => s.gain) / m.n), saved = squads.subs.filter(s => s.m === lucky[0].i);
  if (saved.length) give('lifebelt', 'Saved by the bench', lucky, `${plural(sum(saved, s => s.gain), 'point')} from ${plural(saved.length, 'automatic substitution')}.`);
  // ---------- by position, and the odd shelf ----------
  // every time a player was in a squad; `mult` is 0 when they stayed on the bench
  const picks = Object.entries(squads.gws).flatMap(([gw, ms]) => Object.entries(ms).flatMap(([m, rows]) => rows.map(r => ({ ...r, gw: +gw, m: +m })))), on = picks.filter(r => r.mult);
  for (const [pos, model, title, who] of [['GKP', 'glove', 'Golden gloves', 'goalkeepers'], ['DEF', 'wall', 'The brick wall', 'defenders'], ['MID', 'gears', 'The engine room', 'midfielders'], ['FWD', 'net', 'Golden goal', 'forwards']]) {
    const rows = [...group(on.filter(r => D.p[r.p].pos === pos), r => r.m)].map(([m, a]) => ({ m, v: mean(a, r => r.pts) })), a = rows.length ? top(rows, x => x.v) : [], rest = rows.filter(x => !a.includes(x)), next = rest.length ? top(rest, x => x.v) : [];
    if (a.length) give(model, title, a.map(x => x.m), [`Their ${who} average ${dec(a[0].v, 2)} points${pos === 'GKP' ? '' : ' each'} a week.`, next.length > 0 && [' Next best: ', some(next, x => D.managers[x.m].name), ` on ${dec(next[0].v, 2)}.`]]);
  }
  /** Points each team counted from the players that pass a test, best first. */
  const from = test => desc([...group(on.filter(r => test(r.p)), r => r.m)].map(([m, a]) => ({ m, v: sum(a, r => r.pts * r.mult), who: desc([...group(a, r => r.p)].map(([p, b]) => ({ p, v: sum(b, r => r.pts * r.mult) })), x => x.v) })), x => x.v);
  for (const [value, ps] of desc([...group(uniq(on.map(r => r.p)), p => worth(surname(D.p[p])))], x => x[0])) {
    const a = from(p => ps.includes(p)); if (!(a[0]?.v > 0)) continue;
    const w = a.filter(x => x.v === a[0].v), p = w[0].who[0].p, word = surname(D.p[p]), lack = uniq([...word]).filter(c => word.split(c).length - 1 > BAG[c]);
    give('tiles', 'Triple word score', w.map(x => x.m), [`${plural(a[0].v, 'point')} from `, pl(p), `, whose name is worth ${value} in Scrabble tiles. No other surname used in the league beats it.`, lack.length > 0 && ` Pedants will note there is only ${BAG[lack[0]] === 1 ? 'one' : BAG[lack[0]]} ${lack[0].toUpperCase()} in the bag.`]);
    break;
  }
  const clue = from(p => surname(D.p[p]).split(/[^a-z]+/).some(w => CLUEDO.has(w)));
  if (clue[0]?.v > 0) { const w = clue.filter(x => x.v === clue[0].v); give('candlestick', 'The Cluedo award', w.map(x => x.m), [`${plural(clue[0].v, 'point')} from players who share a name with a suspect, weapon or room: `, some(w[0].who, x => [pl(x.p), ` ${x.v}`], 4), '.']); }
  // ---------- points by club, for matches played while the player was there ----------
  const haul = c => desc((byClub.points[c] || []).map((o, m) => ({ m, v: sum(Object.values(o)), who: desc(Object.entries(o).map(([p, v]) => ({ p: +p, v })), x => x.v) })), x => x.v);
  const clubAward = (model, title, c, body) => { const a = haul(c); if (a[0]?.v > 0) { const w = a.filter(x => x.v === a[0].v); give(model, title, w.map(x => x.m), body(`${plural(a[0].v, 'point')} from ${D.clubs[c]} players`, w.length < 2 && (w[0].who.length < 2 ? ['. Every one of them came from ', pl(w[0].who[0].p), '.'] : ['. The biggest share: ', pl(w[0].who[0].p), `, with ${w[0].who[0].v}.`]))); } };
  clubAward('gavel', '115 charges', 'MCI', (n, who) => [n, ', all at risk if the charges end with the club blasted into footballing obscurity', who || '.']);
  if (byClub.bottom) clubAward('upturned', 'Mr Topsy Turvy', byClub.bottom, (n, who) => [n, `, who are bottom of the Premier League after gameweek ${D.last}`, who || '.']);
  // how many of its 15 players a squad shares with each of the others, averaged over the season
  const sets = Object.values(squads.gws).map(ms => Object.entries(ms).map(([m, rows]) => ({ m: +m, has: new Set(rows.map(r => r.p)) })));
  const shared = m => mean(sets.flatMap(w => { const me = w.find(x => x.m === m.i); return me ? w.filter(x => x !== me).map(x => [...x.has].filter(p => me.has.has(p)).length) : []; }), x => x);
  const flock = top(D.managers, m => +shared(m).toFixed(2)), stray = low(D.managers, m => +shared(m).toFixed(2));
  // the team everyone resembles is leading them if it is top of the table, and following them if not
  const leads = flock.some(m => first.some(r => r.m === m.i));
  give('sheep', leads ? 'Leader of the flock' : 'Follow the flock', flock, [`${dec(shared(flock[0]))} of their 15 players are also in any given rival’s squad, on average${leads ? ', and they are top of the table, so the rest must be copying' : ''}.`]);
  if (stray.length < D.managers.length) {
    const now = sets.at(-1), mine = now.find(x => x.m === stray[0].i), alone = mine ? [...mine.has].filter(p => !now.some(x => x !== mine && x.has.has(p))).length : 0;
    give('guitar', 'You’re not ready for it, but your kids are gonna love it', stray, `The most original squad in the league. Only ${dec(shared(stray[0]))} of their 15 players are also in any given rival’s squad, on average.${stray.length < 2 && alone ? ` Right now ${alone} of the 15 ${alone === 1 ? 'is' : 'are'} in nobody else’s.` : ''}`);
  }
  const primes = m => m.weeks.filter(r => prime(r.net)), pr = top(D.managers, m => primes(m).length);
  if (primes(pr[0]).length) give('blocks', 'Prime time', pr, `${plural(primes(pr[0]).length, 'gameweek score')} that ${primes(pr[0]).length === 1 ? 'was a prime number' : 'were prime numbers'}${pr.length > 1 ? ' each' : [': ', ...list(primes(pr[0]).map(r => r.net))].join('')}.`);
  const clubs = Object.keys(D.clubs), seen = D.managers.map(m => new Set(picks.filter(r => r.m === m.i).map(r => D.p[r.p].club))), tour = top(D.managers, m => seen[m.i].size), missing = clubs.filter(c => !seen[tour[0].i].has(c));
  give('signpost', 'The grand tour', tour, `Players from ${seen[tour[0].i].size} of the ${clubs.length} Premier League clubs have been in the squad.${tour.length > 1 ? '' : !missing.length ? ' The full set.' : missing.length < 4 ? ` Still to visit: ${list(missing.map(c => D.clubs[c])).join('')}.` : ''}`);
  const letters = D.managers.map(m => new Set(picks.filter(r => r.m === m.i).map(r => surname(D.p[r.p]).match(/[a-z]/)?.[0]).filter(Boolean))), az = top(D.managers, m => letters[m.i].size), gaps = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter(c => !letters[az[0].i].has(c.toLowerCase()));
  give('book', 'The A to Z', az, `Has owned players whose surnames start with ${letters[az[0].i].size} of the 26 letters.${az.length > 1 ? '' : gaps.length ? ` Missing: ${list(gaps).join('')}.` : ' The full alphabet.'}`);
  const second = m => m.weeks.filter(r => r.gwRank === 2).length, maid = top(D.managers, second);
  if (second(maid[0])) give('bouquet', 'Always the bridesmaid', maid, `Second-best score of the week ${second(maid[0]) === 1 ? 'once' : `${second(maid[0])} times`}${maid.length > 1 ? ' each' : `, against ${plural(maid[0].won, 'outright win')}`}.`);
  // two trips could be a coincidence, so early bird asks for three
  const keen = D.managers.filter(m => habits[m.i].trips > 2), early = keen.length ? top(keen, m => habits[m.i].typical) : [];
  if (early.length) give('worm', 'Early bird', early, `Typically does its transfers ${plural(habits[early[0].i].typical, 'hour')} before the deadline, ahead of anyone else.`);
  const nights = m => habits[m.i].night, owl = top(D.managers, nights);
  if (nights(owl[0])) give('owl', 'Night owl', owl, `${plural(nights(owl[0]), 'trip')} to the transfer market between midnight and 6am, UK time${owl.length > 1 ? ', each' : ''}.`);
  const dash = D.managers.filter(m => odd[m.i].late), late = dash.length ? low(dash, m => odd[m.i].late[0]) : [];
  if (late.length) { const [min, gw, a, b] = odd[late[0].i].late; give('clock', 'Cutting it fine', late, [pl(a), ' for ', pl(b), ` in `, teamWeek(gw, late[0].i), `, ${min < 1 ? 'under a minute' : min < 120 ? plural(min, 'minute') : plural(Math.floor(min / 60), 'hour')} before the deadline. The latest transfer of the season.`]); }
  const cost = m => odd[m.i].yellow + 3 * odd[m.i].red, dirty = top(D.managers, cost);
  if (cost(dirty[0])) give('cards', 'The dirtiest team', dirty, `${plural(cost(dirty[0]), 'point')} lost to cards${dirty.length > 1 ? ' each' : `: ${odd[dirty[0].i].yellow} yellow and ${odd[dirty[0].i].red} red`}.`);
  const row = top(D.managers, m => odd[m.i].pens.length), pens = odd[row[0].i].pens;
  if (pens.length) give('rowz', 'Row Z', row, [`${plural(pens.length, 'penalty', 'penalties')} missed by players in the team${row.length > 1 ? ', each' : ''}`, row.length < 2 && [': ', some(pens, ([p, gw]) => [pl(p), ' in ', teamWeek(gw, row[0].i)])], '.']);
  const waste = m => +(odd[m.i].xg - odd[m.i].goals).toFixed(2), wide = top(D.managers, waste);
  if (waste(wide[0]) > 0) give('barn', 'Couldn’t hit a barn door', wide, [`${plural(odd[wide[0].i].goals, 'goal')} from chances that would usually bring ${dec(odd[wide[0].i].xg)}, going by expected goals. The biggest shortfall in the league.`]);
  const baths = m => odd[m.i].baths, soap = top(D.managers, baths);
  if (baths(soap[0])) give('bath', 'Early bath', soap, `${plural(baths(soap[0]), 'time')} a player started the match and was off again before the hour${soap.length > 1 ? ', each' : ''}. That usually means one point instead of two.`);
  // the one award for inactivity, given only to teams marked as fair game
  const idle = D.managers.filter(m => m.idle && m.joke);
  if (idle.length) { const r = top(idle, m => m.bank), m = r[0]; give('piggy', 'Savings account of the year', r, `${money(m.bank)} in the bank and ${plural(m.transfers, 'transfer')} in ${plural(m.n, 'gameweek')}. ${m.bank === Math.max(...D.managers.map(x => x.bank)) ? 'The most cash of any team.' : ''}`); }

  if (above.length) give('spoon', 'Wooden spoon', end.map(r => r.m), `Currently last, ${plural(Math.min(...above.map(r => r.total)) - end[0].total, 'point')} from safety.`);
  return out;
}

export default async function () {
  const out = await awards(), n = D.gws.length;
  return [
    head('Awards', 'The trophy cabinet', `${out.length} awards after ${n} gameweeks. They are worked out from the data and can change hands every week. Tap a trophy to pick it up and turn it round.`),
    SHELVES.map(([name, note], i) => [name, note, out.filter(a => a.shelf === i)]).filter(x => x[2].length).map(([name, note, mine]) => sec(name, note, h('div', { class: 'honours' }, mine.map(a => h('article', {}, prize(a.model, a.winners[0], a.title, null, a.winners.map(m => m.name).join(' & ')), h('div', {}, h('h3', {}, a.title), h('p', { class: 'who' }, some(a.winners, m => club(m))), h('p', {}, a.body))))))),
    D.managers.some(m => m.idle) && h('p', { class: 'note' }, 'Teams that have made no transfers can win Stick to your guns, but are left out of other awards that doing nothing would win.'),
    h('p', {}, h('a', { class: 'go', href: '#/months' }, 'Manager of the month'), ' · ', h('a', { class: 'go', href: '#/history' }, 'Titles from past seasons')),
  ];
}
