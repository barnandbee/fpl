import { D, h, head, sec, mgr, cls, choose, remember, asTable, top, plural, some, int, neat, gwLink, week } from '../lib.js';
import { lines } from '../charts.js';

const VIEWS = {
  gap: ['Gap to leader', 'gap', 'Points behind whoever led that week. The leader sits on zero.'],
  rank: ['League rank', 'rank', 'Position in the table after each gameweek.'],
  points: ['Total points', 'total', 'Points so far, after hits.'],
};

/** Buttons for picking out teams on a busy chart. */
export function picker(chosen, change) {
  const btns = D.managers.map(m => h('button', { type: 'button', 'aria-pressed': String(chosen.has(m.slug)), 'aria-label': m.name, title: m.name, on: { click: e => { const b = e.currentTarget; chosen.has(m.slug) ? chosen.delete(m.slug) : chosen.add(m.slug); b.setAttribute('aria-pressed', String(chosen.has(m.slug))); change(); } } }, h('span', { class: `key ${cls(m)}`, 'aria-hidden': 'true' }), m.tag));
  return h('div', { class: 'ctl' }, h('span', {}, 'Highlight teams'), h('div', { class: 'pick' }, btns));
}

export default function ({ q }) {
  const chosen = new Set((q.get('team') || '').split(',').filter(x => D.managers.some(m => m.slug === x)));
  let view = VIEWS[q.get('view')] ? q.get('view') : 'gap';
  const holder = h('div'), note = h('p', { class: 'note' }), tab = h('div'), said = h('p', { class: 'names spaced small' });
  let c;
  const names = () => { said.replaceChildren(...(chosen.size ? D.managers.filter(m => chosen.has(m.slug)).map(m => mgr(m)) : ['Tap a tag above to pick out a team.'])); };
  const draw = v => {
    view = v; remember({ view: v === 'gap' ? '' : v });
    const [, k, about] = VIEWS[v]; note.textContent = about;
    c = lines({ label: VIEWS[v][0], invert: v !== 'points', height: v === 'rank' ? 380 : 400, fmt: v === 'points' ? int : neat, picked: () => chosen, series: D.managers.map(m => ({ m, at: Object.fromEntries(m.weeks.map(r => [r.gw, r[k]])) })) });
    holder.replaceChildren(c);
    tab.replaceChildren(asTable([{ t: 'GW' }, ...D.managers.map(m => ({ t: m.tag, c: 'r' }))], [...D.gws].reverse().map(g => [gwLink(g, g), ...D.managers.map(m => { const r = m.weeks.find(x => x.gw === g); return r ? int(r[k]) : h('span', { class: 'muted' }, 'n/a'); })])));
  };
  const seg = choose('Show', Object.entries(VIEWS).map(([k, x]) => [k, x[0]]), view, draw);
  const pick = picker(chosen, () => { remember({ team: [...chosen].join(',') }); names(); c.redraw(); });
  names(); draw(view);

  const longest = top(D.managers, m => m.top), changes = D.gws.slice(1).filter(g => { const a = week(g - 1).filter(r => r.rank === 1).map(r => r.m), b = week(g).filter(r => r.rank === 1).map(r => r.m); return !b.every(x => a.includes(x)); }).length;
  const closest = top(D.gws.slice(1).map(g => { const t = week(g).map(r => r.total).sort((a, b) => b - a); return { g, d: t[0] - t[1] }; }), x => -x.d), wide = top(D.gws.map(g => { const t = week(g).map(r => r.total).sort((a, b) => b - a); return { g, d: t[0] - t[1] }; }), x => x.d);
  const late = D.managers.filter(m => m.start > D.gws[0]);
  return [
    head('Season race', `${longest[0].name} led for ${longest[0].top} of ${D.gws.length} weeks`, [`First place has changed hands ${changes === 1 ? 'once' : `${changes} times`}. The lead was widest after `, some(wide, x => gwLink(x.g)), `, at ${plural(wide[0].d, 'point')}`, closest[0] && [', and narrowest after ', some(closest, x => gwLink(x.g)), closest[0].d ? `, at ${closest[0].d}` : ', when it was level'], '.']),
    sec('Week by week', null, h('div', { class: 'controls' }, seg), pick, note, holder, said, late.length > 0 && h('p', { class: 'note' }, late.map(m => `${m.name} joined in gameweek ${m.start}, so their line starts there. `)), tab),
  ];
}
