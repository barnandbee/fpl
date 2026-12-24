// Trophy pictures, and the pop-up where you can turn one round.
import { D, h } from './lib.js';

// models that are made in the winner's colour
const TINTED = new Set(['champion', 'armband', 'rosette']);
export const TINT = ['#de4181', '#9065f0', '#ba0d01', '#3811a0', '#116f42', '#4057c2', '#9a7d22', '#942b81', '#1c8cb4', '#6b1d26'];
export const trophySrc = (model, m) => `trophies/${TINTED.has(model) ? `${model}-${m.colour % TINT.length}` : model}.webp`;

/** A trophy you can tap. `size` is in rem. */
export const prize = (model, m, title, size, names = m.name) => h('button', { type: 'button', class: 'prize', 'aria-label': `${title}, ${names}: look at the trophy in 3D`, style: size && { '--size': `${size}rem` }, on: { click: () => open(model, m, title, names) } },
  h('img', { src: trophySrc(model, m), alt: '', width: 420, height: 420, loading: 'lazy', decoding: 'async' }));

async function open(model, m, title, names) {
  const canvas = h('canvas', { tabindex: '0', role: 'img', 'aria-label': `${title} trophy, engraved ${names}. Use the arrow keys to turn it.` }), still = h('img', { src: trophySrc(model, m), alt: '' });
  const note = h('p', { class: 'note' }, 'Fetching it from the cabinet.'), close = h('button', { type: 'button', class: 'shut', on: { click: () => box.close() } }, 'Put it back');
  const box = h('dialog', { class: 'case', 'aria-label': `${title} trophy` }, h('h2', {}, title), h('p', { class: 'who' }, names), h('div', { class: 'spin' }, still, canvas), note, close);
  let live = true, st, raf, last = 0, vel = 0, held = false;
  const gone = () => box.close();
  box.addEventListener('close', () => { live = false; cancelAnimationFrame(raf); st?.dispose(); removeEventListener('hashchange', gone); removeEventListener('resize', fit); box.remove(); });
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  addEventListener('hashchange', gone);
  document.body.append(box); box.showModal(); close.focus();
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, idle = calm ? 0 : .5;
  const fit = () => { if (st) { st.resize(canvas.clientWidth); st.draw(); } };
  try {
    const [T] = await Promise.all([import('./trophies.js'), document.fonts.load('40px "League Gothic"')]);
    if (!live) return;
    st = T.stage(canvas, model, { name: names, colour: TINT[m.colour % TINT.length] }, canvas.clientWidth);
  } catch { note.textContent = 'This browser cannot show it in 3D, so here is the photograph.'; canvas.remove(); return; }
  st.pivot.rotation.y = -.32; st.draw(); still.remove(); canvas.classList.add('ready'); vel = idle;
  note.textContent = 'Drag to turn it.';
  addEventListener('resize', fit);
  const tick = t => {
    if (!live) return;
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (!held && Math.abs(vel) > .001) { st.pivot.rotation.y += vel * dt; vel += (Math.sign(vel || 1) * idle - vel) * Math.min(1, dt * 1.6); st.draw(); }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  let x = 0, at = 0;
  canvas.addEventListener('pointerdown', e => { held = true; x = e.clientX; at = e.timeStamp; vel = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!held) return; const d = (e.clientX - x) * .011, dt = Math.max(8, e.timeStamp - at) / 1000; st.pivot.rotation.y += d; vel = Math.max(-9, Math.min(9, d / dt)); x = e.clientX; at = e.timeStamp; st.draw(); });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { held = false; if (calm) vel = 0; });
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); vel = 0; st.pivot.rotation.y += k * .22; st.draw(); } });
}
