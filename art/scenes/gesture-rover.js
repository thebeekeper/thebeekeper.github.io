// Tidied-up version of the real rover: clear round deck, yellow gear motors with cream tyres, two cells, UPS board,
// Raspberry Pi with an AI board and heatsink on top, lidar in a ribbed white cup. Local axes: the rover drives towards -z, +x is its USB side.
import { THREE, RoundedBoxGeometry, mat, mesh, group, at, box, cyl, rrect, slab, wire, print, text, pcb, chip, smd, cap, header, led, screw, fakeTraces, canvasTex } from '../kit.js';
const { PI, sin, cos } = Math, V2 = (x, y) => new THREE.Vector2(x, y);
const DECK = 21, WHEEL_Z = -22, SCAN = 126.5, LIDAR = [0, 0, -22];
const satin = (color, rough = .42, more) => mat.plastic(color, rough, { clearcoat: .25, clearcoatRoughness: .35, ...more });
// Sharp gloss reflects only the softboxes: the studio's hundreds of single lights would each leave a white speck on it.
const softboxOnly = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\nreflectedLight.directSpecular = vec3(0.); clearcoatSpecularDirect = vec3(0.);'); }; return m; };
// Many copies of one shape without many draw calls. Ignored by the framing.
const many = (geo, material, places) => { const m = new THREE.InstancedMesh(geo, material, places.length); places.forEach((p, i) => m.setMatrixAt(i, p)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.noFrame = true; return m; };
const place = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
const lathe = (pts, material, n = 96) => mesh(new THREE.LatheGeometry(pts.map(p => V2(...p)), n), material);

// ---------- wheel, axis along x, outer face towards +x ----------
const wheel = () => {
  const tyre = satin('#efe3c2', .6, { clearcoat: .1 }), yellow = satin('#f5c211', .38), R = 32.5, w = 13;
  const t = lathe([[26.6, -w + .6], [27.2, -w], [29.6, -w], [30.9, -w + .5], [31.6, -w + 1.8], [31.7, 0], [31.6, w - 1.8], [30.9, w - .5], [29.6, w], [27.2, w], [26.6, w - .6], [26.4, 0], [26.6, -w + .6]], tyre);
  const lug = new RoundedBoxGeometry(1.35, 1.3, 11.4, 2, .4), n = 50, lugs = [];
  for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * PI * 2, s = i % 2 ? 1 : -1, m = new THREE.Matrix4().makeRotationY(a).multiply(place(0, s * 6, R - .65, PI / 2)); lugs.push(m); }
  // Rim: outer band, face with six windows, hub.
  const band = lathe([[26.5, -w + 1], [26.5, w - 1.2], [26, w - .7], [25.2, w - .7], [24.7, w - 1.2], [24.4, 6], [24.4, -w + 1]], yellow);
  const face = new THREE.Shape(); face.absarc(0, 0, 24.8, 0, PI * 2);
  for (let i = 0; i < 6; i++) { const a = i * PI / 3, h = new THREE.Path(), d = .33, r0 = 9.6, r1 = 20.6; h.absarc(0, 0, r1, a - d, a + d, false); h.absarc(0, 0, r0, a + d * .72, a - d * .72, true); h.closePath(); face.holes.push(h); }
  const disc = slab(face, 3.4, yellow, 0, 4.6, 0, .5), hub = lathe([[0, 11.4], [2.2, 11.4], [2.3, 11.2], [5.2, 11.2], [6, 10.6], [6.4, 7.6], [6.4, -12], [0, -12]], yellow);
  const g = group(t, many(lug, tyre, lugs), band, disc, hub, at(group(cyl(2.7, 1.6, mat.metal('#d7dade', .25), 0, 0, 0, .7), box(3.4, .2, .7, mat.plastic('#33353a'), 0, 1.45, 0, 0), box(.7, .2, 3.4, mat.plastic('#33353a'), 0, 1.45, 0, 0)), 0, 11.1, 0));
  g.rotation.z = -PI / 2; return group(g);
};
// Yellow gear motor lying along z; its axle is at the origin and points to +x.
const motor = () => {
  const y = satin('#f0bd14', .4), can = mat.metal('#c4c8cd', .3), end = mat.plastic('#e9e7df', .5);
  const c = (r, h, m, z) => { const k = cyl(r, h, m, 0, 0, 0); k.rotation.x = PI / 2; k.position.z = z; return group(k); };
  return group(box(18.6, 22, 37, y, 0, -11, 7.5, 1.6), box(1, 6, 6, y, 9.4, -3, 12, .4), c(10, 4, y, 26), c(9.8, 17, can, 29.5), c(9.4, 5, end, 46));
};
// ---------- connectors that open towards +x, base on y = 0, front edge at x = 0 ----------
const shell = (w, h, len, holes, material, outline) => {
  const s = rrect(w, h, .5); for (const [x, y, a, b] of holes) { const p = new THREE.Path(rrect(a, b, .35).getPoints(6).map(q => V2(q.x + x, q.y + y - h / 2))); s.holes.push(p); }
  if (outline) s.holes.push(new THREE.Path(outline.map(([x, y]) => V2(x, y - h / 2))));
  const g = new THREE.ExtrudeGeometry(s, { depth: len - .6, bevelEnabled: true, bevelSize: .3, bevelThickness: .3, bevelOffset: -.3, bevelSegments: 3 }); g.translate(0, h / 2, -len + .3); g.rotateY(PI / 2); return mesh(g, material);
};
const nickel = mat.metal('#bfc3ca', .24);
// Stamped spring windows and the folded seam on a connector's metal top.
const stamped = (len, w, y, n) => print(len, w, (c, a, b) => { c.strokeStyle = 'rgba(20,22,26,.8)'; c.fillStyle = 'rgba(20,22,26,.35)'; c.lineWidth = .28; for (let i = 0; i < n; i++) { const z = b * (i + 1) / (n + 1); c.beginPath(); c.moveTo(a - 2.4, z - 1.3); c.lineTo(a - 8.6, z - 1.1); c.lineTo(a - 8.6, z + 1.1); c.lineTo(a - 2.4, z + 1.3); c.stroke(); c.fillRect(a - 3.1, z - 1.3, .8, 2.6); } c.beginPath(); c.moveTo(1, b / 2); c.lineTo(a - 11, b / 2); c.moveTo(a - 11, b / 2 - 1); c.lineTo(a - 11, b / 2 + 1); c.stroke(); }, -len / 2, y, 0, { rough: .3, metal: .6 });
const usbA2 = tongue => { const w = 13.4, h = 16, len = 17.6, o = [[0, 4.1, 12, 5.4], [0, 11.6, 12, 5.4]], dark = mat.plastic('#16171a');
  return group(shell(w, h, len, o, nickel), stamped(len, w, h, 2), box(1, h - 1, w - 1, dark, -5.6, .4, 0, 0), o.map(([, y]) => [box(9, 1.9, 10.6, mat.plastic(tongue, .4), -5.4, y + .1, 0, .2), [-3.4, -1.1, 1.1, 3.4].map(z => box(7, .12, 1.1, mat.gold(), -4.6, y - .02, z, 0))]), box(.35, 1.3, w + .5, nickel, -.2, 7.2, 0, .1)); };
const ethernet = () => { const w = 16, h = 13.6, len = 21.4;
  return group(shell(w, h, len, [], nickel, [[-5.9, 11.9], [-5.9, 4.6], [-3.6, 4.6], [-3.6, 3], [-2.6, 3], [-2.6, 1.7], [2.6, 1.7], [2.6, 3], [3.6, 3], [3.6, 4.6], [5.9, 4.6], [5.9, 11.9]]), stamped(len, w, h, 1), box(1, h - 1, w - 1, mat.plastic('#1b1c20'), -2.1, .4, 0, 0), [-3.5, -2.5, -1.5, -.5, .5, 1.5, 2.5, 3.5].map(z => { const p = box(.3, 2.2, .35, mat.gold(), -1.5, 9.7, z, 0); return p; }), box(.5, 2, 2.6, mat.glow('#3fe06a', .7), -.35, 11, 6, .1), box(.5, 2, 2.6, mat.plastic('#e8a52a', .3), -.35, 11, -6, .1)); };
// Plug that fits usbA2, pointing to -x, centred on the opening at the origin.
const plug = (body, r = 2) => group(box(9, 4.4, 11.6, mat.metal('#d3d6db', .28), -2.5, -2.2, 0, .3), box(17, 7.6, 15, body, 10.3, -3.8, 0, 2.2), box(6, 5.6, 9, body, 20.6, -2.8, 0, 2), ...[0, 1, 2].map(i => { const c = cyl(r + 1 - i * .25, 1.7, body); c.rotation.z = -PI / 2; c.position.x = 23.4 + i * 2; return c; }));

// ---------- the electronics stack ----------
const cells = () => {
  const holder = satin('#2b2d32', .55, { clearcoat: .1 }), wrap = satin('#a7abb1', .34), g = group();
  for (const y of [10.4, 30]) {
    const c = lathe([[0, -32.5], [8.2, -32.5], [9, -32.1], [9.2, -31.2], [9.2, 31.2], [9, 32.1], [8.2, 32.5], [0, 32.5]], wrap); c.rotation.z = PI / 2; c.position.set(0, y, 0); g.add(c);
    for (const s of [-1, 1]) { const k = cyl(4.4, 1.6, mat.metal('#d3d6db', .3)); k.rotation.z = PI / 2; k.position.set(s * 33.6 + .8, y, 0); g.add(k); }
  }
  for (const s of [-1, 1]) g.add(box(5, 40.6, 22, holder, s * 37.2, 0, 0, 1.4), box(1, 3, 8, mat.metal('#d3d6db', .3), s * 39.8, 8.9, 0, .3), box(1, 3, 8, mat.metal('#d3d6db', .3), s * 39.8, 28.5, 0, .3));
  g.add(box(72, 40, 2.4, holder, 0, 0, -10.6, .6), box(72, 1.2, 10, holder, 0, 0, -5, .4)); return g;
};
const upsBoard = () => {
  const m = [[-20, -24, 1.4], [-39, 24, 1.4], [20, -24, 1.4], [39, 24, 1.4]];
  return group(pcb({ w: 85, d: 56, r: 3, mask: '#1d3a68', holes: m, copper: (c, w, d) => fakeTraces(c, w, d, { seed: 4 }), silk: c => { c.fillStyle = '#e8edf5'; c.font = '700 3px Arial'; c.fillText('OFF', 8.6, 53.6); c.fillText('ON', 25.4, 53.6); } }),
    group(box(7, 3.4, 3.6, mat.metal('#d3d6db', .3), 0, 0, 0, .3), box(2, 2, 3.4, mat.plastic('#22242a'), -1.4, .9, 3, .3)).translateX(-22).translateY(1.6).translateZ(26.2),
    [0, 1, 2, 3].map(i => led(-4 + i * 3.2, 1.6, 25.6, '#4d9bff', { on: i < 3 })), microUsb(14, 1.6, 26), box(6, 3, 6, mat.plastic('#55585f', .5), 27, 1.6, 22, .4));
};
const microUsb = (x, y, z, w = 9, h = 3.2) => { const s = shell(w, h, 7, [[0, h / 2, w - .9, h - .9]], nickel); s.rotation.y = -PI / 2; s.position.z = 3.4; return at(group(s, box(w - 1.6, .7, 5, mat.plastic('#1b1c1f'), 0, h / 2 - .35, 0, .1), box(w - .6, h - .4, .4, mat.plastic('#0f1012'), 0, .2, -2.6, 0)), x, y, z); };
const standoff = (x, y, z, h, m) => mesh(new THREE.CylinderGeometry(2.7, 2.7, h, 6), m, x, y + h / 2, z);
const piBoard = () => {
  const holes = [[-39, -24.5, 1.4], [-39, 24.5, 1.4], [19, -24.5, 1.4], [19, 24.5, 1.4]], Y = 1.6, fpc = z => group(box(3.4, 5.4, 17, mat.plastic('#ece8dc', .5), 0, 0, 0, .4), box(1.6, 1.6, 18, mat.plastic('#3a3c41', .5), .6, 5, 0, .3));
  return group(pcb({ w: 85, d: 56, r: 3, mask: '#137044', holes, copper: (c, w, d) => fakeTraces(c, w, d, { seed: 11, n: 34 }), silk: c => { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = .25; c.strokeRect(8, 44, 11, 9); c.strokeRect(24, 46, 9, 7); c.strokeRect(38, 46, 9, 7); } }),
    header(20, -10, Y, -24.5, { rows: 2, pin: 8 }), microUsb(-31.3, Y, 25.6, 9.2, 3.4), microUsb(-16.8, Y, 26.2, 7.2, 3.2), microUsb(-3.4, Y, 26.2, 7.2, 3.2),
    at(fpc(), 6, Y, 17), at(fpc(), 13, Y, 17), at(usbA2('#2f7de0'), 45.4, Y, -18.6), at(usbA2('#22242a'), 45.4, Y, -.6), at(ethernet(), 45.6, Y, 18),
    chip(15, 15, 1.6, { kind: 'bga', x: -10, y: Y, z: 0 }), cap(-24, Y, 21, { ry: PI / 2 }), cap(-10, Y, 22), smd(-37, Y, 14), smd(-37, Y, 10));
};
const aiBoard = () => {
  // 65 x 56 board with the usual slots, the accelerator under a black pin heatsink.
  const fin = mat.metal('#3b3e45', .42), pins = []; for (let i = 0; i < 15; i++) for (let k = 0; k < 11; k++) if (!(i > 12 && k > 8)) pins.push(place(-24.5 + i * 3.5, 2.6 + 3.7, -18 + k * 3.5));
  const holes = [[-29, -24.5, 1.4], [-29, 24.5, 1.4], [29, -24.5, 1.4], [29, 24.5, 1.4]];
  return group(pcb({ w: 65, d: 56, r: 3, mask: '#168050', holes, copper: (c, w, d) => fakeTraces(c, w, d, { seed: 21, n: 22 }) }),
    text('AI ACCELERATOR', 3.1, '#f2f5f2', 0, 1.6, 24.3, { w: 40 }), at(group(box(54, 2.6, 40, fin, 0, 0, 0, .6), many(new RoundedBoxGeometry(1.5, 7.4, 2.3, 2, .35), fin, pins)), 0, 2.4, -1.5), box(14, .9, 14, mat.epoxy(), 0, 1.55, 0, 0),
    header(20, 0, 1.6, -24.7, { rows: 2, female: false, pin: 5 }), led(22, 1.6, 24, '#4d9bff'), led(26, 1.6, 21.4, '#38e07b'), smd(-22, 1.6, 23.4), cap(-18, 1.6, 23.4));
};

// ---------- lidar ----------
const lidar = () => {
  const white = satin('#eceef0', .5, { clearcoat: .1 }), black = softboxOnly(mat.gloss('#17191d')), R = 29.5, s = new THREE.Shape(), n = 40;
  for (let i = 0; i <= n * 8; i++) { const a = i / (n * 8) * PI * 2, r = R - .55 * Math.abs(cos(a * n / 2)) ** 3; i ? s.lineTo(cos(a) * r, sin(a) * r) : s.moveTo(r, 0); }
  const well = new THREE.Path(); well.absarc(0, 0, 26.2, 0, PI * 2); s.holes.push(well);
  const base = new THREE.Shape(), f = .42; base.absarc(0, 0, 25.6, f, PI * 2 - f, false); base.closePath();
  const deck = slab(base, 6, black, 0, 0, 0, 1); deck.rotation.y = -.5;
  return group(cyl(10, 66, white, 0, 0, 0, .5), cyl(17, 3, white, 0, 0, 0, .8), lathe([[10, 58], [12, 63], [17, 68], [27, 71.5], [28.6, 72.4], [29, 73.4], [0, 73.4]], white),
    slab(s, 24, white, 0, 72.6, 0, .7), cyl(26, 14, mat.plastic('#202226'), 0, 78, 0, 0), at(deck, 0, 92.6, 0, -.5),
    lathe([[17.9, 98.4], [17.9, 99.2], [17.3, 99.5], [17.3, 100], [17.7, 100.2], [17.7, 112.6], [17.3, 114.2], [16.2, 115.2], [14.6, 115.5], [0, 115.5]], black),
    [.9, 2.3, 3.9, 5.2].map(a => at(cyl(1.1, .3, mat.metal('#9a9ea6', .4)), cos(a) * 22, 98.5, sin(a) * 22)));
};

// ---------- deck ----------
const deckPlate = () => {
  const R = 77, s = new THREE.Shape(), pts = [], x0 = 47.5, zc = 4, za = WHEEL_Z - 37, zb = WHEEL_Z + 37;
  for (let i = 0; i < 360; i++) { const a = i * PI / 180, x = cos(a) * R, z = sin(a) * R + zc; pts.push([Math.abs(x) > x0 && z > za && z < zb ? Math.sign(x) * x0 : x, z]); }
  pts.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z));
  const face = mat.clear('#d3e4ef', .17), edge = mat.clear('#9fc0d4', .7), p = slab(s, 3, [face, edge], 0, DECK - 3, 0, .35); p.castShadow = false; p.renderOrder = -1; p.userData.noFrame = true; return p;
};
// A soft fan with thin range arcs, drawn as an alpha mask so the edges stay clean on both tiles. It stops where it meets the box.
// dir: angle of the fan centre, 0 = +x, positive towards +z. reach(angle): distance to the box, or Infinity.
const scan = (dir, reach) => {
  const S = 420, H = .3, F = 170, n = 480, tex = canvasTex(S, S, c => { c.fillStyle = '#000'; c.fillRect(0, 0, S, S); c.translate(S / 2, S / 2); c.lineWidth = .8;
    for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(255,255,255,${.55 * Math.abs(1 - i / 45) ** 1.3})`; c.beginPath(); c.arc(0, 0, 45, dir + i / 45 * PI, dir + (i + 1.05) / 45 * PI); c.stroke(); }
    c.beginPath(); c.moveTo(0, 0); for (let i = 0; i <= n; i++) { const a = dir - H + 2 * H * i / n, q = reach(a); if (q < F) c.lineTo(cos(a) * q, sin(a) * q); } c.closePath(); c.clip();
    const g = c.createRadialGradient(0, 0, 18, 0, 0, F); g.addColorStop(0, 'rgba(255,255,255,.38)'); g.addColorStop(.7, 'rgba(255,255,255,.17)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-S / 2, -S / 2, S, S);
    for (const [q, a] of [[75, .6], [105, .5], [135, .35]]) { c.strokeStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); } }, 8);
  tex.colorSpace = THREE.NoColorSpace; const g = new THREE.PlaneGeometry(S, S); g.rotateX(-PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#3c7df5', alphaMap: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.position.y = SCAN; m.userData.noFrame = true;
  const hits = []; for (let a = dir - H; a <= dir + H; a += .03) { const q = reach(a); if (q < 1e3) hits.push(place(cos(a) * q, SCAN, sin(a) * q)); }
  return group(m, many(new THREE.SphereGeometry(1.15, 16, 10), mat.glow('#2f74ff', 1.6), hits));
};
// Plain cardboard box, the obstacle. Turned so one side faces the lidar.
const carton = (w, h, d) => {
  const kraft = mat.plastic('#cdb08a', .85), face = (W, H2, tape) => print(W, H2, (c, a, b) => { c.fillStyle = 'rgba(120,84,48,.07)'; for (let i = 0; i < a; i += 1.5) c.fillRect(i, 0, .5, b); if (tape) { c.fillStyle = 'rgba(233,206,160,.75)'; c.fillRect(a / 2 - 7, 0, 14, tape); } }, 0, 0, 0, { scale: 8, rough: .8 });
  const f = face(w - 1, h - 1, 22), s = face(d - 1, h - 1), t = face(w - 1, d - 1, d); f.rotation.x = PI / 2; f.position.set(0, h / 2, d / 2 + .03); s.rotation.set(PI / 2, 0, PI / 2); s.position.set(-w / 2 - .03, h / 2, 0); t.position.y = h + .03;
  return group(box(w, h, d, kraft, 0, 0, 0, 1), f, s, t);
};
const dupont = (x, y, z, m) => box(2.4, 9, 2.4, m, x, y, z, .3);

export default () => {
  const brass = mat.metal('#d9b45a', .35), nylon = satin('#e8e8e4', .5), blue = satin('#2f6fe6', .3), black = satin('#33363c', .5), Z = 38;
  const UPS = DECK + 41, PI5 = UPS + 1.6 + 9, AI = PI5 + 1.6 + 11, usbY = PI5 + 1.6 + 11.6;
  const rover = group(deckPlate(),
    [-1, 1].map(s => { const w = at(wheel(), s * 62, 32.5, WHEEL_Z, s < 0 ? PI : 0), m = at(motor(), s * 35, DECK + 11, WHEEL_Z); if (s < 0) m.scale.x = -1; const a = cyl(2.6, 12, nylon); a.rotation.z = -PI / 2; a.position.set(s > 0 ? 44 : -56, 32, WHEEL_Z); return [w, m, a]; }),
    // caster
    cyl(9, 7, black, 0, DECK - 10, 62, 1), mesh(new THREE.SphereGeometry(6.4, 40, 24), mat.metal('#cfd3d8', .2), 0, 6.4, 62),
    at(cells(), 0, DECK, 54), at(upsBoard(), 0, UPS, Z), at(piBoard(), 0, PI5, Z), at(aiBoard(), -10, AI, Z),
    [-20, 20].map(x => standoff(x, DECK, Z - 24, 41, brass)), [[-39, -24.5], [-39, 24.5], [19, -24.5], [19, 24.5]].map(([x, z]) => [standoff(x, UPS + 1.6, Z + z, 9, brass), standoff(x, PI5 + 1.6, Z + z, 11, nylon), screw(x, AI + 1.6, Z + z, 2.3)]),
    at(lidar(), LIDAR[0], DECK, LIDAR[2]),
    // motor driver board beside the lidar, and its wires from the GPIO header
    at(pcb({ w: 42, d: 28, r: 2, mask: '#137044', holes: [[-18, -11, 1.4], [18, -11, 1.4], [-18, 11, 1.4], [18, 11, 1.4]], copper: (c, w, d) => fakeTraces(c, w, d, { seed: 3, n: 14 }) }), -24, 68, -52), at(chip(9, 9, 1.4, { pins: 8 }), -26, 69.6, -52), at(header(6, 0, 0, 0, { pin: 7 }), -24, 69.6, -41),
    [[-42, -63], [-6, -63], [-42, -41], [-6, -41]].map(([x, z]) => [standoff(x, DECK, z, 47, brass), screw(x, 69.6, z, 2.2)]),
    ['#e8482e', '#f0b323', '#2fa866', '#3d7bf0', '#e9ebee'].map((c, i) => { const x = -24 + i * 2.54, X = -30.35 + i * 2.54 + 0, y0 = AI + 6, m = satin(c, .45); return [dupont(x, y0, Z - 24.7 - 1.27, black), dupont(X, 73, -41, black),
      wire([[x, y0 + 8, Z - 26], [x, y0 + 14, Z - 26], [x - 5, y0 + 23 + i * .8, Z - 31], [x - 15, y0 + 27 + i * .8, Z - 44], [X - 13, y0 + 20, -29], [X - 8, 97, -39], [X, 87, -41.4], [X, 81, -41]], .75, m)]; }),
    // blue USB cable: Pi to lidar
    at(plug(blue), 45.4, usbY, Z - 18.6),
    wire([[72, usbY, Z - 18.6], [79, usbY, Z - 18.7], [91, usbY + 1, Z - 24], [98, usbY + 5, Z - 40], [92, usbY + 11, Z - 57], [74, usbY + 16, Z - 66], [52, usbY + 18.5, Z - 66], [36, usbY + 19, Z - 64], [27, usbY + 19, Z - 63]], 2, blue),
    (() => { const c = cyl(3.4, 6.4, black, 0, 0, 0, 1.2); c.rotation.set(0, 0, -PI / 2); c.position.set(27.4, usbY + 19, Z - 63); const f = cyl(4.9, 2.2, black, 0, 0, 0, .7); f.rotation.z = -PI / 2; f.position.set(28, usbY + 19, Z - 63); return group(c, f); })(),
    // battery leads, holder to UPS board, and the motor leads
    [['#d8322c', 30, 3.4], ['#3a3d43', 10.4, -3.4]].map(([c, y, z]) => wire([[40.4, DECK + y, 54 + z], [43, DECK + y + .4, 54 + z], [47, DECK + y + 4, 54 + z * .9], [48, DECK + 34, 54 + z * .7], [45.6, UPS + 3.4, 54 + z * .5], [40, UPS + 3.8, 54 + z * .45], [35, UPS + 3, 54 + z * .45]], .95, satin(c, .42))), box(5.4, 3.8, 6.4, mat.plastic('#efece2', .5), 33.4, UPS + 1.6, 54, .4),
    [['#d8322c', 4], ['#3a3d43', -4]].map(([c, d]) => [box(.5, 3.4, 2.6, mat.metal('#c98b4f', .35), 35 + d, 30.4, 30, .1), wire([[35 + d, 32.4, 30.6], [35 + d, 33, 33], [33 + d, 28, 35.4], [28 + d * .5, 23.4, 33], [22 + d * .25, 22.2, 26], [18 + d * .25, 22.1, 8], [20, 22.1 + (d > 0 ? 0 : 1.6), -30], [10, 22.1 + (d > 0 ? 0 : 1.6), -50]], .8, satin(c, .42))]));
  rover.rotation.y = -.25; rover.updateMatrixWorld();
  const L = rover.localToWorld(new THREE.Vector3(...LIDAR)), D = 140, dir = -.5, w = 52, d = 42, turn = .62;
  const b = carton(w, 136, d), cx = cos(dir) * D, cz = sin(dir) * D; b.position.set(L.x + cx, 0, L.z + cz); b.rotation.y = turn;
  const reach = a => { // ray from the lidar against the box outline, in the box's own axes
    const u = (x, z) => [x * cos(turn) - z * sin(turn), x * sin(turn) + z * cos(turn)], [ox, oz] = u(-cx, -cz), [vx, vz] = u(cos(a), sin(a)), tx = [(-w / 2 - ox) / vx, (w / 2 - ox) / vx], tz = [(-d / 2 - oz) / vz, (d / 2 - oz) / vz];
    const near = Math.max(Math.min(...tx), Math.min(...tz)), far = Math.min(Math.max(...tx), Math.max(...tz)); return near <= far && near > 0 ? near : Infinity; };
  const beam = scan(dir, reach); beam.position.x = L.x; beam.position.z = L.z;
  return group(rover, beam, b);
};
