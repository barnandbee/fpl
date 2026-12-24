import { D, h, head, sec, club, mgr, months, gwLink, some, list, plural, desc, top, int, dec, choose, tableOf, group } from '../lib.js';
import { prize } from '../prizes.js';

export default function () {
  const all = months(), done = all.filter(x => x.done), tally = desc([...group(done.flatMap(x => x.win), m => m)].map(([m, a]) => ({ m, n: a.length })), x => x.n), kings = tally.length ? top(tally, x => x.n) : [], now = all.at(-1);
  const holder = h('div');
  const draw = i => {
    const x = all[i], one = x.gws.length === 1;
    holder.replaceChildren(h('p', { class: 'note' }, `Gameweek${one ? ` ${x.gws[0]}` : `s ${x.gws[0]} to ${x.gws.at(-1)}`}. `, x.done ? 'Finished.' : `${x.played.length} of ${x.gws.length} played.`),
      tableOf([{ t: '' }, { t: 'Team' }, ...x.played.map(g => ({ t: `GW${g}`, c: 'r wide' })), { t: 'Per week', c: 'r' }, { t: 'Points', c: 'r' }],
        x.rows.map(r => [h('span', { class: 'big' }, 1 + x.rows.filter(y => y.pts > r.pts).length), club(r.m), ...r.w.map(w => h('a', { href: `#/gw/${w.gw}/${r.m.slug}` }, w.net)), dec(r.pts / r.w.length), h('b', { class: 'big' }, int(r.pts))])),
      ...(x.out.length ? [h('p', { class: 'note' }, `${x.out.map(m => m.name).join(' and ')} joined part-way through, so they are not ranked.`)] : []));
  };
  const pick = choose('Month', all.map((x, i) => [i, x.name === 'Festive Fixtures' ? 'Festive' : x.name.slice(0, 3)]), all.length - 1, draw);
  draw(all.length - 1);
  return [
    head('Manager of the month', kings.length ? `${list(kings.map(x => x.m.name)).join('')} have won ${kings.length > 1 ? 'most months' : plural(kings[0].n, 'month')}` : 'The first month is still open',
      [!now.done && [some(now.win, m => mgr(m)), ` lead ${now.name === 'Festive Fixtures' ? 'the festive fixtures' : now.name} after ${plural(now.played.length, 'gameweek')} of ${now.gws.length}. `], 'Months are the ones FPL uses, and scores are after hits.']),
    done.length > 0 && sec('Roll of honour', 'Tap a rosette to turn it round.', h('ol', { class: 'roll' }, [...done].reverse().map(x => h('li', {}, h('div', { class: 'pins' }, x.win.map(m => prize('rosette', m, x.name, 5.5))), h('div', {}, h('h3', {}, x.name), h('p', { class: 'who' }, some(x.win, m => club(m))), h('p', { class: 'sub' }, `${int(x.rows[0].pts)} points${x.win.length > 1 ? ' each' : (y => y ? `, ${x.rows[0].pts - y.pts} clear` : '')(x.rows[1])}`)))))),
    sec('Monthly tables', null, pick, holder),
  ];
}
