// Driver Interface Node. The board is invented for this picture: placement and tracks are made up and follow no real design.
import { THREE, mat, mesh, group, at, box, cyl, slab, rrect, print, wire, header, canvasTex } from '../kit.js';
import { board, button, can, inductor, terminal, plugport, spacer, usb } from './esp32-sd-board.js';
const Q = Math.PI / 2, T = 1.6, ORANGE = '#d95f04', UP = 5; // UP: board height above the table

// USB-C plug pointing towards +x, tip of the overmould at the origin. The cable leaves at x = -27.
const plug = () => {
  const m = mat.plastic('#4b4f56', .5), s = rrect(6.4, 11.6, 3), g = new THREE.ExtrudeGeometry(s, { depth: 15, bevelEnabled: true, bevelSize: .8, bevelThickness: .8, bevelOffset: -.8, bevelSegments: 5, curveSegments: 24 }); g.rotateZ(Q); g.rotateY(Q); g.translate(-15.8, 0, 0);
  const p = [[0, 0], [2.7, 0], [2.6, 3]]; for (let i = 0; i < 5; i++) p.push([2.5 - i * .1, 3.6 + i * 1.4], [2.1, 3.9 + i * 1.4], [2.1, 4.7 + i * 1.4]); p.push([2.2, 11], [0, 11]);
  const b = new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 40); b.rotateZ(Q); b.translate(-16, 0, 0);
  const shell = new THREE.ExtrudeGeometry(rrect(2.5, 8.3, 1.2), { depth: 3, bevelEnabled: false, curveSegments: 20 }); shell.rotateZ(Q); shell.rotateY(Q);
  return group(mesh(g, m), mesh(b, m), mesh(shell, mat.metal('#d3d7dc', .28), -.2, 0, 0));
};

// Abstract dashboard: arcs, bars and a line, no text or values.
const dash = (c, w, h) => {
  const bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#141c28'); bg.addColorStop(1, '#0b1018'); c.fillStyle = bg; c.fillRect(0, 0, w, h);
  const card = (x, y, a, b) => { c.fillStyle = '#1c2635'; c.beginPath(); c.roundRect(x, y, a, b, 2.4); c.fill(); }, bar = (x, y, a, b, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, a, b, Math.min(a, b) / 2); c.fill(); };
  const arc = (x, y, r, lw, v, col) => { c.lineCap = 'round'; c.lineWidth = lw; for (const [k, s] of [[1, '#2c394c'], [v, col]]) { c.strokeStyle = s; c.beginPath(); c.arc(x, y, r, Math.PI * .75, Math.PI * (.75 + 1.5 * k)); c.stroke(); } };
  c.fillStyle = '#000'; c.beginPath(); c.arc(3.9, h / 2, 1.7, 0, 7); c.fill(); c.fillStyle = '#1b2740'; c.beginPath(); c.arc(3.9, h / 2, .7, 0, 7); c.fill();
  bar(9, 4.2, 14, 1.8, '#8da0b8'); bar(w - 17, 4.2, 5, 1.8, '#4fc3a1'); bar(w - 10.5, 4.2, 5, 1.8, '#5b6b80');
  card(7, 9, 33, h - 14); card(w - 40, 9, 33, h - 14);
  arc(w / 2, 36, 21.5, 3.4, .68, '#ff6d00'); arc(w / 2, 36, 15.4, 1.5, .5, '#7f93ad');
  c.save(); c.translate(w / 2, 36); c.rotate(Math.PI * (.75 + 1.5 * .68)); c.fillStyle = '#f2f5f8'; c.beginPath(); c.moveTo(2, -1); c.lineTo(13, -.3); c.lineTo(13, .3); c.lineTo(2, 1); c.fill(); c.beginPath(); c.arc(0, 0, 2.4, 0, 7); c.fill(); c.restore();
  bar(w / 2 - 8, 52.5, 16, 2, '#8da0b8'); bar(w / 2 - 5, 56.5, 10, 1.4, '#4a5a70');
  arc(23.5, 25, 10, 2.8, .45, '#4fc3a1'); bar(16.5, 35, 14, 1.4, '#5b6b80'); [.8, .55, .68].forEach((v, i) => { bar(11, 43 + i * 6, 25, 2.4, '#2c394c'); bar(11, 43 + i * 6, 25 * v, 2.4, i ? '#6fa8dc' : '#4fc3a1'); });
  [.35, .5, .42, .7, .62, .85, .74].forEach((v, i) => bar(w - 36 + i * 3.7, 33 - v * 18, 2.3, v * 18, i === 5 ? '#a9cdec' : '#5b93c6')); bar(w - 36, 36.5, 14, 1.4, '#5b6b80');
  c.strokeStyle = '#4fc3a1'; c.lineWidth = .9; c.lineJoin = 'round'; c.beginPath(); [4, 6, 3, 8, 10, 7, 12, 11, 14].forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](w - 36 + i * 3.1, 59 - v)); c.stroke();
};
// Generic phone, 142 x 69 x 8 mm, lying screen up in landscape. The USB-C port is on the -x end.
const phone = () => {
  const W = 142, D = 69, g = group(slab(rrect(W, D, 10.5), 7.6, mat.metal('#a9afb7', .3), 0, 0, 0, 1.5), slab(rrect(W - 1.8, D - 1.8, 9.6), .5, mat.plastic('#07090c', .1, { specularIntensity: .35 }), 0, 7.2, 0, .2)), w = W - 6.4, d = D - 6.4;
  const s = new THREE.ShapeGeometry(rrect(w, d, 7.2), 24); s.rotateX(-Q); const u = s.attributes.uv, p = s.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / w + .5, .5 - p.getZ(i) / d);
  const scr = mesh(s, new THREE.MeshPhysicalMaterial({ color: '#000', emissive: '#fff', emissiveIntensity: 1, emissiveMap: canvasTex(w, d, dash, 16), roughness: .1, specularIntensity: .22 }), 0, 7.73, 0); scr.castShadow = false;
  g.add(scr, box(20, 1.6, 3, mat.metal('#b9bfc6', .3), 34, 3, -D / 2 + 1.1, .5), box(9, 1.6, 3, mat.metal('#b9bfc6', .3), 14, 3, -D / 2 + 1.1, .5)); return g;
};

// 12 mm panel push-button, panel surface at y = 0.
const push = (x, z, color) => {
  const m = mat.metal('#b9bec5', .35), thread = Array.from({ length: 10 }, (_, i) => cyl(5.95, .72, m, 0, -13 + i, 0, .3));
  return at(group(cyl(7.2, 1.9, mat.metal('#dfe2e6', .24), 0, 0, 0, .7), cyl(5.6, .1, mat.plastic('#1b1c1f', .8), 0, 1.86, 0, 0), cyl(5.1, 3.6, mat.plastic(color, .38), 0, 1.2, 0, 1.1), cyl(5.45, 11.4, m, 0, -13.4, 0, .4), ...thread,
    mesh(new THREE.CylinderGeometry(8.2, 8.2, 2.4, 6), mat.metal('#ccd0d5', .3), 0, -3.3, 0), box(2, 4, .5, mat.gold(), -2.4, -17, 0, .1), box(2, 4, .5, mat.gold(), 2.4, -17, 0, .1)), x, 0, z);
};

const node = () => {
  const holes = [[-43.4, -28.4, 1.65], [43.4, -28.4, 1.65], [-43.4, 28.4, 1.65], [43.4, 28.4, 1.65]], B = board({ w: 96, d: 66, holes, seed: 11, tracks: 200 }), Ux = 2, Uz = -7;
  // Microcontroller with its decoupling ring, crystal and buses to its neighbours
  B.ic(Ux, Uz, 10, 10, { kind: 'qfp', pins: 16, h: 1.4, label: ['STM32'] });
  for (const i of [-1, 0, 1]) B.c(Ux + i * 4.4, Uz - 9.8).c(Ux + i * 4.4, Uz + 9.8); for (const i of [-1, 0, 1]) B.c(Ux + 9.8, Uz + i * 4.4, Q);
  B.add(at(group(box(5, 1.1, 3.2, mat.metal('#eef0f2', .28), 0, 0, 0, .35)), Ux - 13.4, T, Uz, Q)); B.pad(Ux - 13.4, Uz - 2.2, 2.2, 1.5).pad(Ux - 13.4, Uz + 2.2, 2.2, 1.5).rect(Ux - 13.4, Uz, 4.6, 6.6).c(Ux - 17.6, Uz - 1.8).c(Ux - 17.6, Uz + 1.8);
  B.bus([[Ux + 11.6, Uz - 1.4], [Ux + 15, Uz - 1.4], [Ux + 17, Uz - 3.4], [Ux + 20, Uz - 3.4]], 3).bus([[Ux - 3, Uz + 11.5], [Ux - 3, Uz + 13.2], [Ux - 4.6, Uz + 14.8], [Ux - 4.6, Uz + 16.6]], 3);
  // USB-C phone link
  B.add(usb(-44.6, T, -8, -Q)); for (let i = 0; i < 8; i++) B.pad(-40.2, -11.2 + i * .9, 1.6, .45); B.rect(-43.6, -8, 8.4, 10.6).label('USB', -37.2, -8, 1.9, Q).sot(-31.6, -8, Q, 3).r(-31.6, -12.6).r(-31.6, -3.4).r(-26.4, -9.6, 0).r(-26.4, -6.4, 0); B.bus([[-29.4, -8], [-23, -8]], 2, .8);
  // CAN: transceiver, termination and terminal
  B.add(terminal(2, 42.8, T, -13.4, Q)); B.rect(42.8, -13.4, 8.8, 10.8).label('CAN', 42.4, -5.9, 1.9); B.ic(27.6, -13, 4, 5, { kind: 'soic', pins: 4, h: 1.5, label: ['CAN'] }); for (const x of [23.6, 27.6, 31.6]) B.r(x, -21.6, Q); B.c(27.6, -6.2).c(31.4, -6.2).r(23.8, -6.2);
  // Buttons: connector, protection and one filter per input
  B.add(plugport(6, 45.2, T, 5, Q)); for (let i = 0; i < 6; i++) B.pad(41.8, 5 + (i - 2.5) * 1.25, 1.8, .6); for (const q of [-5.8, 5.8]) B.pad(46.2, 5 + q, 2, 1.5); B.rect(44.8, 5, 7, 11.6).label('BUTTONS', 41, 13.2, 1.9);
  for (let i = 0; i < 4; i++) { const z = 1.4 + i * 2.5; B.r(34.6, z).c(30.4, z).bus([[40.8, z], [36.2, z]]).bus([[28.8, z], [26, z]]); } B.sot(23.6, 5, Q, 4, { a: 5 });
  // Throttle input: connector, amplifier and filter
  B.add(plugport(4, 9, T, 30.4)); for (let i = 0; i < 4; i++) B.pad(9 + (i - 1.5) * 1.25, 27, .6, 1.8); for (const q of [-4.6, 4.6]) B.pad(9 + q, 31.4, 1.5, 2); B.rect(9, 30, 9, 7).label('THROTTLE', 20.4, 30.4, 1.9);
  B.ic(9, 17.4, 5, 4, { kind: 'soic', pins: 4, h: 1.5 }); for (const x of [0, 2.6]) B.r(x, 15.6, Q).c(x, 19.4, Q); for (const x of [15.4, 18]) B.r(x, 15.6, Q).c(x, 19.4, Q);
  // Supply
  B.add(terminal(2, -29, T, 27.8)); B.rect(-29, 27.8, 10.8, 8.8).label('PWR', -20.6, 30, 1.9); B.add(inductor(-19.4, T, 17)); B.pad(-21.8, 17, 1.6, 4).pad(-17, 17, 1.6, 4).rect(-19.4, 17, 6.4, 6); B.add(can(-39.6, T, 10)); B.rect(-39.6, 10, 7.6, 7.6).pad(-43, 10, 1.6, 1.4).pad(-36.2, 10, 1.6, 1.4);
  B.sot(-29.6, 9.4, 0, 3).c(-29.6, 5.2).c(-25.2, 9.4, Q).c(-25.2, 5.2).r(-20.6, 9.4, Q).r(-18, 9.4, Q).c(-11, 14.4, Q).c(-11, 18, Q).r(-8, 14.4, Q).r(-8, 18, Q).r(-33.4, 15.4, Q).r(-36, 17.6, Q);
  // Debug header, reset button, status lights
  B.add(header(5, 12, T, -29, { pin: 8 })); for (let i = 0; i < 5; i++) B.pad(12 + (i - 2) * 2.54, -29, .95); B.rect(12, -29, 13.4, 3.2).label('DEBUG', 0, -29, 1.7);
  B.add(button(-17, T, -26, { w: 4.4, d: 3.4 })); B.rect(-17, -26, 6, 4.6).label('RESET', -10.6, -26, 1.5).r(-23.4, -26, Q).c(-26, -26, Q); B.ic(-31, -23, 5, 4, { kind: 'soic', pins: 4, h: 1.5 });
  ['#ff6a00', '#3ddc84', '#ff6a00'].forEach((c, i) => { const x = 30 + i * 3.6, z = 20; B.add(at(group(box(1.25, .35, 2, mat.plastic('#e9e6dc', .6), 0, 0, 0, .05), box(1.1, .5, 1.1, mat.glow(c, 2.2), 0, .3, 0, .15)), x, T, z)); B.pad(x, z - 1.1, 1.4, .8).pad(x, z + 1.1, 1.4, .8).r(x, z + 4.6, Q); }); B.label('STATUS', 33.6, 28.6, 1.5);
  const g = B.build(); for (const [x, z] of holes) g.add(spacer(x, z, UP)); return g;
};

export default () => {
  const root = group(), put = (o, x, y, z, ry = 0) => (root.add(at(o, x, y, z, ry)), o), bx = 0, bz = 27; put(node(), bx, UP, bz);
  // Button panel on spacers, to the right of the board
  const px = 89, pz = 15, ph = 20, panel = put(group(), px, ph, pz), alu = mat.metal('#c3c8ce', .36); panel.add(slab(rrect(58, 22, 3), 2, mat.metal('#9298a0', .42), 0, 0, 0, .3));
  for (const x of [-25.8, 25.8]) for (const z of [-7.8, 7.8]) panel.add(mesh(new THREE.CylinderGeometry(2.3, 2.3, ph, 6), mat.metal('#c9cdd2', .34), x, -ph / 2, z), cyl(2.3, 1.3, mat.metal('#dfe2e6', .28), x, 2, z, .5), mesh(new THREE.CylinderGeometry(1.2, 1.2, .1, 6), mat.plastic('#26282c', .8), x, 3.3, z));
  [ORANGE, '#e9e7e0', '#5d636b'].forEach((c, i) => panel.add(at(push(0, 0, c), (i - 1) * 16.8, 2, 0)));
  // Its wires, from the connector on the board edge
  const y0 = UP + T + 2, x0 = bx + 47.8, z0 = bz + 5; put(group(box(3.4, 2.4, 7.6, mat.plastic('#d9c48e', .5), 0, 0, 0, .2)), x0 + 1.2, y0 - 1.2, z0);
  ['#a9553a', '#d8d6cf', '#7d838b', '#7d838b'].forEach((c, i) => { const k = 1.5 - i, tx = px + [-1, 0, 1, 1][i] * 16.8 + (i === 3 ? 2.4 : -2.4), z = z0 - k * 1.6, lane = pz + 1.6 - k * 1.7; root.add(wire([[x0 + 2.4, y0, z], [x0 + 4.4, y0 - .3, z], [x0 + 8, 2.6, z - 1.5], [x0 + 11.5, .8, z - 5], ...(i ? [[tx - 13, .75, lane + 1.5]] : []), [tx - 3, .9, lane], [tx - .8, 2, pz + .3], [tx, 5.8, pz + .3]], .7, mat.plastic(c, .5))); });
  // Phone leaning on a small metal stand
  const tilt = 34 * Math.PI / 180, fx = 18, rest = put(group(), fx, 0, -45), low = 37.7; rest.rotation.x = tilt; rest.position.y = 2.6 + low * Math.sin(tilt) + 1.6 * Math.cos(tilt);
  rest.add(phone(), box(64, 2.4, 60, alu, 0, -2.6, 7, .6), box(64, 6, 2.4, alu, 0, -2.6, 36.1, .9)); const toe = rest.position.z + low * Math.cos(tilt); put(slab(rrect(64, 60, 5), 2.6, alu, 0, 0, 0, .5), fx, 0, toe - 30);
  // Phone cable: from the port on the left edge of the board to the port on the left end of the phone
  put(plug(), bx - 49, UP + T + 1.6, bz - 8); const q = plug(); q.position.set(-71.6, 3.8, 0); rest.add(q); root.updateMatrixWorld(true);
  const e = (...v) => rest.localToWorld(new THREE.Vector3(...v)).toArray(), a = [bx - 76, UP + T + 1.6, bz - 8];
  root.add(wire([[a[0] + 2, a[1], a[2]], a, [a[0] - 5, a[1] - 1.6, a[2] - .4], [a[0] - 14, 2.2, a[2] - 7], [a[0] - 18, 1.85, a[2] - 22], [a[0] - 17, 4, a[2] - 40], e(-109, 2.6, 5), e(-101, 3.7, .4), e(-98.6, 3.8, 0), e(-96.6, 3.8, 0)], 1.8, mat.plastic(ORANGE, .5), 240));
  root.rotation.y = .1; return root;
};
