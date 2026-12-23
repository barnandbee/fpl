// Charts are drawn at their real pixel width, so text stays readable on a phone.
import { D, h, s, add, cls, key, tableOf, neat } from './lib.js';

const box = document.getElementById('tip');
let owner = null;

export function hideTip() {
  if (!owner) return;
  owner.dispatchEvent(new CustomEvent('untip'));
  owner = null; box.hidden = true;
}
/** Puts the tooltip near a point on the page, always inside the screen. */
export function showTip(el, x, y, content) {
  if (owner && owner !== el) hideTip();
  owner = el;
  box.replaceChildren(); add(box, content); box.hidden = false;
  const w = box.offsetWidth, t = box.offsetHeight, vw = document.documentElement.clientWidth;
  let left = x + 14; if (left + w > vw - 8) left = x - w - 14; if (left < 8) left = Math.max(8, Math.min(vw - w - 8, x - w / 2));
  let up = y - t - 14; if (up < 8) up = y + 18;
  box.style.left = `${left + scrollX}px`; box.style.top = `${up + scrollY}px`;
}
// Pressing a link in the tooltip takes focus from the chart, which must not close it before the click lands.
let holding = false;
box.addEventListener('pointerdown', () => { holding = true; });
addEventListener('click', () => { holding = false; });
addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });
document.addEventListener('pointerdown', e => { if (owner && !box.contains(e.target) && !owner.contains(e.target)) hideTip(); });

/**
 * Makes one chart readable by mouse, tap and arrow keys. `points` have page-independent
 * chart coordinates; `find` picks the nearest one. Links in a tooltip work after a tap.
 */
function explore(svg, points, { find, content, mark, label }) {
  if (!points.length) return;
  let at = -1;
  svg.setAttribute('tabindex', '0'); svg.setAttribute('role', 'group'); svg.setAttribute('aria-label', `${label}. Use the left and right arrow keys to read values.`);
  const go = i => {
    at = i; mark(i);
    const r = svg.getBoundingClientRect(), p = points[i];
    showTip(svg, r.left + p.x, r.top + p.y, content(i));
  };
  const near = e => { const r = svg.getBoundingClientRect(); return find(e.clientX - r.left, e.clientY - r.top); };
  svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const i = near(e); if (i !== at || !owner) go(i); } });
  svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !box.matches(':hover')) hideTip(); });
  svg.addEventListener('click', e => go(near(e)));
  svg.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); go(at < 0 ? (d > 0 ? 0 : points.length - 1) : Math.max(0, Math.min(points.length - 1, at + d))); }
  });
  svg.addEventListener('blur', () => { if (!holding) hideTip(); });
  svg.addEventListener('untip', () => { at = -1; mark(-1); });
}

/** Redraws when the width changes. */
export function chart(draw) {
  const el = h('div', { class: 'chart' });
  let w = 0;
  new ResizeObserver(([e]) => { const n = Math.round(e.contentRect.width); if (n && n !== w) { w = n; hideTip(); el.replaceChildren(draw(n)); } }).observe(el);
  el.redraw = () => { if (w) { hideTip(); el.replaceChildren(draw(w)); } };
  return el;
}

const nice = (lo, hi, n = 4) => {
  const raw = (hi - lo) / n || 1, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= raw);
  const out = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(6));
  return out;
};
const gwTicks = (gws, w) => { const every = [1, 2, 4, 5, 10].find(k => gws.length / k * 26 <= w) || 10; return gws.filter((g, i) => (gws.length - 1 - i) % every === 0); };

/** Pushes labels apart so none overlap, keeping their order. */
function spread(items, gap, lo, hi) {
  items.sort((a, b) => a.want - b.want);
  items.forEach((x, i) => { x.y = Math.max(x.want, i ? items[i - 1].y + gap : lo); });
  for (let i = items.length - 1, m = hi; i >= 0; i--) { items[i].y = Math.min(items[i].y, m); m = items[i].y - gap; }
  return items;
}

/** Lines by gameweek, one per team, named at the right-hand end. */
export function lines({ series, invert, fmt = neat, label, picked, zero, tipOrder, ref, height = 360 }) {
  return chart(w => {
    const wide = w > 640, chosen = new Set(picked?.() || []), any = chosen.size > 0, one = series.length === 1;
    const gws = D.gws.filter(g => series.some(z => z.at[g] != null) || !one);
    const H = height * (wide ? 1.15 : 1), pad = { l: 34, r: one ? 10 : wide ? 170 : 46, t: 12, b: 24 };
    const vals = series.flatMap(z => Object.values(z.at)).concat(ref ? Object.values(ref.at) : []);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (zero) { lo = Math.min(0, lo); hi = Math.max(0, hi); } else if (!invert) { const m = (hi - lo) * .06 || 1; lo -= m; hi += m; }
    const X = g => pad.l + (gws.length < 2 ? .5 : (g - gws[0]) / (gws.at(-1) - gws[0])) * (w - pad.l - pad.r);
    const Y = v => { const k = (v - lo) / (hi - lo || 1); return pad.t + (invert ? k : 1 - k) * (H - pad.t - pad.b); };
    const ticks = invert && hi - lo < 12 ? Array.from({ length: hi - lo + 1 }, (_, i) => lo + i) : nice(lo, hi);
    const svg = s('svg', { viewBox: `0 0 ${w} ${H}`, height: H });
    ticks.forEach(t => add(svg, [s('line', { class: 'grid', x1: pad.l, x2: w - pad.r, y1: Y(t), y2: Y(t) }), s('text', { x: pad.l - 7, y: Y(t) + 4, 'text-anchor': 'end' }, fmt(t))]));
    gwTicks(gws, w - pad.l - pad.r).forEach(g => add(svg, s('text', { x: X(g), y: H - 6, 'text-anchor': 'middle' }, g)));
    const path = at => { let d = '', pen = false; for (const g of gws) { if (at[g] == null) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${X(g).toFixed(1)} ${Y(at[g]).toFixed(1)}`; pen = true; } return d; };
    if (ref) add(svg, s('path', { class: 'ref', fill: 'none', d: path(ref.at) }));
    const order = [...series].sort((a, b) => chosen.has(a.m?.slug) - chosen.has(b.m?.slug));
    for (const z of order) {
      const on = chosen.has(z.m.slug);
      add(svg, s('path', { class: `line ${cls(z.m)}${on ? ' sel' : any ? ' fade' : ''}`, d: path(z.at) }));
      const last = gws.filter(g => z.at[g] != null).at(-1);
      if (!any || on) add(svg, s('circle', { class: `dot ${cls(z.m)}`, cx: X(last), cy: Y(z.at[last]), r: 4.5 }));
    }
    if (!one) {
      const ends = series.map(z => { const last = gws.filter(g => z.at[g] != null).at(-1); return { z, x: X(last), want: Y(z.at[last]) }; });
      for (const e of spread(ends, 17, pad.t + 2, H - pad.b)) {
        const on = !any || chosen.has(e.z.m.slug);
        add(svg, [Math.abs(e.y - e.want) > 2 && s('line', { class: `leader ${cls(e.z.m)}${on ? '' : ' fade'}`, x1: e.x + 6, y1: e.want, x2: w - pad.r + 15, y2: e.y }),
          s('text', { class: `end${on ? '' : ' fade-t'}`, x: w - pad.r + 18, y: e.y + 5 }, wide ? e.z.m.name : e.z.m.tag)]);
      }
    }
    const cross = s('line', { class: 'cross', y1: pad.t, y2: H - pad.b, visibility: 'hidden' }), dots = s('g');
    add(svg, [cross, dots]);
    explore(svg, gws.map(g => ({ x: X(g), y: pad.t + 30 })), {
      label,
      find: x => gws.reduce((b, g, i) => Math.abs(X(g) - x) < Math.abs(X(gws[b]) - x) ? i : b, 0),
      mark: i => {
        cross.setAttribute('visibility', i < 0 ? 'hidden' : 'visible'); dots.replaceChildren();
        if (i < 0) return;
        const g = gws[i]; cross.setAttribute('x1', X(g)); cross.setAttribute('x2', X(g));
        for (const z of series) if (z.at[g] != null && (!any || chosen.has(z.m.slug))) add(dots, s('circle', { class: `dot ${cls(z.m)}`, cx: X(g), cy: Y(z.at[g]), r: 4 }));
      },
      content: i => {
        const g = gws[i], up = tipOrder === 'asc' || invert;
        const rows = series.filter(z => z.at[g] != null).sort((a, b) => (up ? 1 : -1) * (a.at[g] - b.at[g]));
        return [h('span', { class: 't' }, `Gameweek ${g}`), rows.map(z => h('span', { class: 'row' }, h('i', { class: cls(z.m) }), h('b', {}, fmt(z.at[g])), one ? '' : z.m.name)),
          ref?.at[g] != null && h('span', { class: 'row' }, h('b', {}, fmt(ref.at[g])), ref.name), h('a', { href: `#/gw/${g}` }, 'Open this week')];
      },
    });
    return svg;
  });
}

/** One column per gameweek, up or down from a baseline. */
export function columns({ items, label, m, fmt = neat, tip, ref, height = 190, tone, pair }) {
  return chart(w => {
    const pad = { l: 32, r: 4, t: 18, b: 22 }, H = height, vals = items.filter(d => d.v != null).map(d => d.v);
    const lo = Math.min(0, ...vals), hi = Math.max(ref?.v ?? 0, 1, ...vals), slot = (w - pad.l - pad.r) / items.length, bw = Math.min(24, Math.max(3, slot - 2));
    const Y = v => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b), X = i => pad.l + slot * (i + .5);
    const svg = s('svg', { viewBox: `0 0 ${w} ${H}`, height: H });
    nice(lo, hi, 3).forEach(t => add(svg, [s('line', { class: 'grid', x1: pad.l, x2: w - pad.r, y1: Y(t), y2: Y(t) }), s('text', { x: pad.l - 6, y: Y(t) + 4, 'text-anchor': 'end' }, fmt(t))]));
    const show = new Set(gwTicks(items.map(d => d.gw), w - pad.l));
    const best = vals.indexOf(Math.max(...vals)), marks = items.map((d, i) => {
      if (show.has(d.gw)) add(svg, s('text', { x: X(i), y: H - 5, 'text-anchor': 'middle' }, d.gw));
      if (d.v == null) return null;
      const y0 = Y(0), y1 = Y(d.v), r = Math.min(4, Math.abs(y1 - y0), bw / 2), k = d.v >= 0 ? 1 : -1, x = X(i) - bw / 2;
      const b = s('path', { class: `bar ${pair ? cls(pair[d.v >= 0 ? 0 : 1]) : m == null ? '' : cls(m)} ${tone ? (d.v >= 0 ? 'pos-f' : 'neg-f') : ''}`, d: `M${x} ${y0}V${y1 + k * r}Q${x} ${y1} ${x + r} ${y1}H${x + bw - r}Q${x + bw} ${y1} ${x + bw} ${y1 + k * r}V${y0}Z` });
      add(svg, b); return b;
    });
    const top = items.findIndex(d => d.v === Math.max(...vals));
    if (top >= 0 && hi > 0 && items[top].v > 0) add(svg, s('text', { class: 'strong', x: X(top), y: Y(items[top].v) - 5, 'text-anchor': 'middle' }, fmt(items[top].v)));
    add(svg, s('line', { class: 'base', x1: pad.l, x2: w - pad.r, y1: Y(0), y2: Y(0) }));
    if (ref) add(svg, s('line', { class: 'ref', x1: pad.l, x2: w - pad.r, y1: Y(ref.v), y2: Y(ref.v) }));
    explore(svg, items.map((d, i) => ({ x: X(i), y: Y(Math.max(0, d.v || 0)) })), {
      label, find: x => Math.max(0, Math.min(items.length - 1, Math.floor((x - pad.l) / slot))),
      mark: i => marks.forEach((b, j) => b?.classList.toggle('hot', j === i)), content: i => tip(items[i]),
    });
    return svg;
  });
}

/** Dots on two scales. The nearest dot answers, so small ones are easy to tap. */
export function scatter({ points, label, xName, yName, xFmt = neat, yFmt = neat, tip, height = 380, name }) {
  return chart(w => {
    const pad = { l: 36, r: 12, t: 22, b: 40 }, H = height;
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    const x0 = Math.min(...xs) - .3, x1 = Math.max(...xs) + .5, y0 = Math.min(0, ...ys), y1 = Math.max(...ys) * 1.06;
    const X = v => pad.l + (v - x0) / (x1 - x0) * (w - pad.l - pad.r), Y = v => pad.t + (1 - (v - y0) / (y1 - y0)) * (H - pad.t - pad.b);
    const svg = s('svg', { viewBox: `0 0 ${w} ${H}`, height: H });
    nice(y0, y1).forEach(t => add(svg, [s('line', { class: 'grid', x1: pad.l, x2: w - pad.r, y1: Y(t), y2: Y(t) }), s('text', { x: pad.l - 6, y: Y(t) + 4, 'text-anchor': 'end' }, yFmt(t))]));
    nice(x0, x1).forEach(t => add(svg, s('text', { x: X(t), y: H - 22, 'text-anchor': 'middle' }, xFmt(t))));
    add(svg, [s('text', { x: pad.l, y: 11 }, yName), s('text', { x: w - pad.r, y: H - 5, 'text-anchor': 'end' }, xName)]);
    const marks = points.map(p => { const c = s('circle', { cx: X(p.x), cy: Y(p.y), r: 4.5, fill: p.fill ? 'var(--ink)' : 'var(--paper)', stroke: p.fill ? 'var(--paper)' : 'var(--muted)', 'stroke-width': 1.5 }); add(svg, c); return c; });
    const used = [];
    for (const p of name) {
      const cx = X(p.x), cy = Y(p.y), tw = p.name.length * 6.6;
      const spots = [[cx + 8, cy + 4, 'start'], [cx - 8, cy + 4, 'end'], [cx, cy - 9, 'middle'], [cx, cy + 17, 'middle']];
      for (const [tx, ty, a] of spots) {
        const l = a === 'start' ? tx : a === 'end' ? tx - tw : tx - tw / 2, b = [l, ty - 11, l + tw, ty + 3];
        if (b[0] < pad.l || b[2] > w || b[1] < pad.t - 8) continue;
        if (used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) continue;
        if (points.some(q => q !== p && X(q.x) > b[0] - 3 && X(q.x) < b[2] + 3 && Y(q.y) > b[1] - 2 && Y(q.y) < b[3] + 2)) continue;
        used.push(b); add(svg, s('text', { class: 'strong', x: tx, y: ty, 'text-anchor': a }, p.name)); break;
      }
    }
    explore(svg, points.map(p => ({ x: X(p.x), y: Y(p.y) })), {
      label, find: (x, y) => points.reduce((b, p, i) => Math.hypot(X(p.x) - x, Y(p.y) - y) < Math.hypot(X(points[b].x) - x, Y(points[b].y) - y) ? i : b, 0),
      mark: i => marks.forEach((c, j) => { c.classList.toggle('hot', j === i); c.setAttribute('r', j === i ? 7 : 4.5); }), content: i => tip(points[i]),
    });
    return svg;
  });
}

/** One row of dots per team on a shared scale, with a line at the team's average. */
export function dotRows({ rows, label, fmt = neat, tip, max }) {
  return chart(w => {
    const rh = 46, pad = { l: 2, r: 12, t: 4, b: 24 }, H = pad.t + rows.length * rh + pad.b;
    const all = rows.flatMap(r => r.items), hi = max || Math.max(...all.map(d => d.v)), lo = Math.min(0, ...all.map(d => d.v));
    const X = v => pad.l + 6 + (v - lo) / (hi - lo) * (w - pad.l - pad.r - 6);
    const svg = s('svg', { viewBox: `0 0 ${w} ${H}`, height: H });
    nice(lo, hi, 5).forEach(t => add(svg, [s('line', { class: 'grid', x1: X(t), x2: X(t), y1: pad.t + 16, y2: H - pad.b }), s('text', { x: X(t), y: H - 7, 'text-anchor': 'middle' }, fmt(t))]));
    const pts = [];
    rows.forEach((r, i) => {
      const y = pad.t + i * rh;
      add(svg, [s('text', { class: 'end', x: 0, y: y + 14 }, r.m.name), s('text', { x: w, y: y + 13, 'text-anchor': 'end' }, r.note)]);
      const seen = {};
      for (const d of r.items) { const n = seen[d.v] = (seen[d.v] || 0) + 1; pts.push({ x: X(d.v), y: y + 30 + (n > 1 ? (n % 2 ? 1 : -1) * Math.ceil((n - 1) / 2) * 3 : 0), d, r }); }
      add(svg, s('line', { x1: X(r.avg), x2: X(r.avg), y1: y + 20, y2: y + 41, stroke: 'var(--ink)', 'stroke-width': 2.5 }));
    });
    const marks = pts.map(p => { const c = s('circle', { class: `dot ${cls(p.r.m)}`, cx: p.x, cy: p.y, r: 5, style: { 'stroke-width': 1 } }); add(svg, c); return c; });
    explore(svg, pts, {
      label, find: (x, y) => pts.reduce((b, p, i) => Math.hypot(p.x - x, p.y - y) < Math.hypot(pts[b].x - x, pts[b].y - y) ? i : b, 0),
      mark: i => marks.forEach((c, j) => c.setAttribute('r', j === i ? 8 : 5)), content: i => tip(pts[i].d, pts[i].r),
    });
    return svg;
  });
}

/** Bar rows in plain HTML. `v` may be negative; `ghost` draws a paler bar behind. */
export function bars(items, { max, min = 0, tone } = {}) {
  const hi = max ?? Math.max(0, ...items.map(d => Math.max(d.v, d.ghost ?? d.v))), lo = Math.min(min, 0, ...items.map(d => d.v)), span = hi - lo || 1, pc = v => `${(v - lo) / span * 100}%`;
  const at = (a, b) => ({ left: pc(Math.min(a, b)), width: `${Math.abs(a - b) / span * 100}%` });
  return h('ul', { class: 'rows' }, items.map(d => h('li', {},
    h('div', { class: 'top' }, h('span', {}, d.label), h('span', { class: 'big num' }, d.text ?? neat(d.v))),
    h('div', { class: 'track', 'aria-hidden': 'true' },
      d.ghost != null && h('i', { class: 'ghost', style: at(0, d.ghost) }),
      h('i', { class: `${d.m != null ? cls(d.m) : ''} ${d.v < 0 ? 'neg' : ''} ${tone ? (d.v < 0 ? 'minus' : 'plus') : ''}`, style: { ...at(0, d.v), ...(d.m == null && !tone ? { '--c': 'var(--ink)' } : {}) } }),
      lo < 0 && h('span', { class: 'zero', style: { left: pc(0) } })),
    d.sub && h('div', { class: 'sub' }, d.sub))));
}
export { key, tableOf };
