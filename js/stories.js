// Finds the week's stories in the data and decides which one leads. Only the puns are written in advance.
import { D, mgr, pl, need, week, months, top, low, desc, asc, sum, mean, some, list, plural, int, nth, pct } from './lib.js';

// [for a good week, for a bad one]
const PUNS = {
  'brooksburn-rovers': [['Burn, baby, burn', 'Rovers on fire', 'Blazing squad', 'Hot stuff', 'Light my fire'], ['Up in smoke', 'Brooksburnt', 'Damp squib', 'Burnt out', 'Ashes to ashes']],
  'jolly-rogers': [['Jolly good show', 'Shiver me timbers', 'Treasure haul', 'X marks the spot', 'Plunder and lightning'], ['Walk the plank', 'Sunk without trace', 'Not so jolly', 'All at sea', 'Man overboard']],
  'brigadierbasil': [['Stand to attention', 'Fresh Basil', 'Pesto mania', 'Quick march', 'Herb your enthusiasm'], ['Basil faulty', 'Wilted', 'Dishonourable discharge', 'Gone to seed', 'Full retreat']],
  'jeepsy-kings': [['Jeep thrills', 'Crown jewels', 'Full throttle', 'King of the road', 'Royal flush'], ['Flat tyre', 'Jeep and nasty', 'Stuck in reverse', 'Dethroned', 'Breakdown cover']],
  'restored': [['Faith Restored', 'Good as new', 'Order Restored', 'Mint condition', 'Fully Restored'], ['Beyond repair', 'Cracking up', 'In need of restoration', 'Wear and tear', 'Written off']],
  'charli-xgx': [['xG-rated', 'Top of the pops', 'Charli’s angels', 'Club classic', 'Off the charts'], ['Flop of the pops', 'Off key', 'xG-wrecked', 'One-hit blunder', 'Mic drop']],
  'quantum-of-tzolis': [['Licence to thrill', 'Quantum leap', 'The name’s Tzolis', 'From Tzolis with love', 'Goals are forever'], ['Quantum of sorrow', 'Shaken and stirred', 'The score is not enough', 'No time to score', 'Die another gameweek']],
  'pink-wafer-la-coruna': [['Takes the biscuit', 'In the pink', 'Snack attack', 'Smart cookie', 'Layer cake'], ['That’s how the Wafer crumbles', 'Wafer thin', 'Took a dunking', 'Soggy bottom', 'Crumbs']],
  'randomers': [['High rollers', 'On a roll', 'Random act of genius', 'Double six', 'Lucky number'], ['Snake eyes', 'No dice', 'Bad roll', 'Wrong number', 'Off the table']],
  'smithers-short-ones': [['Short and sweet', 'Hammer time', 'Short, sharp shock', 'Nailed it', 'Short cut to glory'], ['Caught short', 'Pants down', 'Coming up short', 'Short measures', 'Short circuit']],
};
const OTHER = [['Week in the sun', 'Get in!', 'Back of the net'], ['Shocker', 'Off day', 'Black Saturday']];
const pun = (m, good) => (PUNS[m.slug] || OTHER)[good ? 0 : 1];
const M = r => D.managers[r.m], team = r => mgr(r.m), own = r => [team(r), M(r).name.endsWith('s') ? '’' : '’s'], pts = n => plural(n, 'point');
export const text = x => [x].flat(9).filter(y => y != null && y !== false).map(y => y.nodeType ? y.textContent : String(y)).join('');

/**
 * Every story in one gameweek, using nothing that happened later, so an old page never changes its mind.
 * `heat` is how much of a story it is: about 15 is an ordinary week, 30 is a good one, 45 is one for the scrapbook.
 * `about` names the player in it, so one player's week is not told twice.
 */
function find(gw, { squads, extras, moves }) {
  const W = desc(week(gw), r => r.net), avg = mean(W, r => r.net), out = [];
  // teams that have left the game are not mocked for it, unless marked as fair game
  const fair = W.filter(r => !M(r).idle || M(r).joke);
  const add = (kind, r, titles, heat, body, about) => out.push({ kind, m: r && M(r), titles, heat, body, about });
  const past = m => m.weeks.filter(r => r.gw <= gw), before = D.weekly.filter(r => r.gw < gw), prev = week(gw - 1);
  const teams = Object.entries(squads.gws[gw]).map(([m, picks]) => ({ m: +m, picks, on: picks.filter(p => p.mult) })), squad = m => teams.find(t => t.m === m), points = (m, p) => squad(m)?.picks.find(x => x.p === p)?.pts;
  const owners = p => teams.filter(t => t.on.some(x => x.p === p));

  // ---------- the scores ----------
  const win = top(W, r => r.net), second = W.find(r => r.net < win[0].net), clear = second ? win[0].net - second.net : 0;
  const lead = W.filter(r => r.rank === 1), solo = lead.length === 1 ? lead[0] : null, usurper = solo && solo.move > 0 ? solo : null, crowned = usurper && win.includes(usurper);
  const w1 = win.length === 1 ? M(win[0]) : null, wins = w1 ? past(w1).filter(r => r.gwRank === 1).length : 0, again = w1 && prev.some(r => r.m === w1.i && r.gwRank === 1), debut = w1 && gw >= 6 && wins === 1;
  const high = gw >= 5 && win[0].net > Math.max(...before.map(r => r.net));
  add('win', win[0], win.length > 1 ? ['Honours even', 'Dead heat', 'All square'] : pun(w1, true), 6 + Math.min(clear, 20) * .8 + (win[0].net - avg) * .35 + (crowned ? 10 : 0) + (high ? 14 : 0) + (debut ? 8 : 0) + (again ? 8 : 0),
    () => [some(win, team), win.length > 1 ? ` share the week on ${win[0].net}` : ` win the week with ${win[0].net}`, second && [`, ${clear} clear of `, some(W.filter(r => r.net === second.net), team)], crowned ? ', and go top of the table.' : '.', high && ' It is the highest score of the season so far.', again ? ' That is two weeks running.' : debut ? ' It is their first win of the season.' : '']);
  if (usurper && !crowned) add('top', usurper, ['New name at the top', 'Top of the shop', 'Coup d’état', 'Changing of the guard'], 30, () => [team(usurper), ` go first with ${int(usurper.total)} points, up from ${nth(usurper.rank + usurper.move)}.`]);
  const flop = fair.length ? low(fair, r => r.net) : [], dire = gw >= 5 && flop.length && flop[0].net < Math.min(...before.map(r => r.net));
  if (flop.length && flop[0].net < avg) add('flop', flop[0], flop.length > 1 ? ['Double trouble', 'Misery loves company', 'Joint disaster'] : pun(M(flop[0]), false), (avg - flop[0].net) * .8 + (dire ? 14 : 0),
    () => [some(flop, team), ` limp home with ${flop[0].net}, ${Math.round(avg - flop[0].net)} below the league average.`, dire && ' It is the lowest score of the season so far.']);

  // ---------- captains ----------
  // The vice-captain takes over only when the captain does not play a minute. A captain who plays and scores 0 keeps the armband.
  const deputy = r => r.scapId && r.scapId !== r.capId, absent = r => [pl(r.capId), ' did not play'];
  const hero = top(W, r => r.capTotal), dud = low(fair.filter(r => r.scapId), r => r.capBase);
  if (hero[0].capTotal >= 16) add('hero', hero[0], ['Captain fantastic', 'Armband of gold', 'Oh captain, my captain', 'Aye aye, captain', 'Leading from the front'], hero[0].capTotal * (hero.length === 1 ? .9 : hero.length < 4 ? .6 : .4),
    () => [some([...new Set(hero.map(r => r.scapId))], p => pl(p)), ` delivers ${hero[0].capTotal} with the armband for `, some(hero, team, 4), '.'], hero[0].scapId);
  if (dud.length && dud[0].capBase <= 2) add('dud', dud[0], ['Captain calamity', 'Abandon ship', 'Armbandits', 'Mutiny', 'Captain’s log: nothing to report'], (dud[0].capBase < 0 ? 28 : dud[0].capBase === 0 ? 20 : 13) - dud.length * 1.5,
    () => [some(dud, r => deputy(r) ? [team(r), ' had to use vice-captain ', pl(r.scapId)] : [team(r), ' trusted ', pl(r.scapId)], 3), `. Reward: ${dud[0].capBase === 0 ? 'nothing' : pts(dud[0].capBase)} before doubling.`], dud[0].scapId);
  const wrong = fair.filter(r => r.scapId).map(r => ({ r, x: top(squad(r.m).on, p => p.pts)[0] })).map(o => ({ ...o, v: o.x.pts - o.r.capBase })), slip = wrong.length ? top(wrong, o => o.v)[0] : null;
  if (slip?.v >= 11) add('wrong', slip.r, ['Backed the wrong horse', 'Armband, wrong arm', 'If only', 'Right team, wrong captain'], slip.v * 1.35, () => [deputy(slip.r) ? [team(slip.r), ' captained ', pl(slip.r.capId), ', who did not play, so the armband went to ', pl(slip.r.scapId)] : [team(slip.r), ' gave the armband to ', pl(slip.r.scapId)], `, who scored ${slip.r.capBase}. `, pl(slip.x.p), ` scored ${slip.x.pts} in the same team.`], slip.x.p);
  const stand = W.filter(r => deputy(r) && r.capBase >= 7), rescue = stand.length ? top(stand, r => r.capTotal)[0] : null;
  if (rescue) add('vice', rescue, ['Vice squad', 'Deputy of the week', 'Understudy steals the show', 'A pleasant vice'], 8 + rescue.capTotal, () => [own(rescue), ' captain ', absent(rescue), ', so vice-captain ', pl(rescue.scapId), ` took the armband and returned ${rescue.capTotal}.`], rescue.scapId);
  const vote = desc([...new Set(W.map(r => r.capId))].map(p => ({ p, a: W.filter(r => r.capId === p) })), x => x.a.length)[0], rebels = vote ? W.filter(r => r.capId !== vote.p) : [];
  if (vote && vote.a.length >= 6 && vote.a.length >= W.length * .7) { const gone = vote.a.some(r => r.scapId !== r.capId), base = gone ? 0 : vote.a[0].capBase; add('herd', null, ['Herd mentality', 'Great minds', 'All aboard', 'Follow the leader'], 12 + (vote.a.length / W.length - .7) * 40 + (base <= 3 ? 12 : 0), () => [`${vote.a.length} of the ${W.length} teams captained `, pl(vote.p), gone ? ', who did not play. ' : `, who scored ${base}. `, rebels.length > 0 && rebels.length < 4 && [some(rebels, r => [team(r), ' went for ', pl(r.capId), r.scapId === r.capId ? ` and got ${r.capBase}` : ', who did not play']), '.']], vote.p); }

  // ---------- the squad ----------
  const bench = top(fair.filter(r => r.chip !== 'bboost'), r => r.bench), most = bench.length && gw >= 5 && bench[0].bench > Math.max(...before.filter(r => r.chip !== 'bboost').map(r => r.bench));
  if (bench[0]?.bench >= 12) add('bench', bench[0], ['Bench nightmare', 'Dugout disgrace', 'Splinters', 'Benchmark', 'Sitting pretty'], bench[0].bench * .8 + (bench[0].bench > bench[0].net ? 10 : 0) + (most ? 10 : 0),
    () => [some(bench, team), ` leave ${pts(bench[0].bench)} on the bench. `, bench.every(w => w.bench > w.net) ? `The bench beat the team${bench.length > 1 ? ' each time' : ''}.` : new Set(bench.map(w => w.net)).size > 1 ? `The teams they picked made ${bench.map(w => w.net).join(', ').replace(/, (?=[^,]*$)/, ' and ')}.` : `The eleven they picked made ${bench[0].net}.`, most && ' It is the most wasted in a week this season.']);
  // a big score left on the bench by a player with a headline of their own
  for (const [id, title] of Object.entries(BENCHED)) {
    const who = teams.filter(t => fair.some(r => r.m === t.m && r.chip !== 'bboost')).map(t => ({ m: t.m, on: t.on, x: t.picks.find(p => p.p === +id && !p.mult) })).filter(t => t.x?.pts >= 15);
    if (!who.length) continue;
    // a swap within the same position is always allowed
    const spot = D.p[+id].pos, worst = who.length === 1 ? low(who[0].on.filter(p => D.p[p.p].pos === spot), p => p.pts)[0] : null;
    add('benched', who[0], [title], who[0].x.pts * 1.6, () => [some(who, team), ' leave ', pl(+id), ` and ${pts(who[0].x.pts)} on the bench.`, worst && worst.pts < who[0].x.pts && [' ', pl(worst.p), `, picked ahead, scored ${worst.pts}.`]], +id);
    out.at(-1).must = true;
  }
  const subs = squads.subs.filter(s => s.gw === gw), sub = subs.length ? top(subs, s => s.gain)[0] : null, hands = sub && subs.filter(s => s.in === sub.in && s.out === sub.out);
  if (sub?.gain >= 8) add('sub', sub, ['Super sub', 'Off the bench', 'Cometh the hour', 'Emergency exit'], sub.gain * 1.7, () => [pl(sub.in), ' comes off the bench for ', pl(sub.out), ` and adds ${pts(sub.gain)} for `, some(hands, team), '.'], sub.in);
  const alone = teams.flatMap(t => t.on.map(p => ({ m: t.m, ...p }))).filter(p => p.pts >= 11 && teams.filter(t => t.picks.some(x => x.p === p.p)).length === 1), gem = alone.length ? top(alone, p => p.pts)[0] : null;
  if (gem) add('secret', gem, ['Secret weapon', 'Hidden gem', 'One careful owner', 'Exclusive', 'Ahead of the curve'], gem.pts * 1.5, () => [pl(gem.p), ` scores ${gem.pts} for `, team(gem), '. No one else in the league had them.'], gem.p);
  const carry = teams.map(t => { const p = top(t.on, x => x.pts * x.mult)[0], r = W.find(x => x.m === t.m); return { ...p, m: t.m, got: p.pts * p.mult, net: r.net, part: p.pts * p.mult / r.net }; }), band = top(carry, x => x.part)[0];
  if (band.part >= .42) add('band', band, ['One-man band', 'Lone ranger', 'Carried', 'Solo artist'], band.part * 55, () => [pl(band.p), ` brings in ${band.got} of `, own(band), ` ${pts(band.net)}${band.mult > 1 ? ', captaincy included' : ''}. The rest manage ${band.net - band.got}.`], band.p);
  const wall = top(W, r => r.gkp + r.def)[0], stops = wall.gkp + wall.def;
  if (stops >= 38 && stops >= wall.net * .5) add('wall', wall, ['They shall not pass', 'Parking the bus', 'Clean sheets all round', 'Attack is overrated'], stops * .6, () => [team(wall), ` get ${stops} of their ${pts(wall.gross)} from defenders and the goalkeeper.`]);
  const thin = fair.map(r => ({ m: r.m, n: squad(r.m).on.filter(p => p.mins > 0).length })), few = thin.length ? low(thin, x => x.n) : [];
  if (few.length && few[0].n <= 9) add('thin', few[0], ['Down to the bare bones', 'Ghosts in the team', 'Any spare players?', 'Skeleton staff'], (11 - few[0].n) * 9, () => [some(few, team), ` finish with ${few[0].n} players who got on the pitch.`]);

  // ---------- the market ----------
  const deals = moves.transfers.filter(t => t.gw === gw && t.final && !t.chip && t.net1 != null && points(t.m, t.in) != null), swap = f => t => [pl(t.in), f, pl(t.out)];
  const steal = deals.length ? top(deals, t => t.net1)[0] : null, howler = deals.length ? low(deals, t => t.net1)[0] : null;
  if (steal?.net1 >= 8) { const n = points(steal.m, steal.in); add('steal', steal, ['Bargain of the week', 'Instant impact', 'Shrewd business', 'Here we go!', 'Medical passed'], steal.net1 * 2.1, () => [some(deals.filter(t => t.in === steal.in && t.out === steal.out), team), ' sign ', pl(steal.in), ` and get ${n} points at once. `, pl(steal.out), `, sold to make room, scored ${n - steal.net1}.`], steal.in); }
  if (howler?.net1 <= -7) { const n = points(howler.m, howler.in); add('howler', howler, ['Seller’s remorse', 'Should have kept the receipt', 'The one that got away', 'Deal or no deal'], -howler.net1 * 2.3, () => [some(deals.filter(t => t.in === howler.in && t.out === howler.out), team), ' sell ', pl(howler.out), `, who scores ${n - howler.net1}. `, pl(howler.in), `, the replacement, scores ${n}.`], howler.out); }
  const hit = top(W, r => r.hit);
  if (hit[0].hit > 0) add('hit', hit[0], ['Hit parade', 'Pay day', 'Costly business', 'Splashing the cash'], 6 + hit[0].hit * 1.6, () => [some(hit, r => [team(r), ` finish ${nth(r.gwRank)}`]), ` for the week after spending ${pts(hit[0].hit)} on extra transfers.`]);
  const NAMES = { bboost: 'Bench Boost', wildcard: 'Wildcard', freehit: 'Free Hit', '3xc': 'Triple Captain' }, N = W.length;
  const chips = moves.chips.filter(c => c.gw === gw).map(c => { const r = W.find(x => x.m === c.m), free = c.gained == null; return { ...c, r, good: free ? r.gwRank <= 2 : c.gained >= (c.chip === '3xc' ? 12 : 13), bad: free ? r.gwRank > N * .5 : c.gained <= (c.chip === '3xc' ? 3 : 7) }; }).filter(c => c.good !== c.bad);
  if (chips.length) { const c = top(chips, x => x.bad ? 2 : 1)[0]; add('chip', c, c.good ? ['Chips with everything', 'Cashing in the chips', 'Salt and vinegar'] : ['Soggy chips', 'The chips are down', 'Had their chips', 'Chip off the old block'], c.good ? 21 : 25, () => [some(chips.filter(x => x.chip === c.chip && x.r.gwRank === c.r.gwRank && x.gained === c.gained), team), ` play the ${NAMES[c.chip]} and ${c.gained == null ? `finish ${nth(c.r.gwRank)} of ${N} for the week` : `get ${pts(c.gained)} out of it`}.`]); }
  // up to this week only: a team can still start dealing later
  const never = gw >= 5 ? W.filter(r => !past(M(r)).some(x => x.transfers || x.chip === 'wildcard' || x.chip === 'freehit')) : [], proud = never.filter(r => r.gwRank <= 3);
  if (proud.length) { const r = proud[0], beat = W.filter(x => x.net < r.net && !never.includes(x)).length; add('bosman', r, ['#ANTIBOSMAN'], r.gwRank === 1 ? 36 : 20, () => [team(r), ` have not made a transfer all season and finish ${nth(r.gwRank)} for the week, ahead of ${plural(beat, 'team')} who have.`]); }

  // ---------- on the pitch ----------
  const EVENT = { red: [['Early bath', 'Seeing red', 'Off! Off! Off!'], 'is sent off', 14], og: [['Wrong end', 'Own goal of the month', 'With friends like these'], 'scores an own goal', 13], pen: [['Spot of bother', 'Row Z', 'Pointless penalty'], 'misses a penalty', 13] };
  const acts = (extras.events[gw] || []).map(([p, what]) => ({ p, what, t: owners(p) })).filter(a => a.t.length).map(a => ({ ...a, v: EVENT[a.what][2] + a.t.length * 3 }));
  if (acts.length) { const a = top(acts, x => x.v)[0], [titles, did] = EVENT[a.what]; add(a.what, a.t.length === 1 ? a.t[0] : null, titles, a.v, () => [pl(a.p), ` ${did}. `, a.t.length === 1 ? 'The only team to suffer: ' : `${a.t.length} teams had them playing: `, some(a.t, team, 4), '.'], a.p); }

  // ---------- the table and old scores ----------
  const moved = W.filter(r => r.move != null), fall = moved.length ? low(moved, r => r.move) : [], rise = moved.length ? top(moved, r => r.move) : [];
  if (fall.length && fall[0].move <= -2) add('fall', fall[0], ['Going down', 'Mind the gap', 'Free fall', 'Snakes, no ladders'], -fall[0].move * 6.5, () => [some(fall, team), ` drop ${-fall[0].move} places`, fall.length === 1 && ` to ${nth(fall[0].rank)}`, '.']);
  if (rise.length && rise[0].move >= 2) add('rise', rise[0], ['Moving on up', 'Going up', 'Ladders, no snakes', 'Up, up and away'], rise[0].move * 6.5, () => [some(rise, team), ` climb ${rise[0].move} places`, rise.length === 1 && ` to ${nth(rise[0].rank)}`, '.']);
  const at = (rows, m) => rows.find(r => r.m === m)?.total, next = solo && desc(W.filter(r => r.rank > 1), r => r.total)[0], was = solo && prev.length && prev.some(r => r.m === solo.m && r.rank === 1) ? at(prev, solo.m) - Math.max(...prev.filter(r => r.m !== solo.m).map(r => r.total)) : null;
  if (was != null) { const now = solo.total - next.total, d = now - was; if (Math.abs(d) >= 10) add('gap', d > 0 ? solo : next, d > 0 ? ['Clear daylight', 'Catch us if you can', 'Pulling away'] : ['Game on', 'Here come the chasers', 'Objects in mirror'], Math.abs(d) * 1.3, () => [own(solo), ` lead goes from ${was} to ${now}. `, team(next), ' are second.']); }
  const foot = rows => { const a = low(rows, r => r.total); return a.length === 1 ? a[0] : null; }, last = foot(W), old = prev.length > 0 && foot(prev);
  if (last && old && last.m !== old.m && gw >= 4) add('spoon', last, ['Passing the spoon', 'Handle with care', 'New name at the bottom'], 23, () => [team(old), ' climb off the bottom and leave ', team(last), ' there.']);
  // head to heads: a long losing run that ended this week, or one that got longer
  const ended = [], grown = [];
  for (const a of W) for (const b of W) if (a.net > b.net) {
    const A = past(M(a)), B = past(M(b)), hist = desc(A.filter(r => r.gw < gw && B.some(x => x.gw === r.gw)), r => r.gw).map(r => Math.sign(r.net - B.find(x => x.gw === r.gw).net)), run = s => { const i = hist.findIndex(x => x !== s); return i < 0 ? hist.length : i; };
    ended.push({ a, b, n: run(-1) }); grown.push({ a, b, n: run(1) + 1 });
  }
  const milestone = n => n >= 4 && n % 2 === 0, free = ended.length ? top(ended, x => x.n)[0] : null, grip = grown.length ? top(grown, x => x.n)[0] : null;
  if (free?.n >= 4) add('free', free.a, ['Monkey off the back', 'Curse lifted', 'Revenge, served cold', 'The worm turns'], 8 + free.n * 3.6, () => [team(free.a), ' finally beat ', team(free.b), ` after losing ${free.n} weeks in a row to them.`]);
  // every fifth week, or one long run would be on every page
  if (grip && grip.n % 5 === 0) add('grip', grip.a, ['Living rent-free', 'Bragging rights', 'Same again', 'Their number, had'], 4 + grip.n * 2.2, () => [team(grip.a), ' beat ', team(grip.b), ` for the ${nth(grip.n)} week in a row.`]);
  const runs = W.map(r => { const rows = desc(past(M(r)), x => x.gw).map(x => Math.sign(x.net - mean(week(x.gw), y => y.net))), len = s => { const i = rows.findIndex(x => x !== s); return i < 0 ? rows.length : i; }; return { m: r.m, up: len(1), down: len(-1), r }; });
  const hot = top(runs, x => x.up)[0], cold = top(runs.filter(x => fair.includes(x.r)), x => x.down)[0];
  if (milestone(hot.up)) add('hot', hot, ['Red hot', 'In the groove', 'Purple patch', 'Unstoppable'], 5 + hot.up * 4, () => [team(hot), ` beat the league average for the ${nth(hot.up)} week running.`]);
  if (cold && milestone(cold.down)) add('cold', cold, ['Groundhog day', 'In a rut', 'Is there a manager in the house?', 'Send help'], 5 + cold.down * 4, () => [team(cold), ` are below the league average for the ${nth(cold.down)} week running.`]);
  const month = months().find(x => x.done && x.gws.at(-1) === gw && x.gws.length > 1);
  if (month?.win.length) add('month', { m: month.win[0].i }, ['Manager of the month'], 27, () => [some(month.win, m => mgr(m)), ` ${month.win.length > 1 ? 'share' : 'take'} ${month.name} with ${pts(month.rows[0].pts)} from ${plural(month.gws.length, 'gameweek')}.`]);

  // ---------- the regulars ----------
  const seen = new Map(); for (const t of teams) for (const p of t.picks) { const x = seen.get(p.p) || { p: p.p, pts: p.pts, on: [], off: [] }; (p.mult ? x.on : x.off).push(t.m); seen.set(p.p, x); }
  const star = top([...seen.values()], x => x.pts), z = star[0];
  add('star', null, ['Star man', 'Boy’s a bit special', 'Take a bow', 'Who else?'], 0, () => star.length > 1 ? [some(star, x => pl(x.p)), ` top the scoring with ${z.pts} each.`] : [pl(z.p), ` scores ${z.pts}. `, z.on.length ? ['Started by ', some(z.on, m => mgr(m)), '.'] : '', z.off.length ? [`${z.on.length ? ' ' : ''}Left on the bench by `, some(z.off, m => mgr(m)), '.'] : ''], star.length > 1 ? null : z.p);
  const i = extras.oddsByWeek.findIndex(x => x[0] === gw), odds = extras.oddsByWeek[i]?.[1], then = extras.oddsByWeek[i - 1]?.[1];
  if (odds) {
    const fav = top(D.managers.filter(m => odds[m.i]), m => odds[m.i][0])[0], n = odds[fav.i][0], w = then?.[fav.i]?.[0], d = w == null ? 0 : Math.abs(n - w);
    add('race', { m: fav.i }, ['Title race', 'Squeaky bum time', 'Eyes on the prize', 'It’s a marathon'], d >= 12 ? d : 0, () => [mgr(fav), ` are ${pct(n)} to win it`, d >= 1 ? `, ${n > w ? 'up' : 'down'} from ${pct(w)}.` : '.', solo ? (solo.m === fav.i ? ` Their lead is ${solo.total - next.total}.` : [' ', team(solo), ` lead by ${solo.total - next.total}.`]) : ' It is level at the top.']);
    const end = low(W, r => r.total), up = W.filter(r => r.total > end[0].total), gap = up.length ? Math.min(...up.map(r => r.total)) - end[0].total : 0;
    if (gap) add('forfeit', null, ['Forfeit watch'], 0, () => [some(end, team), ` are bottom, ${pts(gap)} from safety.`]);
  }
  return { out, W, win };
}

// headlines kept for one player, by player_id: 453 is Barnes
const BENCHED = { 453: 'Barnes Bridge(r) Diversion' };
const REGULARS = ['star', 'race', 'forfeit'], OTHERS = 5;
// what is left of a story's heat when the same kind led the page 1, 2, 3... weeks ago
const STALE = [.2, .3, .45, .6, .75, .9], SAME_TEAM = [.75, .9];
// something this big leads whatever ran last week
const HUGE = 45;
const pages = [];

/** One week's page. Pages are made in order from the first week, so each knows what has led before and which puns are used up. */
/** Who files the back page. Made up, as is the paper. */
export const HACK = { name: 'Minty J. Beveree', job: 'Chief Banter League Correspondent', paper: 'The Pathletic', face: 'press/minty.svg' };

export async function edition(gw) {
  const [squads, extras, moves] = await Promise.all([need('squads'), need('extras'), need('moves')]), used = new Map();
  if (!pages.length) for (const g of D.gws) {
    const { out, W, win } = find(g, { squads, extras, moves });
    const ago = f => [...pages].reverse().findIndex(f);
    for (const s of out) {
      const k = ago(p => p.splash.kind === s.kind), t = s.m ? ago(p => p.splash.m === s.m) : -1, ran = pages.at(-1)?.rest.some(x => x.kind === s.kind);
      s.lead = s.heat * Math.max(STALE[k] ?? 1, s.heat >= HUGE ? .8 : 0) * (SAME_TEAM[t] ?? 1); s.side = s.heat * (ran ? .75 : 1);
    }
    const splash = top(out, s => s.lead)[0], rest = [], clash = s => s.about && [splash, ...rest].some(x => x.about === s.about);
    for (const s of desc(out.filter(x => x !== splash && !REGULARS.includes(x.kind) && x.kind !== 'win'), x => x.must ? 1e3 : x.side)) if (rest.length < OTHERS && (s.must || !clash(s))) rest.push(s);
    const all = [splash, ...[...out.filter(s => s.kind === 'win'), ...rest, ...out.filter(s => REGULARS.includes(s.kind))].filter(s => s !== splash)];
    // take the title that has gone longest without an outing
    for (const s of all) { s.title = asc(s.titles, t => used.get(t) ?? -1)[0]; used.set(s.title, g); }
    pages.push({ gw: g, splash, rest: all.slice(1), W, win });
  }
  const page = pages.find(p => p.gw === gw);
  return { ...page, splash: { ...page.splash, body: page.splash.body() }, rest: page.rest.map(s => ({ ...s, body: s.body() })) };
}
