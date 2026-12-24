// Each team's story so far, told as a football club's. The results pick the story, so it can change when a season ends.
import { sum, low, desc, nth, plural, short, list } from './lib.js';

const last = (r, n) => r.slice(-n), yr = x => x.season, years = a => list(a.map(yr)).join(''), best = c => low(c.r, x => x.pos)[0];
const since = c => c.r.length - 1 - c.r.findLastIndex(x => x.pos === 1);
const lowly = x => x.pos >= x.n - 1;

/*
 * In order of priority. `fit` is 0 when the story would not be true of a team; the best fit gets the story, and nobody shares one.
 * The twins are real clubs from Europe's five biggest leagues, and what is said of them is settled history.
 */
const ARCS = [
  { name: 'The basement club', fit: c => c.spoons.length >= c.r.length / 2 && c.r.length > 3 ? c.spoons.length : 0,
    tell: c => { const b = best(c); return `${c.spoons.length} wooden spoons in ${c.r.length} seasons.${b.pos <= 3 ? ` It was not always like this: they came ${nth(b.pos)} in ${yr(b)}, and old men still talk about it.` : ''}`; },
    twin: 'Norwich City', why: 'Third in the first Premier League season. Later relegated in last place in both 2020 and 2022.' },
  { name: 'Champions in freefall', fit: c => c.titles.length && c.r.length > 5 && last(c.r, 3).every(lowly) ? c.titles.length : 0,
    tell: c => `Champions in ${years(c.titles)}, and once ${short(Math.min(...c.r.map(x => x.world)))} in the world. The last three seasons read ${list(last(c.r, 3).map(x => nth(x.pos))).join('')}.`,
    twin: 'Leicester City', why: 'Champions of England in 2016 at 5,000 to 1. In the third tier ten years later.' },
  { name: 'The fallen giant', fit: c => c.titles.length > 1 && since(c) >= 5 ? c.titles.length * since(c) : 0,
    tell: c => { const a = c.r.slice(-since(c)), b = low(a, x => x.pos)[0]; return `${plural(c.titles.length, 'title')} by ${yr(c.titles.at(-1))}, when the trophy cabinet needed its own room. ${since(c)} seasons without one since, with ${nth(b.pos)} in ${yr(b)} the closest they have come. The museum is excellent.`; },
    twin: 'Deportivo La Coruña', why: 'Champions of Spain in 2000. In the third tier twenty years later.' },
  { name: 'From the bottom to the top', fit: c => { const i = c.r.findIndex(x => x.last); return i < 0 ? 0 : c.r.slice(i).filter(x => x.pos === 1).length > 1 ? c.titles.length : 0; },
    tell: c => { const f = c.r.find(x => x.last), after = c.r.slice(c.r.indexOf(f) + 1); return `Dead last in ${yr(f)}. Since then: ${plural(after.filter(x => x.pos === 1).length, 'title')}, ${plural(after.filter(x => x.pos === 2).length, 'second place')} and a strong suspicion that somebody bought them.`; },
    twin: 'Manchester City', why: 'In England’s third tier in 1999. Champions in 2012, and many times since.' },
  { name: 'The nearly club', fit: c => { const n = c.r.filter(x => x.pos === 2).length; return n >= 3 && n > c.titles.length ? n - c.titles.length : 0; },
    tell: c => { const s = c.r.filter(x => x.pos === 2); return `Runners-up ${s.length} times, most recently in ${yr(s.at(-1))}. ${c.titles.length ? `The ${c.titles.length > 1 ? 'titles' : 'one title'}, in ${years(c.titles)}, ${c.titles.length > 1 ? 'are' : 'is'} mentioned often.` : 'Still waiting for a first title.'}${c.spoons.length ? '' : ' Never last.'}`; },
    twin: 'Bayer Leverkusen', why: 'Second in Germany five times, and nicknamed Neverkusen, before finally winning it in 2024.' },
  { name: 'The yo-yo champions', fit: c => c.titles.filter(t => { const p = c.r[c.r.indexOf(t) - 1]; return p && lowly(p); }).length,
    tell: c => { const t = c.titles.findLast(x => { const p = c.r[c.r.indexOf(x) - 1]; return p && lowly(p); }), p = c.r[c.r.indexOf(t) - 1]; return `${nth(p.pos)} of ${p.n} in ${yr(p)}, champions in ${yr(t)}. ${plural(c.titles.length, 'title')} in all, and no way of telling which team will turn up.`; },
    twin: 'Napoli', why: 'Champions of Italy in 2023, tenth in 2024, champions again in 2025.' },
  { name: 'The eternal fourth', fit: c => { const n = c.r.filter(x => x.pos === 4).length; return n >= 3 ? n : 0; },
    tell: c => `Fourth in ${c.r.filter(x => x.pos === 4).length} of their ${c.r.length} seasons.${c.titles.length ? ` They forgot themselves in ${years(c.titles)} and won it, then${c.r[c.r.indexOf(c.titles.at(-1)) + 1]?.pos === 4 ? ' went straight back to fourth' : ' calmed down'}.` : ''}`,
    twin: 'Arsenal, the late Wenger years', why: 'Fourth six times in nine seasons from 2006 to 2014. Wenger likened finishing there to a trophy.' },
  { name: 'The one great season', fit: c => c.titles.length === 1 && since(c) ? c.r.length : 0,
    tell: c => { const t = c.titles[0], n = c.r[c.r.indexOf(t) + 1]; return `Champions in ${yr(t)}, ${nth(n.pos)} the year after. ${sum(c.r, x => x.pos > 2 && x.pos < 6)} of their ${c.r.length} seasons have ended between third and fifth, which is respectable and hard to write a song about.`; },
    twin: 'Wolfsburg', why: 'Champions of Germany in 2009, eighth the next season.' },
  { name: 'The long climb', fit: c => { const a = last(c.r, 4); return !c.titles.length && a.length > 3 && a.every((x, i) => !i || x.pos < a[i - 1].pos) ? a[0].pos - a[3].pos : 0; },
    tell: c => `No titles, but look at the direction: ${list(last(c.r, 4).map(x => nth(x.pos))).join('')} in the last four seasons.`,
    twin: 'Brighton & Hove Albion', why: 'One game from dropping out of the Football League in 1997. Sixth in the Premier League in 2023.' },
  { name: 'The new arrivals', fit: c => c.r.length <= 3 ? 4 - c.r.length : 0,
    tell: c => `Only ${plural(c.r.length, 'season')} of history: ${list(c.r.map(x => `${nth(x.pos)} of ${x.n}`)).join('')}. Too soon for a museum, but the scarf stall is open.`,
    twin: 'Girona', why: 'Founded in 1930 and first reached Spain’s top flight in 2017. They came tenth.' },
];
const OTHER = { name: 'The regulars', tell: c => { const b = best(c); return `${plural(c.r.length, 'season')}, ${plural(c.titles.length, 'title')}, and a best finish of ${nth(b.pos)} in ${yr(b)}. No twin has been found.`; } };

export function arcs(careers) {
  const left = new Set(careers), out = new Map();
  for (const a of ARCS) { const c = desc([...left], x => a.fit(x))[0]; if (c && a.fit(c) > 0) { out.set(c.m, { ...a, story: a.tell(c), c }); left.delete(c); } }
  for (const c of left) out.set(c.m, { ...OTHER, story: OTHER.tell(c), c });
  return out;
}
