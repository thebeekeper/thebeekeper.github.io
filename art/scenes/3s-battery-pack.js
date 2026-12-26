// Generic 3S pack, drawn from textbook wiring and not from anyone's design: three 18650 cells side by side, the middle one flipped.
// Pack axes: cells lie along x. "Front" is the +x end (faces the camera's right), "rear" the -x end. Cell 1 is at the back (z = -P), cell 3 nearest (z = +P).
//   front: cell 1 minus = pack minus,  cell 2 plus + cell 3 minus = node 2-3
//   rear:  cell 1 plus + cell 2 minus = node 1-2,  cell 3 plus = pack plus
import { THREE, mat, mesh, group, at, box, rrect, wire, canvasTex } from '../kit.js';
const { PI, sin, cos, sqrt } = Math, V2 = (x, y) => new THREE.Vector2(x, y);
const R = 9.2, P = 18.6, END = 32.5, AX = 9.55, HULL = 9.42;   // cell radius, pitch, half length, axis height, shrink-wrap radius
const RED = '#a30f25', satin = (color, rough = .4, more) => mat.plastic(color, rough, { clearcoat: .35, clearcoatRoughness: .3, ...more });
const lathe = (pts, material, n = 96) => { const m = mesh(new THREE.LatheGeometry(pts.map(p => V2(...p)), n), material); m.rotation.z = -PI / 2; return m; }; // [radius, x]

// Printed sleeve text wrapped onto a cell. a0: 0 = facing up, positive turns towards +z.
const decal = (len, arc, a0, paint) => {
  const g = new THREE.PlaneGeometry(len, arc, 1, 28), p = g.attributes.position, r = R + .03; for (let i = 0; i < p.count; i++) { const a = a0 - p.getY(i) / r; p.setXYZ(i, p.getX(i), r * cos(a), r * sin(a)); } g.computeVertexNormals();
  const m = mesh(g, new THREE.MeshPhysicalMaterial({ map: canvasTex(len, arc, paint, 32), transparent: true, roughness: .45, clearcoat: .35, clearcoatRoughness: .3, depthWrite: false })); m.castShadow = false; return m;
};
// One cell on its own axis, plus end at +x, minus end at -x, both faces at END.
const cell = a0 => {
  const wrap = satin(RED, .42), steel = mat.metal('#a0a4aa', .34), E = END;
  return group(
    lathe([[7.2, -E + .12], [7.9, -E], [8.5, -E + .05], [9, -E + .45], [R, -E + 1.2], [R, E - 5.6], [9.12, E - 5.1], [8.72, E - 4.4], [8.72, E - 4], [9.1, E - 3.3], [R, E - 2.8], [R, E - 1.5], [9.02, E - 1.05], [8.6, E - .85], [7.3, E - .8]], wrap),
    lathe([[0, -E + .02], [6.4, -E + .02], [7.6, -E + .3], [8, -E + .8]], steel), lathe([[8, E - 1.4], [7.4, E - 1.1], [0, E - 1.1]], steel),
    lathe([[7.9, E - .78], [7.8, E - .6], [4.7, E - .6], [4.6, E - .9]], mat.plastic('#f1efe8', .8)), lathe([[4.4, E - 1.1], [4.2, E - .5], [3.9, E - .08], [3.5, E], [0, E]], steel),
    decal(54, 17, a0, (c, w, h) => { c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.save(); c.translate(w / 2, h / 2); c.rotate(PI); c.font = '700 5.8px Arial'; c.fillText('18650', -6.4, .3); c.font = '500 4.2px Arial'; c.fillText('Li-ion', 8.6, .6); c.restore(); c.fillRect(w - 4.6, h / 2 - .45, 4.2, .9); c.fillRect(w - 2.95, h / 2 - 2.1, .9, 4.2); c.fillRect(.4, h / 2 - .45, 4.2, .9); }));
};

// Sharp gloss reflects only the softboxes: the studio's hundreds of single lights would each leave a white speck on it.
const softboxOnly = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\nreflectedLight.directSpecular = vec3(0.); clearcoatSpecularDirect = vec3(0.);'); }; return m; };
// ---------- wrap and tape: a band around all three cells ----------
// rings: [x, inset]. sag: how far the film dips between the cells.
const band = (rings, sag, material, wobble = 0) => {
  const loop = []; for (let i = 0; i <= 40; i++) loop.push([0, i / 40]); for (let i = 1; i < 40; i++) loop.push([1, i / 40]); for (let i = 0; i <= 40; i++) loop.push([2, i / 40]); for (let i = 1; i <= 40; i++) loop.push([3, i / 40]);
  const pos = [], idx = [], n = loop.length;
  rings.forEach(([x, inset], k) => loop.forEach(([s, t], j) => { const r = HULL - inset - (inset > 2 ? wobble * (sin(j * .31 + k) + sin(j * .13)) * .5 : 0), dip = z => r - sag * sin(PI * z / P) ** 2; let y, z;
    if (s === 0) { z = P - 2 * P * t; y = -r; z = -P + 2 * P * t; } else if (s === 1) { const a = -PI / 2 + PI * t; y = r * sin(a); z = P + r * cos(a); } else if (s === 2) { z = P - 2 * P * t; y = dip(z); } else { const a = PI / 2 + PI * t; y = r * sin(a); z = -P + r * cos(a); }
    pos.push(x, y, z); }));
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < n - 1; j++) { const a = k * n + j, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = mesh(g, material, 0, AX, 0); m.castShadow = false; return m;
};
const film = () => {
  const X = END + .5, rings = [[-X, 3.3], [-X, 1.4], [-X + .3, .5], [-X + 1.2, 0]]; for (let x = -30; x <= 30; x += 6) rings.push([x, 0]); rings.push([X - 1.2, 0], [X - .3, .5], [X, 1.4], [X, 3.3]);
  // Light passes through, only the shine is added: a black glossy skin blended additively, plus a faint haze.
  const shine = softboxOnly(new THREE.MeshPhysicalMaterial({ color: '#000', roughness: .3, specularIntensity: .08, clearcoat: .6, clearcoatRoughness: .05, transparent: true, opacity: .55, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false }));
  const a = band(rings, 1.5, shine, .5), b = band(rings, 1.5, new THREE.MeshPhysicalMaterial({ color: '#eef3f8', roughness: .3, transparent: true, opacity: .015, depthWrite: false }), .5); a.renderOrder = 3; b.renderOrder = 2; a.receiveShadow = b.receiveShadow = false; return [a, b];
};
const tape = (x, w) => band([[x - w / 2, .1], [x + w / 2, .1]], .15, new THREE.MeshPhysicalMaterial({ color: '#e5861a', roughness: .3, clearcoat: .7, clearcoatRoughness: .2, transparent: true, opacity: .8, side: THREE.DoubleSide }));

// Rolled nickel: a slightly uneven surface, its reflections turned so that a face seen from above still catches the light.
const nickel = mat.metal('#d2cec3', .26); {
  const t = canvasTex(40, 40, c => { c.fillStyle = '#808080'; c.fillRect(0, 0, 40, 40); for (let i = 0; i < 70; i++) { const x = (i * 7.31) % 40, y = (i * 11.7) % 40, q = 3 + i % 4, g = c.createRadialGradient(x, y, 0, x, y, q), v = i % 2 ? 255 : 0; g.addColorStop(0, `rgba(${v},${v},${v},.35)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); c.fillStyle = g; c.fillRect(x - q, y - q, 2 * q, 2 * q); } }, 16);
  t.colorSpace = THREE.NoColorSpace; t.repeat.set(1 / 40, 1 / 40); t.offset.set(.5, .5); nickel.bumpMap = t; nickel.bumpScale = 7; nickel.envMapRotation.set(0, 0, -.46);
}
// ---------- nickel strip on an end face, lying in the y/z plane. z0..z1 is its length, sits at x and faces +x ----------
const strip = (z0, z1, welds) => {
  const L = z1 - z0, zc = (z0 + z1) / 2, s = rrect(L, 7, 1.1), out = [], dent = mat.metal('#b4b0a6', .35);
  for (const z of welds) { s.holes.push(new THREE.Path(rrect(5, .7, .34).getPoints(6).map(q => V2(q.x + z - zc, q.y)))); for (const [a, b] of [[-1.7, 1.75], [1.7, 1.75], [-1.7, -1.75], [1.7, -1.75]]) out.push([z - zc + a, b]); }
  const plate = new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelOffset: -.06, bevelSegments: 2, curveSegments: 12 });
  const dimple = new THREE.LatheGeometry([[1, 0], [.85, .08], [.66, .17], [.5, .13], [.3, .03], [0, .015]].map(p => V2(...p)), 28); dimple.rotateX(PI / 2);
  const g = group(mesh(plate, nickel, 0, 0, .06), out.map(([a, b]) => mesh(dimple, dent, a, b, .24)));
  g.rotation.y = PI / 2; g.position.z = zc; g.scale.x = -1; return group(g);
};
const solder = (x, y, z, r = 1.7) => { const m = mesh(new THREE.SphereGeometry(r, 32, 20), mat.metal('#d6d9dd', .22), x, y, z); m.scale.set(.62, .85, 1.1); return m; };

// ---------- connectors, wires enter from -x, mating face towards +x ----------
const balancePlug = () => {
  const m = satin('#f4f1e8', .5), w = 12.4, g = group(box(9.6, .8, w, m, 4.8, 0, 0, .25), box(9.6, .8, w, m, 4.8, 4.95, 0, .25), box(9.6, 5.4, .8, m, 4.8, .15, -w / 2 + .4, .25), box(9.6, 5.4, .8, m, 4.8, .15, w / 2 - .4, .25), box(7.4, 4.6, w - 1, m, 4, .5, 0, .1), box(5.4, .7, 1.1, m, 6.4, 5.6, -3.2, .2), box(5.4, .7, 1.1, m, 6.4, 5.6, 3.2, .2));
  for (let i = 0; i < 4; i++) { const z = (i - 1.5) * 2.5; g.add(box(.12, 2, 1.5, mat.plastic('#2b2c30', .8), 7.72, 1.9, z, 0), box(.14, 2.2, 1.7, mat.plastic('#3a3a3c', .8), .28, 1.8, z, 0), box(2.4, .12, 1.1, mat.plastic('#55564f', .8), 4.4, 5.72, z, 0)); }
  return g;
};
const mainPlug = () => {
  const y = satin('#f2b81e', .42), s = new THREE.Shape(); [[-8, -4], [5.4, -4], [8, -1.6], [8, 1.6], [5.4, 4], [-8, 4]].forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); s.closePath();
  const front = s.clone(); for (const z of [-3.6, 3.6]) { const h = new THREE.Path(); h.absarc(z, 0, 2.3, 0, PI * 2); front.holes.push(h); }
  const ex = (sh, d, x) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d - .8, bevelEnabled: true, bevelSize: .4, bevelThickness: .4, bevelOffset: -.4, bevelSegments: 3, curveSegments: 24 }); g.rotateY(PI / 2); return mesh(g, y, x + .4, 4.05, 0); };
  const g = group(ex(front, 15.6, 0), box(1, 6, 12.4, mat.plastic('#8a6509', .7), 8, 1, .8, 0));
  for (const z of [-3.6, 3.6]) { const c = mesh(new THREE.CylinderGeometry(2.05, 2.05, 9, 32, 1, true), mat.gold(), 10.6, 4.05, z); c.rotation.z = PI / 2; c.material.side = THREE.DoubleSide; g.add(c); }
  return g;
};
// Points along a flat curve on the table; off = sideways distance.
// rise = extra height at the far end, where the wires enter the plug.
const track = (pts, off, y, n = 16, rise = 0) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), out = []; for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), d = c.getTangentAt(t), o = typeof off === 'function' ? off(t) : off; out.push([p.x - d.z * o, y + rise * THREE.MathUtils.smoothstep(t, .8, 1), p.z + d.x * o]); } return out; };

export default () => {
  const bk = satin('#34373c', .45), rd = satin('#dc2438', .4), yl = satin('#efb52c', .42), bl = satin('#3f74d8', .42), F = END + .12, rb = .85, rm = 1.4, vy = AX + 5.45, vm = AX + sqrt((R + rm) ** 2 - (P / 2) ** 2) + .05;
  const cells = [[-P, true, .35], [0, false, .1], [P, true, .62]].map(([z, flip, a]) => { const c = cell(flip ? -a : a); if (flip) c.rotation.y = PI; return at(c, 0, AX, z, flip ? PI : 0); });
  const front = [at(strip(-4.7, P + 4.7, [0, P]), END, AX, 0), at(strip(-P - 4.7, -7.4, [-P]), END, AX, 0)], back = [at(group(strip(-P - 4.7, 4.7, [-P, 0])), 0, 0, 0), at(strip(P - 4.7, P + 4.7, [P]), 0, 0, 0)].map(s => { const g = group(s); g.scale.x = -1; return at(g, -END, AX, 0); });
  // balance lead: in order of potential, black = minus, blue = 1-2, yellow = 2-3, red = plus; gathers on the table and runs to the white plug
  const B = [[46, -1], [54, 1.2], [60, 6.8], [62.8, 15], [61.6, 24], [56, 31.8], [47, 36.8], [33, 38.5]], bal = [[bk, [[F + .3, AX - .8, -10], [F + 4, AX - 1.4, -8.6]]], [bl, [[-END - 1.2, AX, -9.3], [-END - 2.4, AX + 4, -3], [-END - .6, vy, 7.6], [-END + 5, vy, 8.4], [0, vy, 8.44], [END - 2, vy, 8.44], [F + 3, vy - .6, 7.6]]], [yl, [[F + .3, AX - .6, 9.3], [F + 3.4, AX - .8, 7.6]]], [rd, [[-END - 1, AX + 2, P - 3], [-END - 2, AX + 4.4, 13], [-END - .4, vy, 10.6], [-END + 5, vy, 10.16], [0, vy, 10.16], [END - 2, vy, 10.16], [F + 3.4, vy - .5, 9.6]]]];
  const pitch = i => t => (i - 1.5) * (1.74 + Math.max(0, t - .78) / .22 * .76), run = bal.map(([m, pts], i) => wire([...pts, ...track(B, pitch(i), rb, 18, 1.9).filter((_, j) => j === 1 || j > 3).map(([x, y, z], j) => [x, j ? y : 5.6 + i * .2, z])], rb, m, 260));
  const tb = [B.at(-2), B.at(-1)], ba = Math.atan2(-(tb[1][1] - tb[0][1]), tb[1][0] - tb[0][0]);
  // main lead: red from cell 3 plus at the rear, black from cell 1 minus at the front, back through the groove between cells 1 and 2
  const M = [[-47, -3], [-58, 3], [-65, 16], [-62, 32], [-51, 42], [-37, 46]], ma = Math.atan2(-4, 14);
  const main = [wire([[-END - .6, AX, P + 1], [-END - 5, AX - .4, P - 1], [-END - 11, 6, 8], ...track(M, -1.9, rm, 16, 2.6)], rm, rd, 220), wire([[F + .4, AX + 1.2, -11.6], [F + 3.2, AX + 1.6, -11], [F + 4.6, AX + 3.4, -10], [F + 2.4, vm + .1, -9.4], [END - 4, vm, -P / 2], [0, vm, -P / 2], [-END + 3, vm, -P / 2], [-END - 6, vm - 1.6, -9], [-END - 13, 6, -7], ...track(M, 1.9, rm, 16, 2.6)], rm, bk, 320)];
  // a short shrink collar keeps the four balance wires together
  const mid = track(B, 0, 0, 100), k = 50, tie = box(5, 2.4, 8.4, satin('#3d4046', .5), 0, 0, 0, 1.1); at(tie, mid[k][0], 1.2, mid[k][2], Math.atan2(-(mid[k + 1][2] - mid[k - 1][2]), mid[k + 1][0] - mid[k - 1][0]));
  // Tubes have oversized bounding boxes once turned, so frame on small invisible markers at the bends instead.
  for (const w of [...run, ...main]) w.userData.noFrame = true; const marks = [[61, 20], [53, 37], [-66, 18], [-60, 38]].map(([x, z]) => { const m = box(3, 2, 3, bk, x, 0, z); m.visible = false; return m; });
  const pack = group(tie, marks, cells, front, back, film(), tape(-18.4, 7), tape(18.4, 7), solder(F + .3, AX - .7, 9.3), solder(F + .3, AX - .2, -10.6, 2.3), solder(-F - .3, AX, P + 1, 2.3), solder(-F - .3, AX, -9.3), run, main,
    at(balancePlug(), B.at(-1)[0], 0, B.at(-1)[1], ba), at(mainPlug(), M.at(-1)[0], 0, M.at(-1)[1], ma));
  pack.rotation.y = -.5; return pack;
};
