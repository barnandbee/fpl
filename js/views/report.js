// The weekly back page. The stories come from stories.js; this lays them out and draws the picture for the group chat.
import { D, h, head, sec, crest, club, some, teamWeek, gwLink } from '../lib.js';
import { edition, text } from '../stories.js';
import { prize, TINT } from '../prizes.js';

const M = r => D.managers[r.m];

/** Draws the page as a picture sized for a group chat. */
async function picture(gw, { splash, rest, W }) {
  await Promise.all(['100px "League Gothic"', '400 30px Archivo', '700 30px Archivo'].map(f => document.fonts.load(f)));
  const w = 1080, H = 1350, c = h('canvas', { width: w, height: H }), x = c.getContext('2d'), ink = '#241316', paper = '#f9dfd3', p = 56, G = (n, t = 'League Gothic') => { x.font = `${n}px "${t}", sans-serif`; };
  const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const byRank = [...W], [medal, ...crests] = await Promise.all([splash.m?.crest ? load(`crests/${splash.m.slug}.svg`) : null, ...byRank.map(r => M(r).crest ? load(`crests/${M(r).slug}.svg`) : null)]);
  const say = (t, X, y, a = 'left', col = ink) => { x.textAlign = a; x.fillStyle = col; x.fillText(t, X, y); }, wrap = (t, max) => t.split(' ').reduce((l, q) => { const s = l.at(-1) ? `${l.at(-1)} ${q}` : q; x.measureText(s).width > max && l.at(-1) ? l.push(q) : l[l.length - 1] = s; return l; }, ['']);
  // the masthead, borrowed from the page header
  const logo = () => {
    const [boot, laces, banter, league] = [...document.querySelectorAll('.logo path')].map(n => new Path2D(n.getAttribute('d')));
    x.save(); x.translate(p, 37); x.scale(.52, .52); x.fillStyle = x.strokeStyle = paper; x.fill(boot); x.lineWidth = 6; x.lineCap = 'round'; x.stroke(laces); x.fill(league); x.fillStyle = ink; x.fill(banter); x.restore();
  };
  x.fillStyle = paper; x.fillRect(0, 0, w, H); x.fillStyle = ink; x.fillRect(0, 0, w, 120); logo(); G(46); say(`GAMEWEEK ${gw}`, w - p, 89, 'right', paper);
  let y = 130, size = 210, lines; const t = splash.title.toUpperCase();
  do { size -= 6; G(size); lines = wrap(t, w - 2 * p); } while (lines.length > 2 || (lines.length > 1 && size > 138) || lines.some(l => x.measureText(l).width > w - 2 * p));
  for (const l of lines) { y += size * .9; say(l, p, y); }
  y += 30; x.font = '400 40px Archivo'; for (const l of wrap(text(splash.body), w - 2 * p - 200)) { y += 50; say(l, p, y); }
  if (medal) x.drawImage(medal, w - p - 165, 130 + size * .9 * lines.length + 26, 165, 198);
  y = Math.max(y + 34, 130 + size * .9 * lines.length + 235); x.fillRect(p, y, w - 2 * p, 6); y += 14;
  const tail = 320, rh = Math.min(66, (H - tail - y) / byRank.length), hi = Math.max(...byRank.map(r => r.net));
  byRank.forEach((r, i) => {
    const m = M(r), cy = y + rh * i, mid = cy + rh / 2; if (crests[i]) x.drawImage(crests[i], p, cy + 4, (rh - 8) / 1.2, rh - 8);
    x.fillStyle = TINT[m.colour % TINT.length]; x.globalAlpha = .28; x.fillRect(p + 74, cy + 5, Math.max(4, (w - 2 * p - 74) * r.net / hi), rh - 10); x.globalAlpha = 1;
    G(rh * .7); say(m.name, p + 88, mid + rh * .25); const nw = x.measureText(m.name).width; G(rh * .5); say(m.by, p + 100 + nw, mid + rh * .25, 'left', '#69474a'); G(rh * .76); say(r.net, w - p - 10, mid + rh * .27, 'right');
  });
  y += rh * byRank.length + 10; x.fillStyle = ink; x.fillRect(p, y, w - 2 * p, 6); y += 8;
  const side = rest.filter(s => !['star', 'race', 'forfeit'].includes(s.kind)).slice(0, 2), cw = (w - 2 * p - 40) / 2;
  side.forEach((s, i) => { const X = p + i * (cw + 40); let n = 58; do { G(n); n -= 2; } while (x.measureText(s.title.toUpperCase()).width > cw); say(s.title.toUpperCase(), X, y + 58); let f = 32, l; do { x.font = `400 ${--f}px Archivo`; l = wrap(text(s.body), cw); } while (l.length * f * 1.23 > 195 && f > 22); l.forEach((q, k) => say(q, X, y + 104 + k * f * 1.23)); });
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
  const S = await edition(gw), { splash, rest, W, win } = S, go = g => D.gws.includes(g);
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
