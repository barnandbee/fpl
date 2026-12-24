// "Salted Carmello": the intern's stat of the week. The stat comes from the data; only the facts about nature are written in.
import { D, mgr, pl, need, week, top, low, desc, sum, mean, some, plural, int } from './lib.js';

export const INTERN = { name: 'José Navarro Carmelo', job: 'Journalist Intern (29 years old)', column: 'Salted Carmello', face: 'press/carmelo.webp' };

// Checked against published figures in December 2026. Sources disagree on animal speeds, so these are round numbers.
const SPEEDS = [ // miles an hour, flat out
  ['a garden snail', .03], ['a three-toed sloth', .15], ['a house mouse', 8], ['a black mamba', 14], ['a charging African elephant', 25],
  ['a grizzly bear', 30], ['a red kangaroo', 35], ['an ostrich', 43], ['a cheetah', 60], ['a peregrine falcon in a dive', 190]];
const SIZES = [ // metres
  ['an emperor penguin', 1.14, 'tall'], ['a male ostrich', 2.75, 'tall'], ['a tall giraffe', 4.8, 'tall'], ['the tallest saguaro cactus on record', 17.8, 'tall'],
  ['a blue whale', 30, 'long'], ['General Sherman, a giant sequoia', 84, 'tall'], ['Hyperion, the tallest known tree', 116, 'tall']];
const HUMMINGBIRD = 1200, BAMBOO = 91, GODWIT = 13560, KOALA = [18, 22];

const round = x => x < 10 ? +x.toFixed(1) : Math.round(x);
/** The creature closest to the number, passing over ones used lately. */
const nearest = (list, n, used) => {
  const far = x => Math.abs(Math.log(n / x[1]));
  return [...list].sort((a, b) => used.includes(a[0]) - used.includes(b[0]) || far(a) - far(b))[0];
};
const versus = (n, x, [same, more, less]) => {
  const r = n / x;
  return r >= 1.8 ? `${round(r)} times as ${same} as` : r > 1.08 ? `${more} than` : r >= .93 ? `about as ${same} as` : `not quite as ${same} as`;
};
const speed = (n, used) => { const [who, v] = nearest(SPEEDS, n, used); return { who, line: `At a mile an hour a point, that is ${versus(n, v, ['fast', 'faster'])} ${who} (about ${v} mph).` }; };
const size = (n, used) => { const [who, v, how] = nearest(SIZES, n, used); return { who, line: `At a metre a point, that is ${versus(n, v, [how, how === 'long' ? 'longer' : 'taller'])} ${who} (${v} metres).` }; };

const M = r => D.managers[r.m], team = r => mgr(r.m);
// teams that have left the game are not mocked for it, unless marked as fair game
const fair = r => !M(r).idle || M(r).joke;

/**
 * The candidates for one week. `v` is the number compared with earlier weeks to judge how unusual it is,
 * `dir` whether unusual means high (1) or low (-1).
 */
function candidates(gw, squads) {
  const W = desc(week(gw), r => r.net), out = [], add = (kind, v, say, against, dir = 1, rarity) => out.push({ kind, v, say, against, dir, rarity });
  const teams = Object.entries(squads.gws[gw]).map(([m, picks]) => ({ m: +m, picks, on: picks.filter(p => p.mult) }));

  const scorers = teams.flatMap(t => t.on.map(p => ({ m: t.m, ...p, got: p.pts * p.mult }))), big = top(scorers, x => x.got);
  if (big[0]?.got > 0) add('solo', big[0].got, () => [pl(big[0].p), ` was worth ${big[0].got} points to `, some([...new Set(big.map(x => x.m))], m => mgr(m), 4), '. No player was worth more to anyone.'], u => speed(big[0].got, u));

  const gap = W[0].net - W.at(-1).net;
  if (gap > 0) add('gap', gap, () => [`${gap} points separated first and last this week: `, team(W[0]), ` on ${W[0].net}, `, team(W.at(-1)), ` on ${W.at(-1).net}.`], u => size(gap, u));

  const back = top(W, r => r.gkp + r.def), d = back[0].gkp + back[0].def;
  if (d > 0) add('defence', d, () => [some(back, team), ` got ${d} points from goalkeeper and defenders alone.`], u => speed(d, u));

  const all = sum(W, r => r.net);
  add('total', all, () => [`The league scraped together ${int(all)} points between them this week, ${Math.round(all / W.length)} a team.`],
    () => ({ who: 'a hummingbird', line: `A hummingbird’s heart, going at up to ${int(HUMMINGBIRD)} a minute, beats that many times in ${round(all / HUMMINGBIRD * 60)} seconds.` }));

  const table = desc(W, r => r.total), spread = table[0].total - table.at(-1).total;
  if (spread > 0 && gw >= 4) add('spread', spread, () => [`Top and bottom of the table are now ${int(spread)} points apart.`],
    () => ({ who: 'bamboo', line: `At a centimetre a point, the fastest bamboo would need ${round(spread / BAMBOO)} days to grow that (up to ${BAMBOO} cm a day).` }), 1, .55);

  const climbs = W.filter(fair).map(r => ({ m: r.m, n: (week(gw - 1).find(p => p.m === r.m)?.overall ?? 0) - r.overall, to: r.overall })).filter(x => x.n > 0);
  if (climbs.length) {
    const c = top(climbs, x => x.n)[0];
    add('world', c.n, () => [team(c), ` climbed ${int(c.n)} places in the world rankings in one week, to ${int(c.to)}.`], () => {
      const km = c.n / 1000, share = km / GODWIT;
      return { who: 'a bar-tailed godwit', line: `At a metre a place that is ${int(Math.round(km))} km, ${share >= 1 ? `${round(share)} times` : `${Math.max(1, Math.round(share * 100))}% of`} the longest non-stop flight recorded for a bar-tailed godwit (${int(GODWIT)} km).` };
    });
  }

  const played = W.filter(r => fair(r) && r.chip !== 'bboost').map(r => ({ m: r.m, n: sum(teams.find(t => t.m === r.m).on, p => p.mins) }));
  if (played.length) {
    const q = low(played, x => x.n), h = q[0].n / 60;
    add('minutes', q[0].n, () => [some(q, x => mgr(x.m)), `: the players who counted managed ${int(q[0].n)} minutes on the pitch between them.`],
      () => ({ who: 'a koala', line: `That is ${round(h)} hours. A koala ${h < KOALA[0] ? 'sleeps for longer than that' : 'is asleep for about that long'} every day (${KOALA[0]} to ${KOALA[1]} hours).` }), -1);
  }
  return out;
}

const REST = [-1, -.5, -.3, -.15]; // the longer since a kind of stat ran, the sooner it may run again
const pages = [];

/** One week's column. Made in order from the first week, so it never changes afterwards and does not repeat itself. */
export async function salted(gw) {
  const squads = await need('squads');
  if (!pages.length) {
    const seen = {};
    for (const g of D.gws) {
      const list = candidates(g, squads);
      for (const c of list) {
        const past = seen[c.kind] || [], n = past.length;
        const rare = c.rarity ?? (n ? (past.filter(v => (c.v - v) * c.dir > 0).length + past.filter(v => v === c.v).length / 2) / n : .5);
        const ago = [...pages].reverse().findIndex(p => p.kind === c.kind);
        c.score = rare + (REST[ago] ?? 0);
      }
      const pick = top(list, c => c.score)[0];
      for (const c of list) (seen[c.kind] ||= []).push(c.v);
      const used = pages.slice(-3).map(p => p.who);
      pages.push({ gw: g, kind: pick.kind, say: pick.say, ...pick.against(used) });
    }
  }
  const p = pages.find(x => x.gw === gw);
  return { kind: p.kind, stat: p.say(), line: p.line };
}
