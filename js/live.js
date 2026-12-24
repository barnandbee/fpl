// Scores so far in a gameweek that is not over. They live in their own small file, apart from the finished weeks.
import { D } from './lib.js';

/** The gameweek being played, or null between gameweeks. */
export async function live() {
  try {
    const r = await fetch('data/live.json', { cache: 'no-cache' }), L = r.ok ? await r.json() : null;
    if (!L?.gw || L.gw <= D.last) return null;
    L.teams = L.teams.map(t => ({ ...t, m: D.managers.find(m => m.slug === t.m), squad: t.squad.map(([p, times, pts, state]) => ({ p, times, pts, state })) })).filter(t => t.m);
    return L.teams.length ? L : null;
  } catch { return null; }
}
export const when = at => new Date(at).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
