// The weekly back page. Every story is chosen and filled in from the data; only the puns are written in advance.
import { D, h, head, sec, crest, club, mgr, pl, need, week, top, low, desc, asc, sum, mean, some, list, plural, int, nth, pct, teamWeek, gwLink } from '../lib.js';
import { prize, TINT } from '../prizes.js';

// [for a good week, for a bad one]
const PUNS = {
  'brooksburn-rovers': [['Burn, baby, burn', 'Rovers on fire', 'Blazing squad'], ['Up in smoke', 'Brooksburnt', 'Damp squib']],
  'jolly-rogers': [['Jolly good show', 'Shiver me timbers', 'Treasure haul'], ['Walk the plank', 'Sunk without trace', 'Not so jolly']],
  'brigadierbasil': [['Stand to attention', 'Fresh Basil', 'Pesto mania'], ['Basil faulty', 'Wilted', 'Dishonourable discharge']],
  'jeepsy-kings': [['Jeep thrills', 'Crown jewels', 'Full throttle'], ['Flat tyre', 'Jeep and nasty', 'Stuck in reverse']],
  'restored': [['Faith Restored', 'Good as new', 'Order Restored'], ['Beyond repair', 'Cracking up', 'In need of restoration']],
  'charli-xgx': [['xG-rated', 'Top of the pops', 'Charli’s angels'], ['Flop of the pops', 'Off key', 'xG-wrecked']],
  'quantum-of-tzolis': [['Licence to thrill', 'Quantum leap', 'The name’s Tzolis'], ['Quantum of sorrow', 'Shaken and stirred', 'The score is not enough']],
  'pink-wafer-la-coruna': [['Takes the biscuit', 'In the pink', 'Snack attack'], ['That’s how the Wafer crumbles', 'Wafer thin', 'Took a dunking']],
  'randomers': [['High rollers', 'On a roll', 'Random act of genius'], ['Snake eyes', 'No dice', 'Bad roll']],
  'smithers-short-ones': [['Short and sweet', 'Hammer time', 'Short, sharp shock'], ['Caught short', 'Pants down', 'Coming up short']],
};
const OTHER = [['Week in the sun', 'Get in!', 'Back of the net'], ['Shocker', 'Off day', 'Own goal']];
const pun = (m, good, gw) => { const a = (PUNS[m.slug] || OTHER)[good ? 0 : 1]; return a[(gw + m.colour) % a.length]; };
const turn = (gw, ...a) => a[gw % a.length];
const M = r => D.managers[r.m], text = x => [x].flat(9).filter(y => y != null && y !== false).map(y => y.nodeType ? y.textContent : String(y)).join('');

async function stories(gw) {
  const [squads, extras] = await Promise.all([need('squads'), need('extras')]);
  const W = desc(week(gw), r => r.net), avg = mean(W, r => r.net), fair = W.filter(r => !M(r).idle || M(r).joke), out = [], add = (kind, r, title, body, heat, prizeModel) => out.push({ kind, m: r && M(r), title, body, heat, prizeModel });
  const win = top(W, r => r.net), second = W.find(r => r.net < win[0].net), lead = W.filter(r => r.rank === 1), solo = lead.length === 1 ? lead[0] : null, usurper = solo && solo.move > 0 ? solo : null, pts = n => plural(n, 'point');

  const clear = second ? win[0].net - second.net : 0;
  add('win', win[0], win.length > 1 ? turn(gw, 'Honours even', 'Dead heat') : pun(M(win[0]), true, gw),
    [some(win, r => mgr(r.m)), win.length > 1 ? ` share the week on ${win[0].net}` : ` win the week with ${win[0].net}`, second ? `, ${clear} clear of ` : '', second && some(W.filter(r => r.net === second.net), r => mgr(r.m)), usurper && win.includes(usurper) ? ', and go top of the table.' : '.'], clear * 1.6 + (win[0].net - avg) * .5 + (usurper && win.includes(usurper) ? 14 : 0), 'rosette');
  if (usurper && !win.includes(usurper)) add('top', usurper, turn(gw, 'New name at the top', 'Top of the shop', 'Coup d’état'), [mgr(usurper.m), ` go first with ${int(usurper.total)} points, up from ${nth(usurper.rank + usurper.move)}.`], 24);
  // the worst score among teams still playing, so nobody is mocked for having left the game
  const flop = fair.length ? low(fair, r => r.net) : [];
  if (flop.length && flop[0].net < avg) add('flop', flop[0], flop.length > 1 ? 'Double trouble' : pun(M(flop[0]), false, gw), [some(flop, r => mgr(r.m)), ` limp home with ${flop[0].net}, ${Math.round(avg - flop[0].net)} below the league average.`], (avg - flop[0].net) * .9);
  const bench = top(fair.filter(r => r.chip !== 'bboost'), r => r.bench);
  if (bench[0]?.bench >= 10) add('bench', bench[0], turn(gw, 'Bench nightmare', 'Dugout disgrace', 'Splinters'), [some(bench, r => mgr(r.m)), ` leave ${pts(bench[0].bench)} on the bench. `, (r => r.bench > r.net ? 'The bench beat the team.' : `The eleven they picked made ${r.net}.`)(bench[0])], bench[0].bench * 1.1);
  const hero = top(W, r => r.capTotal), dud = low(fair.filter(r => r.scapId), r => r.capBase);
  if (hero[0].capTotal >= 16) add('hero', hero[0], turn(gw, 'Captain fantastic', 'Armband of gold', 'Oh captain, my captain'), [pl(hero[0].scapId), ` delivers ${hero[0].capTotal} with the armband for `, some(hero, r => mgr(r.m), 4), '.'], hero.length === 1 ? hero[0].capTotal * .9 : hero[0].capTotal * .4);
  if (dud.length && dud[0].capBase <= 2) add('dud', dud[0], turn(gw, 'Captain calamity', 'Abandon ship', 'Armbandits'), [some(dud, r => [mgr(r.m), ' trusted ', pl(r.scapId)], 3), `. Reward: ${dud[0].capBase === 0 ? 'nothing' : dud[0].capBase < 0 ? `${dud[0].capBase}` : pts(dud[0].capBase)} before doubling.`], 13 - dud[0].capBase * 2);
  const hit = top(W, r => r.hit);
  if (hit[0].hit > 0) add('hit', hit[0], turn(gw, 'Hit parade', 'Pay day', 'Costly business'), [some(hit, r => [mgr(r.m), ` finish ${nth(r.gwRank)}`]), ` for the week after spending ${pts(hit[0].hit)} on extra transfers.`], hit[0].hit * 1.5);
  const fall = low(W.filter(r => r.move != null), r => r.move);
  if (fall.length && fall[0].move <= -2) add('fall', fall[0], turn(gw, 'Going down', 'Mind the gap', 'Free fall'), [some(fall, r => mgr(r.m)), ` drop ${-fall[0].move} places`, fall.length === 1 ? ` to ${nth(fall[0].rank)}` : '', '.'], -fall[0].move * 5);

  // the man of the week, from every squad in the league
  const seen = new Map(); for (const [m, team] of Object.entries(squads.gws[gw])) for (const p of team) { const x = seen.get(p.p) || { p: p.p, pts: p.pts, on: [], off: [] }; (p.mult ? x.on : x.off).push(+m); seen.set(p.p, x); }
  const star = top([...seen.values()], x => x.pts), z = star[0];
  add('star', null, turn(gw, 'Star man', 'Boy’s a bit special', 'Take a bow'), star.length > 1 ? [some(star, x => pl(x.p)), ` top the scoring with ${z.pts} each.`] : [pl(z.p), ` scores ${z.pts}. `, z.on.length ? ['Started by ', some(z.on, m => mgr(m)), '.'] : '', z.off.length ? [' Left on the bench by ', some(z.off, m => mgr(m)), '.'] : ''], 0);

  // the race at both ends
  const i = extras.oddsByWeek.findIndex(x => x[0] === gw), odds = extras.oddsByWeek[i]?.[1], was = extras.oddsByWeek[i - 1]?.[1];
  if (odds) {
    const fav = top(D.managers.filter(m => odds[m.i]), m => odds[m.i][0])[0], n = odds[fav.i][0], w = was?.[fav.i]?.[0];
    const chase = desc(W.filter(r => r.rank > 1), r => r.total)[0];
    add('race', null, turn(gw, 'Title race', 'Squeaky bum time', 'Eyes on the prize'), [mgr(fav), ` are ${pct(n)} to win it`, w != null && Math.abs(n - w) >= 1 ? `, ${n > w ? 'up' : 'down'} from ${pct(w)}.` : '.', solo ? (solo.m === fav.i ? ` Their lead is ${solo.total - chase.total}.` : [' ', mgr(solo.m), ` lead by ${solo.total - chase.total}.`]) : ' It is level at the top.'], 0);
    const end = low(W, r => r.total), up = W.filter(r => r.total > end[0].total), gap = up.length ? Math.min(...up.map(r => r.total)) - end[0].total : 0;
    if (gap) add('forfeit', null, 'Forfeit watch', [some(end, r => mgr(r.m)), ` ${end.length > 1 ? 'are' : 'are'} bottom, ${pts(gap)} from safety.`], 0);
  }
  const [splash, ...rest] = [...out].sort((a, b) => b.heat - a.heat), order = ['win', 'top', 'hero', 'flop', 'bench', 'dud', 'hit', 'fall', 'star', 'race', 'forfeit'];
  if (['bench', 'dud'].includes(splash.kind)) splash.title = pun(splash.m, false, gw);
  return { splash, rest: asc(rest, x => order.indexOf(x.kind)), W, win };
}

/** Draws the page as a picture sized for a group chat. */
async function picture(gw, { splash, rest, W }) {
  await Promise.all(['100px "League Gothic"', '400 30px Archivo', '700 30px Archivo'].map(f => document.fonts.load(f)));
  const w = 1080, H = 1350, c = h('canvas', { width: w, height: H }), x = c.getContext('2d'), ink = '#241316', paper = '#f9dfd3', p = 56, G = (n, t = 'League Gothic') => { x.font = `${n}px "${t}", sans-serif`; };
  const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const byRank = [...W], [medal, ...crests] = await Promise.all([splash.m?.crest ? load(`crests/${splash.m.slug}.svg`) : null, ...byRank.map(r => M(r).crest ? load(`crests/${M(r).slug}.svg`) : null)]);
  const say = (t, X, y, a = 'left', col = ink) => { x.textAlign = a; x.fillStyle = col; x.fillText(t, X, y); }, wrap = (t, max) => t.split(' ').reduce((l, q) => { const s = l.at(-1) ? `${l.at(-1)} ${q}` : q; x.measureText(s).width > max && l.at(-1) ? l.push(q) : l[l.length - 1] = s; return l; }, ['']);
  x.fillStyle = paper; x.fillRect(0, 0, w, H); x.fillStyle = ink; x.fillRect(0, 0, w, 104); G(78); say('BANTER LEAGUE', p, 79, 'left', paper); G(40); say(`GAMEWEEK ${gw}`, w - p, 68, 'right', paper);
  let y = 118, size = 210, lines; const t = splash.title.toUpperCase();
  do { size -= 6; G(size); lines = wrap(t, w - 2 * p); } while (lines.length > 2 || (lines.length > 1 && size > 138) || lines.some(l => x.measureText(l).width > w - 2 * p));
  for (const l of lines) { y += size * .9; say(l, p, y); }
  y += 30; x.font = '400 40px Archivo'; for (const l of wrap(text(splash.body), w - 2 * p - 200)) { y += 50; say(l, p, y); }
  if (medal) x.drawImage(medal, w - p - 165, 118 + size * .9 * lines.length + 26, 165, 198);
  y = Math.max(y + 34, 118 + size * .9 * lines.length + 235); x.fillRect(p, y, w - 2 * p, 6); y += 14;
  const tail = 320, rh = Math.min(66, (H - tail - y) / byRank.length), hi = Math.max(...byRank.map(r => r.net));
  byRank.forEach((r, i) => {
    const m = M(r), cy = y + rh * i, mid = cy + rh / 2; if (crests[i]) x.drawImage(crests[i], p, cy + 4, (rh - 8) / 1.2, rh - 8);
    x.fillStyle = TINT[m.colour % TINT.length]; x.globalAlpha = .28; x.fillRect(p + 74, cy + 5, Math.max(4, (w - 2 * p - 74) * r.net / hi), rh - 10); x.globalAlpha = 1;
    G(rh * .7); say(m.name, p + 88, mid + rh * .25); const nw = x.measureText(m.name).width; G(rh * .5); say(m.by, p + 100 + nw, mid + rh * .25, 'left', '#69474a'); G(rh * .76); say(r.net, w - p - 10, mid + rh * .27, 'right');
  });
  y += rh * byRank.length + 10; x.fillStyle = ink; x.fillRect(p, y, w - 2 * p, 6); y += 8;
  const side = rest.filter(s => ['win', 'flop', 'bench', 'dud', 'hero', 'top', 'hit'].includes(s.kind)).slice(0, 2), cw = (w - 2 * p - 40) / 2;
  side.forEach((s, i) => { const X = p + i * (cw + 40); let n = 58; do { G(n); n -= 2; } while (x.measureText(s.title.toUpperCase()).width > cw); say(s.title.toUpperCase(), X, y + 58); x.font = '400 31px Archivo'; wrap(text(s.body), cw).slice(0, 5).forEach((l, k) => say(l, X, y + 104 + k * 38)); });
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}

function share(gw, S) {
  const url = `${location.origin}${location.pathname}#/report/${gw}`, words = [`BANTER LEAGUE, GAMEWEEK ${gw}`, '', S.splash.title.toUpperCase(), text(S.splash.body), ...S.rest.flatMap(s => ['', s.title.toUpperCase(), text(s.body)]), '', url].join('\n');
  const said = h('p', { class: 'note', role: 'status' }), slot = h('div', { class: 'poster' }, h('p', { class: 'note' }, 'Printing.'));
  const copy = h('button', { type: 'button', class: 'press', on: { click: async () => { try { await navigator.clipboard.writeText(words); said.textContent = 'Copied. Paste it into the chat.'; } catch { said.textContent = 'This browser would not copy it.'; } } } }, 'Copy as text');
  const go = h('button', { type: 'button', class: 'press main', disabled: true }, 'Share picture');
  picture(gw, S).then(blob => {
    const file = new File([blob], `banter-league-gw${gw}.png`, { type: 'image/png' }), src = URL.createObjectURL(blob);
    slot.replaceChildren(h('img', { src, width: 1080, height: 1350, alt: `Gameweek ${gw} back page: ${S.splash.title}. ${text(S.splash.body)}` }));
    const can = navigator.canShare?.({ files: [file] }); go.textContent = can ? 'Share picture' : 'Save picture'; go.disabled = false;
    go.addEventListener('click', async () => {
      if (!can) { h('a', { href: src, download: file.name }).click(); said.textContent = 'Saved to your downloads.'; return; }
      try { await navigator.share({ files: [file], text: `${S.splash.title}. ${url}` }); } catch (e) { if (e.name !== 'AbortError') said.textContent = 'Sharing did not work. Press and hold the picture to save it.'; }
    });
    addEventListener('hashchange', () => URL.revokeObjectURL(src), { once: true });
  }).catch(() => slot.replaceChildren(h('p', { class: 'note' }, 'The picture could not be drawn in this browser.')));
  return sec('For the group chat', 'The same report as a picture, or as plain text.', h('div', { class: 'presses' }, go, copy), said, slot);
}

export default async function ({ args }) {
  const gw = args[0] ? +args[0] : D.last;
  if (!D.gws.includes(gw)) throw new Error('There is no report for that week.');
  const S = await stories(gw), { splash, rest, W, win } = S, go = g => D.gws.includes(g);
  const step = (g, t, name) => go(g) ? h('a', { href: `#/report/${g}`, 'aria-label': name }, t) : h('span', { class: 'off', 'aria-hidden': 'true' }, t);
  return [
    h('div', { class: 'splash loud' }, h('div', {}, head(`Gameweek ${gw}, back page`, splash.title, splash.body)), splash.m && h('a', { class: 'badge-big', href: `#/gw/${gw}/${splash.m.slug}`, 'aria-label': `${splash.m.name} line-up` }, crest(splash.m, 150))),
    h('div', { class: 'stepper' }, step(gw - 1, '←', 'Previous report'), h('select', { 'aria-label': 'Report', on: { change: e => { location.hash = `#/report/${e.target.value}`; } } }, D.gws.map(g => h('option', { value: g, selected: g === gw }, `Gameweek ${g}`))), step(gw + 1, '→', 'Next report')),
    h('div', { class: 'stories' }, rest.map(s => h('article', {}, h('h2', {}, s.title), h('p', {}, s.body)))),
    h('div', { class: 'cols two' },
      sec('Winner’s rosette', null, h('div', { class: 'pins wide-pins' }, win.map(r => prize('rosette', M(r), `Gameweek ${gw}`, 11))), h('p', { class: 'who' }, some(win, r => club(r.m))), h('p', {}, teamWeek(gw, win[0].m, 'See the line-up'), ' · ', gwLink(gw, 'All scores'))),
      share(gw, S)),
  ];
}
