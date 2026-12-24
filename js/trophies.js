// The 3D trophies. The same models make the still images in trophies/ and the versions you can spin.
import * as T from '../vendor/three.min.js';

const V = (x, y, z = 0) => new T.Vector3(x, y, z), V2 = (x, y) => new T.Vector2(x, y);
const metal = (color, roughness = .2) => new T.MeshPhysicalMaterial({ color, metalness: 1, roughness, clearcoat: .4, clearcoatRoughness: .15 });
const gloss = (color, roughness = .3, more) => new T.MeshPhysicalMaterial({ color, roughness, clearcoat: .8, clearcoatRoughness: .2, ...more });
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
