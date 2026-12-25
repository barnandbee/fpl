// The 3D trophies. The same models make the still images in trophies/ and the versions you can spin.
import * as T from '../vendor/three.min.js';

const V = (x, y, z = 0) => new T.Vector3(x, y, z), V2 = (x, y) => new T.Vector2(x, y);
const metal = (color, roughness = .2) => new T.MeshPhysicalMaterial({ color, metalness: 1, roughness, clearcoat: .4, clearcoatRoughness: .15 });
const gloss = (color, roughness = .3, more) => new T.MeshPhysicalMaterial({ color, roughness, clearcoat: .8, clearcoatRoughness: .2, ...more });
// for flat faces turned to the camera, which would otherwise mirror the lamps and fade
const paint = (color, more) => new T.MeshPhysicalMaterial({ color, roughness: .75, envMapIntensity: .62, ...more });
const cloth = color => new T.MeshPhysicalMaterial({ color, roughness: .62, sheen: 1, sheenRoughness: .4, sheenColor: new T.Color(color).lerp(new T.Color('#fff'), .5), side: T.DoubleSide });
const GOLD = () => metal('#f2b21c', .17), SILVER = () => metal('#d5dae2', .15), BRONZE = () => metal('#b8692e', .25), IRON = () => metal('#5a5f69', .42);

function mesh(geo, mat, x = 0, y = 0, z = 0, set) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); set?.(m); m.castShadow = m.receiveShadow = true; return m; }
const group = (...kids) => { const g = new T.Group(); g.add(...kids.flat()); return g; };
const lathe = (pts, mat, n = 96) => mesh(new T.LatheGeometry(new T.SplineCurve(pts.map(p => V2(...p))).getPoints(90), n), Object.assign(mat, { side: T.DoubleSide }));
const tube = (pts, r, mat, closed = false, n = 90) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p)), closed), n, r, 18, closed), mat);
const extrude = (shape, depth, mat, bevel = .04, x = 0, y = 0, z = 0) => mesh(new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 40 }), mat, x, y, z);
const box = (w, h, d, mat, x, y, z, r = .04) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -b); s.lineTo(a, -b); s.lineTo(a, b); s.lineTo(-a, b); s.closePath(); const m = extrude(s, d - 2 * r, mat, r); m.geometry.translate(0, 0, -(d - 2 * r) / 2); m.position.set(x, y, z); return m; };
const ball = (r, mat, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => mesh(new T.SphereGeometry(r, 56, 40), mat, x, y, z, m => m.scale.set(sx, sy, sz));
const cyl = (a, b, h, mat, x = 0, y = 0, z = 0, set) => mesh(new T.CylinderGeometry(a, b, h, 72), mat, x, y, z, set);
const star = (r, q = .45, n = 5) => { const s = new T.Shape(); for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, k = i % 2 ? r * q : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); } s.closePath(); return s; };

/** Dark round base with a curved nameplate. The plate is engraved when a name is given. */
function plinth(name, trim = GOLD(), r = .86) {
  const dark = gloss('#1f1216', .22), g = group(cyl(r, r + .07, .42, dark, 0, .21), cyl(r + .1, r + .12, .1, trim, 0, .05), cyl(r + .02, r + .02, .05, trim, 0, .43));
  const plate = new T.MeshPhysicalMaterial({ color: '#ffffff', metalness: .85, roughness: .32, map: engraving(name) });
  g.add(mesh(new T.CylinderGeometry(r + .03, r + .07, .25, 48, 1, true, -.72, 1.44), plate, 0, .225));
  return g;
}
function engraving(name) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 190;
  const x = c.getContext('2d'); x.fillStyle = '#eec24f'; x.fillRect(0, 0, 1024, 190); x.strokeStyle = '#8a5a10'; x.lineWidth = 7; x.strokeRect(14, 14, 996, 162);
  if (name) { let s = 128; x.fillStyle = '#4b2c05'; x.textAlign = 'center'; x.textBaseline = 'middle'; do { x.font = `${s}px "League Gothic", sans-serif`; s -= 4; } while (x.measureText(name.toUpperCase()).width > 920); x.fillText(name.toUpperCase(), 512, 102); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
const on = (g, y = .45) => { g.position.y += y; return g; };

function cup(mat, { squash = 0, fluted = false } = {}) {
  const bowl = lathe([[0, .62], [.16, .64], [.42, .78], [.64, 1.12], [.7, 1.55], [.74, 1.98], [.8, 2.06], [.77, 2.08], [.69, 1.98], [.63, 1.5], [.5, 1.05], [0, .8]], mat);
  const stem = lathe([[.52, 0], [.5, .07], [.3, .13], [.13, .24], [.11, .36], [.2, .44], [.11, .52], [.18, .64], [0, .66]], mat);
  if (squash) { const p = bowl.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.exp(-(((x - .5) / .42) ** 2 + ((y - 1.55) / .4) ** 2 + ((z - .5) / .5) ** 2)); p.setXYZ(i, x - d * squash * .55 + Math.sin(y * 5) * .02, y - Math.max(0, x) * .16 * (y > 1.4) * (y - 1.4), z - d * squash * .75); } bowl.geometry.computeVertexNormals(); }
  const g = group(bowl, stem);
  if (fluted) for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; g.add(tube([[.2, .67], [.46, .82], [.655, 1.13]].map(([r, y]) => [Math.cos(a) * r, y, Math.sin(a) * r]), .022, mat, false, 24)); }
  return g;
}
const handle = (side, mat, r = .058) => tube([[.68, 1.86], [1.02, 2.0], [1.24, 1.72], [1.14, 1.3], [.86, 1.04], [.6, 1.08]].map(([x, y]) => [x * side, y, 0]), r, mat);

function armband(mat, trim, broken) {
  const g = new T.Group(), arc = broken ? Math.PI * 1.55 : Math.PI * 2;
  const wall = (r, h, m) => mesh(new T.CylinderGeometry(r, r * .96, h, 96, 1, true, broken ? .75 : 0, arc), Object.assign(m, { side: T.DoubleSide }));
  g.add(wall(.86, .8, mat)); for (const y of [-.4, .4]) { const t = mesh(new T.TorusGeometry(y > 0 ? .865 : .83, .05, 20, 96, arc), trim, 0, y, 0, m => { m.rotation.x = Math.PI / 2; if (broken) m.rotation.z = -(.75 + arc) + Math.PI / 2; }); g.add(t); }
  return g;
}
function letterC(mat, r = .3) { const s = new T.Shape(), a = .72; s.absarc(0, 0, r, a, Math.PI * 2 - a, false); s.absarc(0, 0, r * .56, Math.PI * 2 - a, a, true); s.closePath(); return extrude(s, .06, mat, .025); }
function ribbonTail(mat, x, turn) { const s = new T.Shape(); s.moveTo(-.2, 0); s.lineTo(.2, 0); s.lineTo(.25, -1.25); s.lineTo(0, -1.05); s.lineTo(-.25, -1.25); s.closePath(); const m = extrude(s, .025, mat, .008, x, 0, 0); m.rotation.z = turn; return m; }
function pleats(r0, r1, n, depth, mat) {
  const pos = [], idx = [];
  for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, z = i % 2 ? depth : 0, o = r1 * (i % 2 ? 1 : .965); pos.push(Math.cos(a) * r0, Math.sin(a) * r0, depth * .5, Math.cos(a) * o, Math.sin(a) * o, z); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return mesh(f, mat);
}
const one = () => { const s = new T.Shape(); [[-.05, -.3], [.1, -.3], [.1, .32], [-.03, .32], [-.17, .2], [-.17, .08], [-.05, .15]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return s; };

export const MODELS = {
  // the big one: silver, fluted, with ribbons in the winner's colour
  champion: ({ name, colour = '#de4181' }) => {
    const m = SILVER(), g = group(plinth(name), on(group(cup(m, { fluted: true }), handle(1, m, .07), handle(-1, m, .07))));
    const lid = lathe([[.78, 2.06], [.72, 2.14], [.42, 2.3], [.14, 2.4], [.08, 2.5], [0, 2.52]], m), gold = GOLD(); g.add(on(lid), extrude(star(.25), .07, gold, .025, 0, 3.17, -.035), cyl(.755, .74, .09, gold, 0, 2.3));
    for (const s of [1, -1]) for (const [col, lean, z] of [[colour, .16, .1], ['#fff3e6', -.1, .06]]) { const tail = ribbonTail(cloth(col), 1.13 * s, lean * s); tail.scale.set(.62, .92, 1); tail.position.set(1.13 * s, 1.95, z); g.add(tail); }
    for (const s of [1, -1]) g.add(ball(.13, cloth(colour), 1.14 * s, 1.93, .06, 1, .9, .8));
    return g;
  },
  cup: ({ name }) => { const m = GOLD(); return group(plinth(name), on(group(cup(m), handle(1, m), handle(-1, m), extrude(star(.3), .05, SILVER(), .025, 0, 1.5, .68)))); },
  dented: ({ name }) => {
    const m = metal('#8a4a22', .5), cupG = group(cup(m, { squash: 1.15 }), handle(-1, m)), fallen = tube([[0, 0], [.34, .12], [.54, -.14], [.42, -.54], [.12, -.78]].map(([x, y]) => [x, .06, y]), .058, m);
    cupG.rotation.z = -.13; fallen.position.set(.78, .06, 1.0); fallen.rotation.y = .5;
    return group(plinth(name, metal('#7d5a2c', .45)), on(cupG, .47), fallen);
  },
  bench: ({ name }) => {
    const wood = gloss('#d8902f', .38, { metalness: .55 }), m = GOLD(), g = new T.Group();
    for (const [y, z] of [[.62, -.02], [.62, .2], [.62, .42]]) g.add(box(2.3, .08, .18, wood, 0, y, z, .025));
    for (const y of [.94, 1.18, 1.42]) g.add(box(2.3, .18, .07, wood, 0, y, -.2 - (y - .94) * .22, .025));
    for (const x of [-.9, .9]) g.add(tube([[x, 0, .5], [x, .5, .46], [x, .57, .1], [x, .6, -.12], [x, 1.55, -.36]], .055, m), tube([[x, .5, -.05], [x, .25, -.22], [x, 0, -.4]], .055, m), tube([[x, .56, .46], [x, .88, .5], [x, .9, .1], [x, .92, -.2]], .045, m));
    return group(plinth(name, GOLD(), 1.16), on(g, .45));
  },
  armband: ({ name, colour = '#de4181' }) => { const g = armband(gloss(colour, .4), GOLD()), c = letterC(GOLD()); c.position.set(0, 0, .86); g.add(c); g.position.y = 1.45; g.rotation.x = .16; return group(plinth(name), cyl(.1, .3, .62, GOLD(), 0, .72), g); },
  brokenband: ({ name }) => { const g = armband(gloss('#4a3f52', .55), IRON(), true), c = letterC(IRON()); c.position.set(-.12, -.05, .84); c.rotation.z = -.55; g.add(c); g.position.y = 1.42; g.rotation.set(.12, .1, -.2); const crackle = gloss('#a4e01b', .3, { emissive: '#5d8a00' }); g.add(tube([[.62, .42, .62], [.72, .2, .52], [.6, .05, .64], [.74, -.2, .46], [.62, -.4, .58]], .022, crackle)); return group(plinth(name, IRON()), cyl(.09, .28, .6, IRON(), 0, .72), g); },
  padlock: ({ name }) => { const b = GOLD(), body = box(1.35, 1.12, .52, b, 0, 1.08, 0, .1), sh = tube([[-.42, 1.55], [-.42, 2.0], [-.3, 2.32], [0, 2.44], [.3, 2.32], [.42, 2.0], [.42, 1.55]], .105, SILVER()), dark = gloss('#1f1216', .4), k = new T.Shape(); k.absarc(0, .1, .14, -Math.PI * .3, Math.PI * 1.3); k.lineTo(-.12, -.28); k.lineTo(.12, -.28); k.closePath(); return group(plinth(name), body, sh, cyl(.31, .31, .05, SILVER(), 0, 1.08, .26, m => { m.rotation.x = Math.PI / 2; }), extrude(k, .03, dark, .008, 0, 1.1, .27)); },
  button: ({ name }) => {
    const g = group(mesh(new T.CylinderGeometry(.84, .92, .34, 96, 1, true), new T.MeshPhysicalMaterial({ map: hazard(), roughness: .35, clearcoat: .6 }), 0, .17), cyl(.84, .84, .02, gloss('#1f1216'), 0, .34), cyl(.68, .73, .14, SILVER(), 0, .4));
    g.add(lathe([[.58, .44], [.6, .72], [.55, .9], [.36, 1.03], [0, 1.08]], gloss('#d3161c', .14)));
    return group(plinth(name, GOLD(), .95), on(g, .45));
  },
  cannon: ({ name }) => {
    const m = GOLD(), wood = gloss('#8a2f22', .4), iron = IRON(), g = new T.Group();
    // a lathe turned on its side: breech at the back, muzzle at the front
    const gun = group(lathe([[0, -.98], [.1, -.95], [.13, -.86], [.06, -.78], [.3, -.72], [.37, -.6], [.36, -.3], [.31, .1], [.27, .6], [.25, .95], [.33, 1.05], [.34, 1.15], [.2, 1.18], [.17, .9], [0, .88]], m));
    for (const [y, r] of [[-.45, .375], [.05, .33], [.5, .29]]) gun.add(mesh(new T.TorusGeometry(r, .035, 16, 72), m, 0, y, 0, o => { o.rotation.x = Math.PI / 2; }));
    gun.rotation.z = -Math.PI / 2 + .24; gun.position.set(.06, 1.02, 0); g.add(gun);
    for (const z of [-.5, .5]) {
      const w = new T.Group(); w.add(mesh(new T.TorusGeometry(.56, .07, 20, 72), wood), mesh(new T.TorusGeometry(.62, .022, 12, 72), iron), cyl(.13, .13, .2, m, 0, 0, 0, o => { o.rotation.x = Math.PI / 2; }));
      for (let i = 0; i < 10; i++) w.add(cyl(.028, .036, .5, wood, Math.sin(i * Math.PI / 5) * .3, Math.cos(i * Math.PI / 5) * .3, 0, o => { o.rotation.z = -i * Math.PI / 5; }));
      w.position.set(.05, .64, z); g.add(w);
    }
    g.add(cyl(.06, .06, 1.1, iron, .05, .64, 0, o => { o.rotation.x = Math.PI / 2; })); for (const z of [-.2, .2]) g.add(tube([[.2, .7, z], [-.4, .5, z], [-1.0, .07, z * .7]], .065, wood));
    for (const [x, y, z] of [[.86, .13, .3], [.86, .13, .02], [1.08, .13, .16], [.93, .34, .16]]) g.add(ball(.135, iron, x, y, z));
    return group(plinth(name, GOLD(), 1.16), on(g, .45));
  },
  tiles: ({ name }) => {
    const g = new T.Group(), wood = gloss('#6d3a1c', .4), back = box(2.3, .5, .1, wood, 0, .42, -.1, .03); back.rotation.x = -.3;
    g.add(box(2.4, .14, .7, wood, 0, .08, .05, .04), back, box(2.4, .16, .1, wood, 0, .2, .32, .03));
    [['B', 3], ['A', 1], ['N', 1], ['T', 1], ['E', 1], ['R', 1]].forEach(([c, n], i) => { const t = tile(c, n, .36); t.position.set(-.93 + i * .372, .47 + (i % 3) * .012, .1); t.rotation.set(-.3, 0, (i % 2 ? 1 : -1) * .02); g.add(t); });
    const loose = tile('Q', 10, .36); loose.position.set(.72, .2, .62); loose.rotation.set(-1.3, 0, .5); g.add(loose);
    g.scale.setScalar(1.1); return group(plinth(name, GOLD(), 1.3), on(g, .45));
  },
  candlestick: ({ name }) => {
    const m = GOLD(), wax = gloss('#fff3e0', .5), g = group(lathe([[0, 0], [.52, 0], [.55, .07], [.42, .14], [.16, .24], [.1, .4], [.2, .52], [.1, .64], [.085, 1.0], [.17, 1.12], [.1, 1.22], [.34, 1.34], [.37, 1.4], [.16, 1.4], [0, 1.4]], m), cyl(.13, .14, .62, wax, 0, 1.7), cyl(.012, .012, .12, gloss('#241316'), 0, 2.06));
    const flame = lathe([[0, 0], [.08, .08], [.1, .18], [.05, .34], [0, .46]], gloss('#ffb52e', .4, { emissive: '#ff8a00', emissiveIntensity: .9 })); flame.position.y = 2.05; g.add(flame);
    // the dagger, left where anybody could find it
    const steel = SILVER(), s = new T.Shape(); s.moveTo(-.085, 0); s.lineTo(.085, 0); s.lineTo(.07, .7); s.lineTo(0, .92); s.lineTo(-.07, .7); s.closePath();
    const d = group(extrude(s, .02, steel, .015), box(.42, .07, .1, m, 0, -.03, .01, .025), cyl(.05, .055, .3, gloss('#7a1f3d', .4), 0, -.22, .01), ball(.075, m, 0, -.4, .01)); d.scale.setScalar(1.15); d.rotation.set(-1.25, 0, 1.45); d.position.set(.36, .1, .82); g.add(d);
    return group(plinth(name, GOLD(), 1.16), on(g));
  },
  blocks: ({ name }) => {
    const g = new T.Group(), s = .56, c = ['#de4181', '#1c8cb4', '#f0b429', '#116f42', '#9065f0', '#ba0d01'];
    [[2, -.6, 0, .1], [3, 0, 0, -.06], [5, .6, 0, .08], [7, -.31, 1, -.1], [11, .3, 1, .07], [13, 0, 2, .16]].forEach(([n, x, y, r], i) => { const b = mesh(new T.BoxGeometry(s, s, s), paint('#fff', { map: face(x => { x.fillStyle = '#fff3e0'; x.fillRect(0, 0, 256, 256); x.strokeStyle = c[i]; x.lineWidth = 34; x.strokeRect(17, 17, 222, 222); x.fillStyle = c[i]; x.font = '170px "League Gothic", sans-serif'; x.fillText(n, 128, 138); }) }), x, s / 2 + y * (s + .004), 0); b.rotation.y = r; g.add(b); });
    return group(plinth(name, GOLD(), 1.05), on(g));
  },
  signpost: ({ name }) => {
    const m = GOLD(), g = group(cyl(.06, .07, 2.35, IRON(), 0, 1.17), ball(.13, m, 0, 2.42), cyl(.22, .3, .1, IRON(), 0, .05)), c = ['#ba0d01', '#1c8cb4', '#f0b429', '#116f42', '#942b81', '#fff3e0'];
    c.forEach((k, i) => { const s = new T.Shape(), w = .82 + (i % 3) * .1; s.moveTo(-.2, -.115); s.lineTo(w, -.115); s.lineTo(w + .17, 0); s.lineTo(w, .115); s.lineTo(-.2, .115); s.closePath(); const p = extrude(s, .05, paint(k), .015, 0, 2.14 - i * .3, 0), dot = mesh(new T.TorusGeometry(.045, .014, 10, 28), i === 2 || i === 5 ? IRON() : m, w * .62, 0, .07), o = box(w * .42, .035, .02, i === 2 || i === 5 ? IRON() : m, w * .24, 0, .07, .008); p.add(dot, o); p.rotation.y = [.15, Math.PI - .25, -.35, Math.PI + .3, .4, Math.PI - .1][i]; g.add(p); });
    return group(plinth(name), on(g));
  },
  glove: ({ name }) => {
    const m = GOLD(), pad = metal('#fff0c0', .4), g = group(box(.98, .92, .34, m, 0, .98, 0, .14)), cap = (r, l) => new T.CapsuleGeometry(r, l, 12, 32);
    [[-.36, 1.62, .4, .1], [-.12, 1.74, .56, .03], [.12, 1.74, .54, -.04], [.35, 1.62, .4, -.12]].forEach(([x, y, l, r]) => { g.add(mesh(cap(.135, l), m, x, y, 0, o => { o.rotation.z = r; }), mesh(cap(.085, l * .8), pad, x, y, .085, o => { o.rotation.z = r; })); });
    g.add(mesh(cap(.15, .42), m, .66, 1.1, .02, o => { o.rotation.z = -.75; }), box(.68, .56, .06, pad, 0, 1.0, .19, .025), cyl(.4, .46, .3, m, 0, .36, 0, o => { o.scale.z = .6; }), cyl(.43, .43, .13, gloss('#7a1f3d', .4), 0, .52, 0, o => { o.scale.z = .6; }));
    return group(plinth(name), on(g, .28));
  },
  wall: ({ name }) => {
    const g = new T.Group(), gold = GOLD(), brick = ['#b4442f', '#a3392a', '#c25338'].map(c => paint(c));
    g.add(box(1.94, 1.34, .3, gloss('#dccbb8', .8, { clearcoat: 0 }), 0, .69, 0, .01));
    for (let r = 0; r < 6; r++) { const half = r % 2; for (let i = 0; i < 4 + half; i++) { const end = half && (i === 0 || i === 4), w = end ? .22 : .46, x = half ? (i === 0 ? -.86 : i === 4 ? .86 : -.73 + (i - .5) * .487 + .0) : -.73 + i * .487; g.add(box(w, .195, .4, r === 3 && i === 2 ? gold : brick[(r * 2 + i) % 3], x, .13 + r * .222, 0, .025)); } }
    g.add(box(2.1, .1, .5, gold, 0, 1.41, 0, .03)); const b = football(.27); b.position.set(.5, .27, .62); g.add(b);
    return group(plinth(name, GOLD(), 1.14), on(g));
  },
  gears: ({ name }) => {
    const cog = (r, n, mat, hub) => { const s = new T.Shape(), k = Math.PI * 2 / n; for (let i = 0; i < n; i++) for (const [a, q] of [[0, r], [.12, r * 1.17], [.38, r * 1.17], [.5, r]]) s[i || a ? 'lineTo' : 'moveTo'](Math.cos((i + a) * k) * q, Math.sin((i + a) * k) * q); s.closePath(); for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + .3, o = new T.Path(); o.absarc(Math.cos(a) * r * .6, Math.sin(a) * r * .6, r * .185, 0, Math.PI * 2, true); s.holes.push(o); } const m = extrude(s, .15, mat, .025); return group(m, cyl(r * .22, r * .22, .3, hub, 0, 0, .08, o => { o.rotation.x = Math.PI / 2; })); };
    const a = cog(.62, 16, GOLD(), IRON()), b = cog(.42, 11, SILVER(), GOLD()), c = cog(.3, 8, BRONZE(), SILVER()); a.position.set(-.34, .78, 0); b.position.set(.72, 1.22, 0); b.rotation.z = .1; c.position.set(.1, 1.78, 0); c.rotation.z = .25;
    return group(plinth(name, GOLD(), 1.0), on(group(a, b, c, cyl(.05, .07, .8, IRON(), -.34, .4, -.08), cyl(.05, .07, 1.2, IRON(), .72, .6, -.08), cyl(.05, .07, 1.75, IRON(), .1, .88, -.08))));
  },
  net: ({ name }) => {
    const post = gloss('#ffffff', .2), cord = gloss('#f4e9dc', .7), g = new T.Group(), w = 1.05, H = 1.25, d = .62, line = (...p) => g.add(tube(p, .009, cord, false, 12)), top = .24;
    g.add(tube([[-w, 0, 0], [-w, H, 0]], .055, post), tube([[w, 0, 0], [w, H, 0]], .055, post), tube([[-w, H, 0], [w, H, 0]], .055, post), ball(.055, post, -w, H, 0), ball(.055, post, w, H, 0));
    for (let i = 0; i <= 12; i++) { const x = -w + i * w / 6; line([x, H, 0], [x, H - .02, -top], [x, H * .5, -(top + d) / 2 - .06], [x, .01, -d]); }
    for (let i = 0; i <= 7; i++) { const y = .02 + i * (H - .04) / 7, z = -(d + (top - d) * (y / H)) - .03; line([-w, y, 0], [-w, y, z]); line([w, y, 0], [w, y, z]); line([-w, y, z], [0, y, z - .05], [w, y, z]); }
    const b = football(.34, GOLD()); b.position.set(.12, .36, .28); g.add(b, box(2.35, .05, 1.35, gloss('#3f8f45', .85, { clearcoat: .1 }), 0, 0, -.12, .02));
    return group(plinth(name, GOLD(), 1.24), on(g, .47));
  },
  cards: ({ name }) => {
    const card = (c, x, y, z, r) => { const o = box(.86, 1.24, .06, paint(c, { roughness: .55 }), x, y, z, .028); o.rotation.z = r; return o; }, m = SILVER();
    const whistle = group(cyl(.24, .24, .26, m, 0, 0, 0, o => { o.rotation.x = Math.PI / 2; }), box(.5, .17, .24, m, .3, .155, 0, .03), cyl(.09, .09, .28, gloss('#241316'), 0, 0, 0, o => { o.rotation.x = Math.PI / 2; }), mesh(new T.TorusGeometry(.09, .022, 12, 32), m, -.3, .08, 0)); whistle.position.set(.36, .25, .52); whistle.rotation.y = .3;
    return group(plinth(name, GOLD(), 1.0), on(group(card('#f7c61e', -.3, .86, -.09, .3), card('#f7c61e', -.03, .92, 0, .04), card('#d3161c', .27, .88, .1, -.24), whistle)));
  },
  bouquet: ({ name }) => {
    const g = new T.Group(), leaf = gloss('#3c8a4d', .6), tones = ['#f7a9c4', '#fff3ee', '#e76a98', '#ffd9c2'];
    const rose = (c, r) => { const m = cloth(c), o = group(ball(r * .55, m)); for (const [n, q, t, y] of [[3, .42, .5, .12], [5, .62, .8, 0]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + t, p = ball(r * .5, m, Math.cos(a) * r * q, r * y, Math.sin(a) * r * q, 1, 1, .42); p.rotation.set(0, Math.PI / 2 - a, 0); p.rotation.order = 'YXZ'; p.rotation.x = .3; o.add(p); } return o; };
    const spots = [[0, 0, 1]]; for (let i = 0; i < 6; i++) spots.push([.56, i * Math.PI / 3, 1]); for (let i = 0; i < 9; i++) spots.push([1.02, i * Math.PI * 2 / 9 + .2, .95]);
    spots.forEach(([t, a, k], i) => { const R = .66, x = Math.sin(t) * Math.cos(a) * R, z = Math.sin(t) * Math.sin(a) * R, y = Math.cos(t) * R, f = rose(tones[(i * 3 + (i > 6)) % 4], .265 * k); f.position.set(x, 1.42 + y * .85, z); f.quaternion.setFromUnitVectors(V(0, 1), V(x, y, z).normalize()); g.add(f); });
    for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9, l = ball(.24, leaf, Math.cos(a) * .72, 1.5, Math.sin(a) * .72, .5, .1, 1); l.rotation.set(0, -a + Math.PI / 2, 0); g.add(l); }
    const wrap = lathe([[.13, .1], [.12, .45], [.2, .8], [.62, 1.46]], cloth('#fff6f0')); g.add(ball(.5, leaf, 0, 1.52, 0, 1, .5, 1), wrap);
    const bow = cloth('#b9bfca'); g.add(mesh(new T.TorusGeometry(.15, .045, 14, 40), bow, 0, .56, 0, o => { o.rotation.x = Math.PI / 2; }), tube([[0, .56, .16], [-.32, .74, .24], [-.38, .46, .24], [0, .55, .18], [.32, .74, .24], [.38, .46, .24], [0, .56, .16]], .04, bow), tube([[0, .54, .18], [-.12, .3, .26], [-.18, .08, .22]], .035, bow), tube([[0, .54, .18], [.12, .3, .26], [.2, .1, .22]], .035, bow));
    return group(plinth(name, SILVER()), cyl(.1, .3, .2, SILVER(), 0, .53), on(g, .5));
  },
  book: ({ name }) => {
    const cover = paint('#116f42'), g = new T.Group(), m = GOLD(), label = mesh(new T.PlaneGeometry(1.0, .72), paint('#fff', { map: face(x => { x.fillStyle = '#116f42'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#ffd45c'; x.font = '215px "League Gothic", sans-serif'; x.fillText('A–Z', 128, 140); }) }), 0, 1.2, .268);
    g.add(box(1.3, 1.62, .07, cover, 0, .86, .23, .02), box(1.3, 1.62, .07, cover, 0, .86, -.23, .02), box(.08, 1.62, .52, cover, -.62, .86, 0, .03), box(1.18, 1.5, .4, gloss('#fff3e0', .85, { clearcoat: 0 }), .02, .86, 0, .01), label);
    for (const y of [.3, .5]) g.add(box(1.02, .035, .02, m, 0, y, .272, .008)); for (const y of [.35, .86, 1.37]) g.add(box(.03, .07, .5, m, -.665, y, 0, .012));
    ['#ba0d01', '#f0b429', '#1c8cb4', '#942b81', '#de4181'].forEach((c, i) => g.add(box(.1, .15, .025, gloss(c), .645, 1.42 - i * .24, .14 - i * .06, .01))); g.rotation.y = .3;
    return group(plinth(name), on(g, .42));
  },
  clock: ({ name }) => {
    const red = gloss('#d3161c', .2), m = GOLD(), ink = gloss('#241316', .4), g = new T.Group(), R = o => { o.rotation.x = Math.PI / 2; };
    g.add(cyl(.72, .72, .42, red, 0, 0, 0, R), mesh(new T.TorusGeometry(.7, .065, 20, 90), m, 0, 0, .21), cyl(.64, .64, .02, gloss('#fff8ee', .5), 0, 0, .215, R));
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, t = box(i % 3 ? .03 : .05, i % 3 ? .08 : .14, .02, ink, Math.sin(a) * .53, Math.cos(a) * .53, .235, .006); t.rotation.z = -a; g.add(t); }
    const hand = (l, w, a, mat, z) => { const o = group(box(w, l, .02, mat, 0, l / 2 - .05, 0, .006)); o.rotation.z = a; o.position.z = z; g.add(o); }; hand(.36, .06, .06, ink, .25); hand(.52, .042, .3, ink, .27); hand(.56, .018, .62, red, .29); g.add(cyl(.05, .05, .1, m, 0, 0, .26, R));
    for (const s of [-1, 1]) { const b = group(mesh(new T.SphereGeometry(.3, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), Object.assign(GOLD(), { side: T.DoubleSide })), ball(.05, m, 0, .31, 0), cyl(.03, .03, .2, IRON(), 0, -.06, 0)); b.position.set(s * .46, .72, 0); b.rotation.z = -s * .55; const foot = cyl(.06, .085, .34, m, s * .46, -.76, 0); foot.rotation.z = s * .5; g.add(b, foot); }
    g.add(box(.05, .26, .05, IRON(), 0, .84, 0, .015), ball(.075, IRON(), 0, 1.0, 0)); g.position.y = 1.33;
    return group(plinth(name), g);
  },
  worm: ({ name }) => {
    const m = GOLD(), red = gloss('#c8371f', .4), dark = gloss('#1f1216', .15), g = new T.Group();
    // a robin, leaning back against a worm that has other ideas
    const body = group(ball(.56, m, 0, 0, 0, 1.12, .95, .92), ball(.46, red, .2, .04, 0, 1.02, .98, .98), ball(.36, m, .4, .52, 0), ball(.27, red, .53, .43, 0, 1, 1, 1.02)); body.rotation.z = .12;
    for (const s of [1, -1]) {
      body.add(ball(.05, dark, .62, .62, .23 * s), ball(.36, metal('#c98a1c', .35), -.2, .08, .4 * s, 1.25, .72, .34));
      g.add(tube([[-.02, .55, .18 * s], [.02, .3, .2 * s], [0, .04, .2 * s]], .032, IRON())); for (const a of [-.35, 0, .35]) g.add(tube([[0, .04, .2 * s], [.24 * Math.cos(a), .02, .2 * s + .24 * Math.sin(a)]], .024, IRON()));
    }
    const tail = box(.62, .06, .3, metal('#c98a1c', .35), -.78, .2, 0, .025); tail.rotation.z = -.42; body.add(tail);
    const beak = cyl(0, .085, .26, gloss('#3b2a1e', .3), .8, .47, 0, o => { o.rotation.z = -Math.PI / 2 - .25; }); body.add(beak); body.position.set(-.12, .98, 0); g.add(body);
    g.add(tube([[.7, 1.5, .02], [.82, 1.38, .09], [.86, 1.1, .0], [.92, .8, .07], [.9, .45, -.03], [.96, .02, .02]], .05, gloss('#f08aa6', .3)), box(2.25, .1, 1.2, gloss('#3f8f45', .85, { clearcoat: .1 }), .1, 0, 0, .04), ball(.15, gloss('#5a3420', .9, { clearcoat: 0 }), .96, .04, .02, 1.3, .55, 1.2));
    g.rotation.y = -.25; return group(plinth(name, GOLD(), 1.2), on(g, .5));
  },
  owl: ({ name }) => {
    const m = metal('#a8652a', .38), pale = metal('#f3d9a4', .45), gold = GOLD(), dark = gloss('#1f1216', .12), g = new T.Group();
    g.add(ball(.6, m, 0, .98, 0, .95, 1.18, .82), ball(.47, pale, 0, .88, .2, .9, 1.08, .72), ball(.52, m, 0, 1.68, .02, 1.08, .86, .9));
    for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r % 2); i++) { const x = (i - (3 - (r % 2)) / 2) * .19, y = 1.16 - r * .17, z = .2 + .34 * Math.sqrt(Math.max(0, 1 - (x / .43) ** 2 - ((y - .88) / .51) ** 2)); g.add(ball(.062, m, x, y, z, 1, .8, .5)); }
    for (const s of [1, -1]) {
      const wing = ball(.42, metal('#7d4519', .4), .53 * s, .98, -.02, .34, 1.35, .82); wing.rotation.z = .12 * s; const ear = cyl(0, .15, .42, m, .36 * s, 2.12, .02); ear.rotation.z = -.42 * s;
      g.add(wing, ear, cyl(.245, .245, .06, pale, .235 * s, 1.72, .43, o => { o.rotation.x = Math.PI / 2; }), mesh(new T.TorusGeometry(.225, .035, 16, 60), gold, .235 * s, 1.72, .46), ball(.17, gloss('#ffc93a', .15), .235 * s, 1.72, .43, 1, 1, .5), ball(.095, dark, .235 * s, 1.72, .49, 1, 1, .5), ball(.026, gloss('#ffffff', .1), .235 * s + .035, 1.765, .54));
      for (const x of [-.09, 0, .09]) g.add(ball(.06, gold, .2 * s + x, .27, .3, .75, 1.1, 1.3));
    }
    g.add(cyl(.085, 0, .24, gold, 0, 1.54, .52, o => { o.rotation.x = .3; }), tube([[-1.05, .3, .02], [-.5, .2, .1], [.2, .22, .12], [1.0, .1, 0]], .095, gloss('#5a3420', .7, { clearcoat: .1 })));
    const s = new T.Shape(); s.absarc(0, 0, .52, .75, Math.PI * 2 - .75 + .0, false); s.absarc(.3, 0, .394, Math.PI * 2 - 1.1, 1.1, true); s.closePath(); const moon = extrude(s, .07, SILVER(), .025, -.72, 1.85, -.5); moon.rotation.z = .35; g.add(moon, extrude(star(.13), .04, gold, .012, .86, 2.2, -.3), extrude(star(.09), .04, gold, .012, 1.0, 1.72, -.3), cyl(.025, .025, 1.5, IRON(), -1.0, .9, -.46), cyl(.018, .018, 2.1, IRON(), .86, 1.1, -.3), cyl(.018, .018, 1.6, IRON(), 1.0, .85, -.3));
    return group(plinth(name, GOLD(), 1.16), on(g, .45));
  },
  rowz: ({ name }) => {
    const g = new T.Group(), step = gloss('#b9aca2', .85, { clearcoat: .1 }), c = ['#de4181', '#de4181', '#fff3e0', '#de4181'];
    for (let r = 0; r < 4; r++) { g.add(box(2.1, .3 * (r + 1), .44, step, 0, .15 * (r + 1), .62 - r * .42, .015)); for (let i = 0; i < 5; i++) { if (r === 3 && i === 3) continue; const x = -.8 + i * .4, y = .3 * (r + 1), z = .62 - r * .42, m = paint(c[r]); const back = box(.31, .34, .05, m, x, y + .24, z - .13, .02); back.rotation.x = -.12; g.add(box(.31, .05, .24, m, x, y + .09, z, .02), back); } }
    const b = football(.27); b.position.set(.42, 1.48, -.6); g.add(b); g.rotation.y = -.28;
    return group(plinth(name, GOLD(), 1.24), on(g));
  },
  gavel: ({ name }) => {
    // the case files, in sky blue, with the gavel waiting on top
    const g = new T.Group(), m = GOLD(), wood = gloss('#8a3f1c', .25), page = gloss('#fff6e6', .85, { clearcoat: 0 }), blue = ['#7fc0ea', '#5fa9da', '#94cdf0'];
    [[0, .05], [.05, -.07], [-.04, .04], [.03, -.03]].forEach(([x, r], i) => { const f = group(box(1.75, .045, 1.2, paint(blue[i % 3]), 0, .03, 0, .015), box(1.66, .17, 1.12, page, .01, .14, 0, .01), box(1.75, .045, 1.2, paint(blue[i % 3]), 0, .25, 0, .015)); f.position.set(x, i * .275, 0); f.rotation.y = r; g.add(f); });
    const label = group(box(.98, .66, .05, m, 0, 0, 0, .02), mesh(new T.PlaneGeometry(.88, .56), paint('#fff', { map: face(x => { x.fillStyle = '#fff6e6'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#ba0d01'; x.font = '270px "League Gothic", sans-serif'; x.scale(.72, 1); x.fillText('115', 178, 142); }) }), 0, 0, .03)); label.position.set(-.1, .58, .68); g.add(label);
    const head = group(cyl(.25, .25, .62, wood), cyl(.29, .29, .15, wood, 0, .37), cyl(.29, .29, .15, wood, 0, -.37), cyl(.262, .262, .05, m, 0, .24), cyl(.262, .262, .05, m, 0, -.24), cyl(.262, .262, .09, m)); head.rotation.z = Math.PI / 2;
    const gavel = group(head, cyl(.055, .075, 1.35, wood, 0, 0, .72, o => { o.rotation.x = Math.PI / 2; }), ball(.1, m, 0, 0, 1.42)); gavel.rotation.set(-.2, 1.0, 0); gavel.position.set(-.38, 1.55, -.12);
    g.add(cyl(.42, .48, .14, wood, -.38, 1.18, -.12), cyl(.43, .43, .03, m, -.38, 1.22, -.12), gavel);
    return group(plinth(name, GOLD(), 1.16), on(g, .45));
  },
  upturned: ({ name }) => {
    // the league cup of whoever is bottom: stood on its head, twentieth, with the ball on its foot
    const m = GOLD(), u = group(cup(m), handle(1, m), handle(-1, m)); u.rotation.z = Math.PI; u.position.y = 2.1;
    const disc = group(cyl(.31, .31, .06, paint('#ba0d01'), 0, 0, 0, o => { o.rotation.x = Math.PI / 2; }), mesh(new T.TorusGeometry(.31, .035, 16, 60), SILVER()), mesh(new T.PlaneGeometry(.4, .4), paint('#fff', { map: face(x => { x.fillStyle = '#ba0d01'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff6e6'; x.font = '190px "League Gothic", sans-serif'; x.fillText('20', 128, 138); }) }), 0, 0, .035)); disc.rotation.z = Math.PI; disc.position.set(0, .6, .74);
    const b = football(.3); b.position.set(0, 2.38, 0);
    return group(plinth(name), on(group(u, disc, b)));
  },
  barn: ({ name }) => {
    const g = new T.Group(), red = paint('#a8281c'), trim = paint('#fff3e0'), roof = gloss('#4a3f52', .5), m = GOLD(), w = .92, front = .5;
    const s = new T.Shape(); [[-w, 0], [w, 0], [w, .95], [.6, 1.42], [0, 1.68], [-.6, 1.42], [-w, .95]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); g.add(extrude(s, .9, red, .01, 0, 0, -.42));
    for (const k of [-1, 1]) for (const [x0, y0, x1, y1] of [[w + .1, .86, .6, 1.47], [.62, 1.46, -.01, 1.74]]) { const l = Math.hypot(x1 - x0, y1 - y0), r = box(l + .04, .08, 1.12, roof, k * (x0 + x1) / 2, (y0 + y1) / 2, .02, .025); r.rotation.z = k * Math.atan2(y1 - y0, x1 - x0); g.add(r); }
    // the double door that nobody can hit
    for (const k of [-1, 1]) { const x = k * .31, bar = (a, b, y, q, r = 0) => { const o = box(a, b, .04, trim, x, y, front + .035, .01); o.rotation.z = r; g.add(o); }; g.add(box(.6, .98, .05, paint('#8a1c14'), x, .5, front, .01)); bar(.6, .07, .06); bar(.6, .07, .95); bar(.07, .95, .5); g.children.at(-1).position.x = x - .265; bar(.07, .95, .5); g.children.at(-1).position.x = x + .265; bar(.98, .065, .5, 0, k * 1.08); g.add(ball(.04, m, k * .07, .5, front + .08)); }
    g.add(box(.34, .3, .05, trim, 0, 1.28, front, .01), box(.24, .2, .05, gloss('#241316', .4), 0, 1.28, front + .015, .01), box(2.5, .08, 1.9, gloss('#3f8f45', .85, { clearcoat: .1 }), 0, 0, .12, .03));
    for (const [x, y, z, r] of [[1.1, .19, .72, .16], [-1.08, .19, .5, .16], [-1.02, .19, .88, .16], [.98, 1.62, .45, .18]]) { const b = football(r); b.position.set(x, y, z); g.add(b); }
    return group(plinth(name, GOLD(), 1.24), on(g, .47));
  },
  bath: ({ name }) => {
    const g = new T.Group(), white = gloss('#fffaf4', .12), m = GOLD(), foam = gloss('#ffffff', .75, { clearcoat: .2 }), duck = gloss('#ffc91f', .2);
    const tub = lathe([[0, .3], [.36, .31], [.58, .45], [.68, .75], [.72, 1.04], [.8, 1.1], [.78, 1.13], [.68, 1.08], [.62, .8], [.5, .55], [0, .48]], white); tub.scale.set(1.5, 1, .92); g.add(tub);
    for (const x of [-.62, .62]) for (const z of [-.36, .36]) g.add(tube([[x, .5, z], [x * 1.18, .34, z * 1.2], [x * 1.1, .14, z * 1.22], [x * 1.22, .05, z * 1.4]], .06, m), ball(.095, m, x * 1.22, .08, z * 1.4));
    const water = cyl(.66, .66, .03, gloss('#8fd0ea', .08), 0, .97, 0); water.scale.set(1.48, 1, .9); g.add(water);
    for (let i = 0; i < 46; i++) { const a = i * 2.39996, q = Math.sqrt((i + .5) / 46), x = Math.cos(a) * q * .86, z = Math.sin(a) * q * .5; if (x > .3 && z > -.1) continue; g.add(ball(.1 + (i * 7 % 5) * .02, foam, x, 1.03 + (1 - q) * .16, z)); }
    const d = group(ball(.2, duck, 0, 0, 0, 1.25, .85, 1), ball(.135, duck, .13, .24, 0), cyl(0, .055, .14, gloss('#f0761c', .3), .29, .22, 0, o => { o.rotation.z = -Math.PI / 2; }), cyl(0, .09, .2, duck, -.25, .1, 0, o => { o.rotation.z = .9; }), ...[-1, 1].map(k => ball(.022, gloss('#241316', .2), .22, .29, .07 * k))); d.position.set(.55, 1.13, .22); d.rotation.y = -.5; g.add(d);
    g.add(tube([[-1.24, .1, 0], [-1.24, 1.2, 0], [-1.2, 1.52, 0], [-.98, 1.56, 0], [-.88, 1.4, 0]], .055, m)); for (const z of [-.17, .17]) g.add(cyl(.03, .03, .2, m, -1.24, 1.22, z * .6, o => { o.rotation.x = Math.PI / 2; }), ball(.075, m, -1.24, 1.22, z));
    // the shirt he will not be needing, over the side
    const shirt = cloth('#de4181'); g.add(box(.5, .52, .05, shirt, -.28, .84, .735, .02), box(.17, .24, .05, shirt, -.58, .95, .72, .02), box(.17, .24, .05, shirt, .02, .95, .73, .02), mesh(new T.PlaneGeometry(.3, .32), paint('#fff', { map: face(x => { x.fillStyle = '#de4181'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#fff6e6'; x.font = '240px "League Gothic", sans-serif'; x.fillText('9', 128, 140); }) }), -.28, .82, .764));
    return group(plinth(name, GOLD(), 1.3), on(g, .45));
  },
  sheep: ({ name }) => {
    const g = new T.Group(), wool = gloss('#fff8ee', .85, { clearcoat: .05 }), dark = gloss('#2b1d22', .45), m = GOLD();
    const sheep = lead => { const o = new T.Group(), core = ball(.5, wool, 0, .86, 0, 1.25, .92, .95); o.add(core);
      for (let i = 0; i < 70; i++) { const y = 1 - 2 * (i + .5) / 70, r = Math.sqrt(1 - y * y), a = i * 2.39996; o.add(ball(.135, wool, Math.cos(a) * r * .6, .86 + y * .44, Math.sin(a) * r * .46)); }
      o.add(ball(.23, dark, .74, 1.12, 0, 1.05, 1.2, .85)); for (const [x, y, z] of [[.66, 1.4, 0], [.6, 1.36, .13], [.6, 1.36, -.13], [.54, 1.46, 0]]) o.add(ball(.12, wool, x, y, z));
      for (const k of [-1, 1]) { const e = ball(.13, dark, .62, 1.2, .26 * k, .5, .42, 1.1); e.rotation.x = .3 * k; o.add(e, ball(.042, gloss('#ffffff', .2), .9, 1.2, .1 * k), ball(.022, gloss('#120a0c', .1), .935, 1.2, .105 * k)); for (const x of [-.34, .34]) o.add(cyl(.065, .055, .5, dark, x, .26, .22 * k)); }
      if (lead) o.add(ball(.09, m, .84, .8, 0)); return o; };
    [[.12, .32, 1, -.45, 1], [-.72, -.42, .62, -.3], [.62, -.55, .62, -.6], [-.02, -.72, .56, -.4]].forEach(([x, z, k, r, lead]) => { const o = sheep(lead); o.position.set(x, .04, z); o.scale.setScalar(k); o.rotation.y = r; g.add(o); });
    g.add(cyl(1.14, 1.18, .1, gloss('#3f8f45', .85, { clearcoat: .1 }), 0, .01, 0)); return group(plinth(name, GOLD(), 1.16), on(g, .49));
  },
  guitar: ({ name }) => {
    // plugged in, turned up, and a few decades early
    const g = new T.Group(), m = GOLD(), chrome = SILVER(), red = paint('#a80d16', { clearcoat: .35, clearcoatRoughness: .3 }), ink = gloss('#241316', .35), cream = gloss('#fff3e0', .4), axe = new T.Group();
    const s = new T.Shape(); s.moveTo(0, -.62); s.bezierCurveTo(.5, -.64, .66, -.3, .52, -.02); s.bezierCurveTo(.44, .14, .42, .2, .47, .34); s.bezierCurveTo(.54, .56, .36, .66, .24, .52); s.bezierCurveTo(.18, .44, .12, .42, 0, .42); s.bezierCurveTo(-.12, .42, -.18, .44, -.24, .52); s.bezierCurveTo(-.36, .66, -.54, .56, -.47, .34); s.bezierCurveTo(-.42, .2, -.44, .14, -.52, -.02); s.bezierCurveTo(-.66, -.3, -.5, -.64, 0, -.62);
    axe.add(extrude(s, .13, red, .045, 0, 0, -.065), box(.13, 1.2, .07, gloss('#5a3420', .4), 0, .98, .11, .015));
    for (let i = 0; i < 11; i++) axe.add(box(.13, .012, .02, chrome, 0, .5 + 1.02 * (1 - .9 ** i) / (1 - .9 ** 11), .15, .004));
    for (const y of [.62, .84, 1.02, 1.2]) axe.add(ball(.02, cream, 0, y, .147, 1, 1, .3));
    const h = new T.Shape(); [[-.075, 0], [.075, 0], [.15, .16], [.12, .36], [0, .31], [-.12, .36], [-.15, .16]].forEach(([x, y], i) => h[i ? 'lineTo' : 'moveTo'](x, y)); h.closePath(); const top = extrude(h, .05, ink, .012, 0, 1.57, .07); axe.add(top);
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) axe.add(cyl(.018, .018, .09, chrome, k * .165, 1.68 + i * .085, .1, o => { o.rotation.z = Math.PI / 2; }), ball(.032, m, k * .215, 1.68 + i * .085, .1));
    for (const y of [.2, -.06]) axe.add(box(.3, .11, .05, chrome, 0, y, .125, .015)); axe.add(box(.3, .05, .06, m, 0, -.26, .13, .012), box(.22, .05, .05, m, 0, -.4, .125, .012));
    for (const [x, y] of [[.32, -.2], [.4, -.34], [.24, -.36], [.34, -.48]]) axe.add(cyl(.045, .05, .05, m, x, y, .135, o => { o.rotation.x = Math.PI / 2; }));
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .019; axe.add(tube([[x * 1.7, -.38, .165], [x * 1.6, -.26, .175], [x, 1.57, .163], [x * 1.5, 1.68 + (i % 3) * .08, .135]], .0035, chrome, false, 24)); }
    axe.scale.setScalar(1.12); axe.position.set(.2, .74, .34); axe.rotation.set(-.12, 0, -.2); g.add(axe);
    // the amplifier it is leaning on
    g.add(box(1.5, 1.12, .55, ink, -.12, .58, -.22, .05), box(1.32, .72, .03, gloss('#8a7a6c', .9, { clearcoat: 0 }), -.12, .44, .06, .01), box(1.32, .17, .03, m, -.12, .96, .06, .01));
    for (let i = 0; i < 6; i++) g.add(cyl(.04, .045, .06, ink, -.64 + i * .15, .96, .1, o => { o.rotation.x = Math.PI / 2; })); g.add(ball(.03, gloss('#ff3b30', .2, { emissive: '#d3161c', emissiveIntensity: .9 }), .44, .96, .09), tube([[-.4, 1.13, -.22], [-.36, 1.25, -.22], [.12, 1.25, -.22], [.16, 1.13, -.22]], .035, ink));
    g.add(tube([[.42, .3, .5], [.72, .08, .66], [.4, .03, .82], [-.2, .03, .74], [-.62, .03, .5], [-.86, .3, .2], [-.6, .93, .12]], .02, ink));
    // lightning, in case anyone is still unsure
    const bolt = new T.Shape(); [[.08, .46], [-.18, -.04], [-.02, -.04], [-.1, -.46], [.2, .1], [.03, .1], [.17, .46]].forEach(([x, y], i) => bolt[i ? 'lineTo' : 'moveTo'](x, y)); bolt.closePath(); const z = extrude(bolt, .06, gloss('#ffc91f', .2), .02, -.72, 1.62, -.2); z.rotation.z = .12; g.add(z);
    return group(plinth(name, GOLD(), 1.14), on(g, .45));
  },
  crystal: ({ name }) => {
    const glass = new T.MeshPhysicalMaterial({ color: '#b8a5ff', roughness: .03, metalness: .05, transparent: true, opacity: .5, clearcoat: 1, envMapIntensity: 1.7, depthWrite: false }), core = gloss('#7f4fe0', .2, { emissive: '#43209a', emissiveIntensity: .7 }), g = GOLD(), y = 1.65;
    const b = ball(.78, glass, 0, y); b.renderOrder = 3;
    const swirl = Array.from({ length: 3 }, (_, k) => tube(Array.from({ length: 26 }, (_, i) => { const a = i / 25 * Math.PI * 2.4 + k * 2.1, r = .1 + i / 25 * .44; return [Math.cos(a) * r, y + (i / 25 - .5) * .75, Math.sin(a) * r]; }), .035, core));
    const stars = [[.2, .2, .42], [-.3, -.12, .4], [.05, -.36, .42], [-.12, .38, .3]].map(([a, c, z]) => extrude(star(.095), .02, g, .008, a, y + c, z));
    return group(plinth(name), lathe([[.66, .45], [.6, .55], [.36, .66], [.34, .76], [.55, .9], [.62, 1.04], [.55, 1.02], [.3, .88], [0, .84]], g), ...swirl, ...stars, b);
  },
  coaster: ({ name }) => {
    const rail = metal('#d3161c', .25), tie = GOLD(), n = 200, f = t => { const a = t * Math.PI * 2; const loop = Math.exp(-(((t - .25) / .13) ** 2)); return V(1.02 * Math.cos(a) + 0, .62 + .38 * Math.sin(a * 2 + 2.2) + loop * .9, .62 * Math.sin(a)); };
    const curve = new T.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => f(i / 48)), true), g = new T.Group(), side = d => new T.CatmullRomCurve3(Array.from({ length: 96 }, (_, i) => { const p = curve.getPointAt(i / 96), t = curve.getTangentAt(i / 96), s = V(t.z, 0, -t.x).normalize().multiplyScalar(d); return p.add(s); }), true);
    for (const d of [-.1, .1]) g.add(mesh(new T.TubeGeometry(side(d), n * 2, .034, 12, true), rail));
    for (let i = 0; i < 44; i++) { const p = curve.getPointAt(i / 44), t = curve.getTangentAt(i / 44), q = cyl(.018, .018, .24, tie, p.x, p.y, p.z); q.quaternion.setFromUnitVectors(V(0, 1), V(t.z, 0, -t.x).normalize()); g.add(q); if (i % 4 === 0) g.add(cyl(.026, .026, p.y, SILVER(), p.x, p.y / 2, p.z)); }
    [0, .055, .11].forEach((o, k) => { const at = .345 + o, p = curve.getPointAt(at), t = curve.getTangentAt(at), c = group(box(.27, .2, .3, gloss(k ? '#4057c2' : '#f0b429', .25), 0, .12, 0, .05), ball(.085, gloss('#fff3e6', .5), 0, .3, 0), ball(.05, gloss('#fff3e6'), .13, .36, 0), ball(.05, gloss('#fff3e6'), -.13, .36, 0)); c.position.copy(p); c.lookAt(p.clone().add(t)); g.add(c); });
    return group(plinth(name, GOLD(), 1.12), on(g, .45));
  },
  medal: ({ name, colour = '#ba0d01' }) => {
    const s = SILVER(), g = group(cyl(.86, .86, .13, s, 0, 0, 0, m => { m.rotation.x = Math.PI / 2; }), mesh(new T.TorusGeometry(.84, .07, 24, 96), s), mesh(new T.TorusGeometry(.66, .02, 16, 96), s, 0, 0, .07)), pad = metal('#6e7480', .3);
    g.add(ball(.27, pad, 0, -.17, .08, 1.15, .9, .22), ...[[-.35, .1, .3], [-.135, .33, .06], [.135, .33, -.06], [.35, .1, -.3]].map(([x, y, r]) => { const b = ball(.115, pad, x, y, .08, .85, 1.25, .35); b.rotation.z = r; return b; }));
    const c = cloth(colour), w = cloth('#fff3e6'); for (const k of [-1, 1]) { const strip = (m, x, wd, z) => { const q = new T.Shape(); q.moveTo(-wd, 0); q.lineTo(wd, 0); q.lineTo(wd, 1.5); q.lineTo(-wd, 1.5); q.closePath(); const o = extrude(q, .02, m, .006, x, .86, z); return o; }; const t = group(strip(c, 0, .25, -.05), strip(w, 0, .07, -.02)); t.rotation.z = -k * .34; t.position.set(-k * .27, .02, k * .035); g.add(t); }
    g.add(mesh(new T.TorusGeometry(.14, .035, 16, 48), s, 0, .97, 0)); g.position.y = 1.5; return group(plinth(name, SILVER()), cyl(.05, .2, .3, s, 0, .55), g);
  },
  house: ({ name }) => {
    const wall = gloss('#fff0dc', .5), g = group(box(1.5, .95, 1.05, wall, 0, .5, 0, .03)), gable = new T.Shape(); gable.moveTo(-.75, 0); gable.lineTo(.75, 0); gable.lineTo(0, .66); gable.closePath(); const gb = extrude(gable, 1.0, wall, .01, 0, .96, -.5); g.add(gb);
    for (const k of [-1, 1]) { const r = box(1.16, .1, 1.35, GOLD(), k * .44, 1.31, 0, .03); r.rotation.z = -k * .722; g.add(r); }
    const glow = gloss('#ffd76a', .3, { emissive: '#c07a00', emissiveIntensity: .5 }), frame = gloss('#7a1f3d', .4);
    for (const x of [-.46, .46]) g.add(box(.36, .38, .06, frame, x, .6, .53, .015), box(.28, .3, .05, glow, x, .6, .55, .01), box(.03, .32, .04, frame, x, .6, .575, .005), box(.32, .03, .04, frame, x, .6, .575, .005));
    g.add(box(.32, .6, .08, frame, 0, .32, .53, .02), ball(.03, GOLD(), .1, .32, .6), box(.2, .55, .2, gloss('#c8602f', .6), .42, 1.6, -.2, .02), box(1.9, .08, 1.45, gloss('#4c9a48', .8), 0, .02, 0, .03));
    [[.42, 2.0, -.2, .1], [.52, 2.18, -.16, .13], [.68, 2.4, -.14, .16]].forEach(([x, y, z, r]) => g.add(ball(r, gloss('#ffffff', .9), x, y, z)));
    return group(plinth(name, GOLD(), 1.1), on(g, .46));
  },
  lifebelt: ({ name }) => {
    const g = new T.Group(), red = gloss('#d3161c', .3), white = gloss('#fff6ec', .3), rope = gloss('#e4c48c', .8);
    for (let i = 0; i < 8; i++) g.add(mesh(new T.TorusGeometry(.72, .25, 32, 24, Math.PI / 4 + .002), i % 2 ? white : red, 0, 0, 0, m => { m.rotation.z = i * Math.PI / 4 + Math.PI / 8; }));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4 + Math.PI / 8 - Math.PI / 8, b = a + Math.PI / 2, mid = (a + b) / 2, P = (q, r) => [Math.cos(q) * r, Math.sin(q) * r, .04]; g.add(tube([P(a, .99), P(a + .3, 1.12), P(mid, 1.17), P(b - .3, 1.12), P(b, .99)], .032, rope)); g.add(mesh(new T.TorusGeometry(.262, .035, 14, 40), rope, Math.cos(a) * .72, Math.sin(a) * .72, 0, m => { m.rotation.set(Math.PI / 2, a, 0, 'ZYX'); m.rotation.order = 'ZYX'; m.rotation.z = a; m.rotation.y = 0; m.rotation.x = Math.PI / 2; })); }
    g.position.y = 1.62; return group(plinth(name), cyl(.16, .34, .22, GOLD(), 0, .55), g);
  },
  piggy: ({ name }) => {
    const p = gloss('#f58fb4', .22), d = gloss('#d9638f', .3), ink = gloss('#241316', .3), g = group(ball(.78, p, 0, .92, 0, 1.22, 1, 1), ball(.3, p, .88, .98, 0, .75, 1, 1.05), cyl(.24, .24, .2, d, 1.09, .95, 0, m => { m.rotation.z = Math.PI / 2; }));
    for (const z of [-.09, .09]) g.add(ball(.045, ink, 1.19, .95, z, .5, 1.2, 1)); for (const z of [-.3, .3]) g.add(ball(.055, ink, .84, 1.24, z));
    for (const z of [-.36, .36]) { const e = mesh(new T.ConeGeometry(.2, .36, 32), d, .52, 1.62, z, m => { m.scale.z = .5; m.rotation.x = z; m.rotation.z = -.35; }); g.add(e); }
    for (const x of [-.48, .48]) for (const z of [-.36, .36]) g.add(cyl(.16, .13, .4, p, x, .2, z)); g.add(tube(Array.from({ length: 24 }, (_, i) => [-.92 - i * .012, 1.05 + Math.sin(i * .62) * .09, Math.cos(i * .62) * .09]), .034, d));
    g.add(box(.52, .02, .1, ink, 0, 1.695, 0, .008)); const coin = cyl(.3, .3, .06, GOLD(), 0, 1.95, 0, m => { m.rotation.x = Math.PI / 2; }), rim = mesh(new T.TorusGeometry(.29, .035, 16, 64), GOLD(), 0, 1.95, 0); g.add(coin, rim); g.rotation.y = -.45;
    for (const [x, z, n] of [[-.95, .55, 3], [.35, .85, 2], [-.4, .95, 1]]) for (let i = 0; i < n; i++) g.add(cyl(.17, .17, .055, GOLD(), x, .03 + i * .062, z));
    return group(plinth(name, GOLD(), 1.14), on(g, .46));
  },
  spoon: ({ name }) => {
    const wood = new T.MeshPhysicalMaterial({ color: '#b97a42', roughness: .55, clearcoat: .25, map: grain() }), g = group(ball(.5, wood, 0, 1.72, 0, .86, 1.14, .34)), hollow = ball(.41, gloss('#8b5426', .6), 0, 1.74, .11, .84, 1.12, .2); g.add(hollow, lathe([[.075, -1.0], [.115, -.95], [.12, -.6], [.075, .2], [.09, 1.0], [.17, 1.3], [0, 1.36]], wood));
    g.position.y = 1.52; g.rotation.set(-.05, 0, -.16); const bow = cloth('#7a1f3d'); g.add(tube([[-.02, .32, .1], [-.36, .52, .14], [-.42, .22, .14], [-.02, .3, .12], [.36, .52, .14], [.42, .22, .14], [.02, .3, .1]], .055, bow), tube([[0, .3, .13], [-.14, .02, .18], [-.2, -.25, .14]], .048, bow), tube([[0, .3, .13], [.14, .04, .18], [.24, -.2, .14]], .048, bow), ball(.085, bow, 0, .31, .14));
    return group(plinth(name, BRONZE()), g);
  },
  rosette: ({ colour = '#de4181' }) => {
    const c = cloth(colour), w = cloth('#fff3e6'), g = group(ribbonTail(c, -.3, -.2), ribbonTail(w, 0, 0), ribbonTail(c, .3, .2)); g.children.forEach((t, i) => { t.position.y = -.45; t.position.z = i === 1 ? .03 : -.02; });
    const a = pleats(.4, 1.18, 34, .2, c), b = pleats(.35, .9, 28, .16, w), d = pleats(.3, .7, 22, .12, c); b.position.z = .13; d.position.z = .24; const gold = GOLD();
    g.add(a, b, d, cyl(.52, .52, .1, gold, 0, 0, .34, m => { m.rotation.x = Math.PI / 2; }), mesh(new T.TorusGeometry(.5, .045, 18, 80), gold, 0, 0, .39), extrude(one(), .05, gloss('#241316', .3), .015, .01, -.01, .395)); g.position.y = 1.95; return g;
  },
};
/** A square picture drawn on a canvas, for faces that carry letters or numbers. */
function face(draw) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; draw(x); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
/** A letter tile with its value in the corner. */
function tile(letter, n, s) {
  const front = mesh(new T.PlaneGeometry(s * .9, s * .9), paint('#fff', { map: face(x => { x.fillStyle = '#f3dcae'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#241316'; x.font = '205px "League Gothic", sans-serif'; x.fillText(letter, n > 9 ? 108 : 118, 132); x.font = '68px "League Gothic", sans-serif'; x.fillText(n, n > 9 ? 212 : 220, 212); }) }), 0, 0, .046);
  return group(box(s, s, .09, gloss('#f3dcae', .45), 0, 0, 0, .02), front);
}
/** A football: twelve dark patches spread evenly over a ball. */
function football(r, mat = gloss('#fffaf2', .25)) {
  const g = group(ball(r, mat)), dark = gloss('#241316', .3), p = (1 + Math.sqrt(5)) / 2;
  for (const a of [-1, 1]) for (const b of [-p, p]) for (const v of [V(0, a, b), V(a, b, 0), V(b, 0, a)]) { const d = v.normalize(), o = mesh(new T.SphereGeometry(r * 1.03, 5, 6, 0, Math.PI * 2, 0, .4), dark); o.quaternion.setFromUnitVectors(V(0, 1), d); g.add(o); }
  g.rotation.set(.35, .3, .1); return g;
}
function hazard() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#f7bd1e'; x.fillRect(0, 0, 1024, 64); x.fillStyle = '#1f1216';
  for (let i = -1; i < 17; i++) { const k = i * 64; x.beginPath(); x.moveTo(k, 64); x.lineTo(k + 32, 64); x.lineTo(k + 64, 0); x.lineTo(k + 32, 0); x.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function grain() { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(110,60,20,${.1 + (i * 7 % 5) * .05})`; x.lineWidth = 1 + i % 3; x.beginPath(); const k = i * 2.5; x.moveTo(k, 0); x.bezierCurveTo(k + 5, 80, k - 5, 160, k + 2, 256); x.stroke(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }

/** Soft boxes in a dark room, which is what makes the metal look like metal. */
function studio(renderer) {
  const s = new T.Scene(), lamp = (w, h, x, y, z, i, c = '#fff') => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: '#6b585e', side: T.BackSide })));
  lamp(9, 5, -8, 7, 6, 9, '#fff4e6'); lamp(3.5, 12, 10, 2, 4, 7, '#ffe2d2'); lamp(12, 3, 0, 11, -4, 6); lamp(3, 10, -11, 0, -5, 4, '#ffc7dc'); lamp(8, 2, 2, -7, 7, 1.6, '#ffd0a0'); lamp(20, 6, -3, -2.4, 13, 2.3, '#fff1e4'); lamp(14, 5, 9, 1, 10, 1.3, '#ffe9da'); lamp(5, 2.2, 3, 5, 14, 3.2);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}

/** Sets up one trophy on a canvas and returns what is needed to draw and turn it. */
export function stage(canvas, model, opts = {}, size) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opts.still });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(); scene.environment = studio(renderer);
  const sun = new T.DirectionalLight('#fff', 1.6); sun.position.set(-3, 6, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -2.5, right: 2.5, top: 4, bottom: -2.5 }); scene.add(sun);
  const pivot = new T.Group(); pivot.add((MODELS[model] || MODELS.cup)(opts)); scene.add(pivot);
  const b = new T.Box3().setFromObject(pivot), c = b.getCenter(V(0, 0)), h = b.max.y - b.min.y, r = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z);
  // fit every corner of a cylinder around the trophy, so nothing is cropped as it turns
  const cam = new T.PerspectiveCamera(24, 1, .1, 60), dir = V(0, .2, 1).normalize(), half = Math.tan(12 * Math.PI / 180) * (opts.still ? .97 : .92);
  const up = V(0, dir.z, -dir.y), rr = opts.still ? Math.max(b.max.x, -b.min.x) : r; let d = 0;
  for (const y of [-h / 2, h / 2]) for (const z of [-rr, 0, rr]) for (const x of [-rr, 0, rr]) { if (x && z) continue; const p = V(x, y, z); d = Math.max(d, p.dot(dir) + Math.max(Math.abs(x), Math.abs(p.dot(up))) / half); }
  cam.position.copy(dir).multiplyScalar(d).add(V(0, c.y, 0)); cam.lookAt(0, c.y, 0);
  const resize = n => { renderer.setPixelRatio(opts.still ? 1 : Math.min(2, devicePixelRatio)); renderer.setSize(n, n, false); }; resize(size);
  return { pivot, resize, draw: () => renderer.render(scene, cam), dispose: () => { renderer.dispose(); renderer.forceContextLoss?.(); } };
}
