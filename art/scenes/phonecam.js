// PhoneCam: a phone on a desk tripod films, a USB cable carries the picture to the streaming window on a laptop.
import { THREE, RoundedBoxGeometry, mat, mesh, group, at, box, cyl, slab, rrect, print, canvasTex } from '../kit.js';

const PI = Math.PI, VIOLET = '#ad7bff', DEEP = '#6b3fd0';
const alu = (color = '#8f949c', rough = .34) => mat.metal(color, rough), dark = (color = '#33363c', rough = .5) => mat.plastic(color, rough);
const lathe = (pts, material) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 72), material); // points run from the outside bottom, over the top, to the middle
const disc = (r, material, y) => { const m = mesh(new THREE.CircleGeometry(r, 64).rotateX(-PI / 2), material, 0, y, 0); m.castShadow = false; return m; };
const between = (a, b, r0, r1, material) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), m = mesh(new THREE.CylinderGeometry(r1, r0, p.distanceTo(q), 32), material); m.position.copy(p).add(q).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize()); return m; };

// ---------- phone: lying with its back up, x along the long side, -z is the top edge once it stands ----------
const lens = (x, z, y, r = 8.7) => {
  const k = r / 7.9, coat = canvasTex(256, 256, c => {
    const g = c.createRadialGradient(128, 128, 6, 128, 128, 126); g.addColorStop(0, '#02030a'); g.addColorStop(.34, '#0a0a26'); g.addColorStop(.62, '#2a1a66'); g.addColorStop(.8, '#1a3f7a'); g.addColorStop(1, '#05060c'); c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    c.globalCompositeOperation = 'lighter'; const spot = (X, Y, R, col) => { const s = c.createRadialGradient(X, Y, 0, X, Y, R); s.addColorStop(0, col); s.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = s; c.fillRect(0, 0, 256, 256); }; spot(84, 76, 62, 'rgba(150,120,255,.75)'); spot(172, 182, 44, 'rgba(60,200,170,.5)'); });
  const glare = canvasTex(256, 256, c => { c.translate(128, 128); c.lineCap = 'round'; c.strokeStyle = 'rgba(205,215,255,.5)'; c.lineWidth = 13; c.filter = 'blur(5px)'; c.beginPath(); c.arc(0, 0, 100, PI * 1.02, PI * 1.42); c.stroke(); c.strokeStyle = 'rgba(160,130,255,.4)'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 104, PI * .1, PI * .32); c.stroke(); });
  const g = group(
    lathe([[8.3, -.3], [7.95, 1.4], [7.75, 1.85], [7.4, 2], [7, 2], [6.75, 1.85], [6.65, 1.5]], mat.metal('#a9adb6', .3)),
    lathe([[6.7, 1.7], [6.2, .8], [5.4, .5], [4.9, -.3], [4.3, -.5], [0, -1.4]], mat.plastic('#101116', .38)),
    lathe(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * .68; return [Math.sin(a) * 6.6, -1.05 + (Math.cos(a) - Math.cos(.68)) * 6.6]; }).reverse(), new THREE.MeshPhysicalMaterial({ color: '#07071a', roughness: .3 })),
    disc(3.75, new THREE.MeshBasicMaterial({ map: coat, transparent: true, opacity: .82, depthWrite: false }), .5),
    disc(6.7, new THREE.MeshBasicMaterial({ map: glare, transparent: true, depthWrite: false }), 1.5));
  g.scale.set(k, k, k); return at(g, x, y, z);
};
const phone = () => {
  const L = 147, H = 71.5, T = 7.9, body = '#a3a6b8', cx = 52.6, cz = -14.9, lensAt = [[7.9, -7.9], [-7.9, 7.9]], top = T + 1.75;
  // a soft diagonal sheen over the back, as a large studio light gives on satin glass
  const sheen = canvasTex(294, 144, (c, w, d) => { const g = c.createLinearGradient(0, 0, w * .8, d); g.addColorStop(0, '#c9cbdb'); g.addColorStop(.42, body); g.addColorStop(1, '#82849a'); c.fillStyle = g; c.fillRect(0, 0, w, d); }); sheen.repeat.set(1 / L, 1 / H); sheen.offset.set(.5, .5);
  const back = mat.plastic('#ffffff', .32, { map: sheen, clearcoat: .7, clearcoatRoughness: .18 });
  const bump = rrect(35, 35, 10.5); for (const [x, z] of lensAt) bump.holes.push(new THREE.Path().absarc(x, -z, 7.8, 0, PI * 2));
  const seam = (x, z, turned) => box(turned ? .25 : 1.6, 5.6, turned ? 1.6 : .25, mat.plastic('#c9ccd6', .6), x, 1.15, z, 0);
  return group(
    slab(rrect(L, H, 11.5), T, alu('#8a8d9e', .3), 0, 0, 0, 1.1), slab(rrect(L - 2.4, H - 2.4, 10.3), .5, back, 0, T - .32, 0, .16), slab(rrect(L - 2.6, H - 2.6, 10.2), .4, mat.gloss(), 0, -.12, 0, .12),
    slab(bump, 1.7, mat.plastic('#989bae', .22, { clearcoat: 1, clearcoatRoughness: .08 }), cx, T + .05, cz, .45), lensAt.map(([x, z]) => lens(cx + x, cz + z, top)),
    // flash and microphone
    lathe([[2.9, 0], [2.9, .25], [2.6, .32], [2.4, .2]], alu('#b8bbc5', .25)).translateX(cx + 8.2).translateY(top - .05).translateZ(cz + 8.2), cyl(2.45, .16, new THREE.MeshPhysicalMaterial({ color: '#f6efd6', roughness: .25, clearcoat: 1 }), cx + 8.2, top - .02, cz + 8.2, .05), cyl(1.1, .2, mat.glow('#fff3cf', .7), cx + 8.2, top, cz + 8.2, .05), cyl(.75, .04, mat.plastic('#15161a', .9), cx - 8, top - .02, cz - 8, 0),
    // side button on the top edge, antenna lines
    box(17, 3, 1.1, alu('#a2a5b4', .28), 26, (T - 3) / 2, -H / 2 - .25, .4), [-1, 1].map(s => [-57, 44].map(a => box(1.5, T - 1.6, .3, mat.plastic('#c3c6d2', .6), a, .8, s * (H / 2 - .1), 0))));
};
// USB-C plug pointing along -x from the origin, with a sleeve for the cable.
const plug = () => group(box(3, 2.4, 8.2, mat.metal('#d5d8dc', .22), -.4, -1.2, 0, 1), box(18, 6.4, 11.4, mat.plastic('#c3c6d0', .38), -10.6, -3.2, 0, 2.6), Array.from({ length: 5 }, (_, i) => { const r = cyl(3.3 - i * .13, 1.9, mat.rubber('#4c4f57'), 0, 0, 0, .3); r.rotation.z = PI / 2; r.position.set(-19.2 - i * 2.05, 0, 0); return r; }), between([-19, 0, 0], [-31, 0, 0], 3.1, 2.85, mat.rubber('#3d4047')));

// ---------- clamp and tripod: the ball joint is the origin of the phone's tilt ----------
const clampHead = () => { // in the phone's lying frame
  const jaw = s => group(box(30, 17, 5, dark('#43464e'), 0, -5, s * 38.6, 1.4), box(27, 9.6, .9, mat.rubber('#24262a'), 0, -.9, s * 36.2, .3), box(30, 3.2, 8.4, dark('#43464e'), 0, 8.7, s * 37, 1.3));
  return group(jaw(-1), jaw(1), box(22, 3.6, 78, dark('#43464e'), 0, -5.2, 0, 1.2), between([0, 3.9, 40], [0, 3.9, 47], 5.4, 4.6, alu('#a0a5ad', .3)));
};
const BALL = 52; // from phone centre down to the ball
const stand = (h, spread) => {
  const legs = [PI / 2, PI * 7 / 6, PI * 11 / 6].map(a => { const c = Math.cos(a), s = Math.sin(a), q = (r, y) => [c * r, y, s * r]; return group(between(q(7, h - 38), q(spread * .55, (h - 38) * .52), 5, 4.5, alu('#a0a5ad', .32)), between(q(spread * .53, (h - 38) * .54), q(spread, 4.4), 3.5, 3.1, alu('#c0c4ca', .28)), between(q(spread * .5, (h - 38) * .572), q(spread * .57, (h - 38) * .5), 5.3, 5.3, dark('#43464e')), mesh(new THREE.SphereGeometry(4.4, 32, 20), mat.rubber('#2c2e33'), ...q(spread, 4.4)), mesh(new RoundedBoxGeometry(9, 12, 9, 4, 2), dark('#43464e'), ...q(7, h - 38))); });
  const knob = group(cyl(5.2, 9, dark('#3b3e45'), 0, 0, 0, 1.2), Array.from({ length: 14 }, (_, i) => box(.9, 7, .9, dark('#55585f'), Math.cos(i / 7 * PI) * 5.1, 1, Math.sin(i / 7 * PI) * 5.1, .2)));
  knob.rotation.z = -PI / 2; knob.position.set(10, h - 9, 0);
  return group(legs, cyl(11, 13, dark('#43464e'), 0, h - 45, 0, 2.5), cyl(6.2, 18, alu('#a0a5ad', .3), 0, h - 33, 0, .8), cyl(11.5, 16, dark('#43464e'), 0, h - 17, 0, 2.5), cyl(11.7, 1.6, mat.plastic(VIOLET, .4), 0, h - 12, 0, .4), mesh(new THREE.SphereGeometry(8.6, 48, 32), alu('#c0c4ca', .16), 0, h, 0), knob);
};

// ---------- laptop ----------
const ui = (c, W, H) => { // the streaming window: generic, no brand and no figures
  const R = (x, y, w, h, col, r = 0) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, T = (s, x, y, size, col, weight = 600, align = 'left') => { c.fillStyle = col; c.font = `${weight} ${size}px Arial`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); };
  R(0, 0, W, H, '#1b1c26'); R(0, 0, W, 44, '#262836'); ['#6a6d80', '#6a6d80', '#6a6d80'].forEach((k, i) => { c.beginPath(); c.arc(W - 30 - i * 34, 22, 8, 0, 7); c.fillStyle = k; c.fill(); }); ['File', 'Edit', 'View', 'Tools'].forEach((s, i) => T(s, 24 + i * 78, 23, 20, '#c9cbd8', 500));
  // preview, 16:9
  const ph = 734, pw = ph * 16 / 9, px = (W - pw) / 2, py = 60; R(0, 44, W, ph + 32, '#101118');
  c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip(); c.translate(px, py); c.scale(ph / 650, ph / 650);
  const pw0 = pw, ph0 = ph; { const pw = pw0 * 650 / ph0, ph = 650;
  let g = c.createLinearGradient(0, 0, pw, ph); g.addColorStop(0, '#b99cf0'); g.addColorStop(.45, '#7d5bc4'); g.addColorStop(1, '#3a2570'); c.fillStyle = g; c.fillRect(0, 0, pw, ph);
  c.filter = 'blur(9px)'; R(70, 70, 250, 330, '#e9ddff', 8); R(92, 92, 98, 138, '#fbf7ff'); R(200, 92, 98, 138, '#fbf7ff'); R(92, 240, 98, 138, '#f1e9ff'); R(200, 240, 98, 138, '#f1e9ff'); // window
  R(820, 175, 290, 14, '#2c1b58'); R(820, 330, 290, 14, '#2c1b58'); [[838, 95, 26, 80], [868, 80, 30, 95], [902, 105, 22, 70], [1010, 120, 60, 55], [850, 262, 70, 68], [960, 240, 28, 90], [992, 252, 34, 78], [1030, 236, 24, 94]].forEach(([x, y, w, h], i) => R(x, y, w, h, ['#5b3b9f', '#8f6fd8', '#46308a', '#c3a8f5'][i % 4], 4)); // shelves
  c.filter = 'none'; // presenter: plain shapes, no face
  const m = pw * .5, body = c.createLinearGradient(m - 260, 0, m + 260, 0); body.addColorStop(0, '#f4effc'); body.addColorStop(.5, '#cfc5e2'); body.addColorStop(1, '#8c80ab'); const skin = c.createLinearGradient(m - 100, 0, m + 100, 0); skin.addColorStop(0, '#fffdff'); skin.addColorStop(.55, '#e4dcf0'); skin.addColorStop(1, '#a99fc2');
  c.shadowColor = 'rgba(25,10,60,.55)'; c.shadowBlur = 50; c.fillStyle = body; c.beginPath(); c.moveTo(m - 285, ph + 10); c.bezierCurveTo(m - 280, 470, m - 190, 448, m - 72, 424); c.lineTo(m + 72, 424); c.bezierCurveTo(m + 190, 448, m + 280, 470, m + 285, ph + 10); c.fill(); c.shadowBlur = 0;
  c.fillStyle = '#b3a8ca'; c.beginPath(); c.roundRect(m - 50, 330, 100, 130, 44); c.fill(); c.fillStyle = skin; c.beginPath(); c.ellipse(m, 248, 98, 124, 0, 0, 7); c.fill();
  c.fillStyle = '#4a3870'; c.beginPath(); c.moveTo(m - 101, 262); c.bezierCurveTo(m - 126, 60, m + 126, 60, m + 101, 262); c.bezierCurveTo(m + 92, 214, m + 74, 190, m + 34, 184); c.bezierCurveTo(m - 20, 196, m - 78, 190, m - 101, 262); c.fill(); // hair
  c.strokeStyle = '#2b2140'; c.lineWidth = 20; c.lineCap = 'round'; c.beginPath(); c.arc(m, 236, 116, PI * 1.03, PI * 1.97); c.stroke(); R(m - 134, 214, 38, 84, '#2b2140', 17); R(m + 96, 214, 38, 84, '#2b2140', 17); // headphones
  c.lineWidth = 7; c.beginPath(); c.moveTo(m - 118, 290); c.quadraticCurveTo(m - 112, 356, m - 48, 346); c.stroke(); R(m - 66, 335, 34, 20, '#2b2140', 10); } c.restore();
  R(px + 24, py + 24, 132, 48, 'rgba(18,16,28,.82)', 24); c.beginPath(); c.arc(px + 52, py + 48, 12, 0, 7); c.fillStyle = '#ff3340'; c.fill(); T('LIVE', px + 74, py + 50, 26, '#ffffff', 700);
  c.strokeStyle = VIOLET; c.lineWidth = 5; c.strokeRect(px, py, pw, ph);
  // docks
  const y = 834, h = H - y - 14, dock = (x, w, title) => { R(x, y, w, h, '#262836', 8); R(x, y, w, 40, '#323546', 8); T(title, x + 18, y + 21, 21, '#dfe1ec'); };
  dock(18, 330, 'Scenes'); R(30, y + 52, 306, 42, '#4a3a78', 6); T('Camera', 46, y + 74, 21, '#ffffff'); T('Screen', 46, y + 122, 21, '#aeb1c2', 500); T('Break', 46, y + 168, 21, '#aeb1c2', 500);
  dock(364, 380, 'Sources'); R(376, y + 52, 356, 42, DEEP, 6); T('PhoneCam (USB)', 416, y + 74, 21, '#ffffff'); T('Microphone', 416, y + 122, 21, '#aeb1c2', 500); T('Background', 416, y + 168, 21, '#aeb1c2', 500); [74, 122, 168].forEach((d, i) => R(388, y + d - 8, 16, 16, i ? '#6d7186' : '#d9c4ff', 4));
  dock(760, 480, 'Audio'); [['Mic', .72], ['Desktop', .46]].forEach(([s, v], i) => { const yy = y + 54 + i * 76; T(s, 780, yy + 8, 20, '#c9cbd8', 500); R(780, yy + 28, 440, 16, '#171821', 4); const q = c.createLinearGradient(780, 0, 1220, 0); q.addColorStop(0, '#3fc27a'); q.addColorStop(.62, '#8fd05a'); q.addColorStop(.8, '#e6c84c'); q.addColorStop(1, '#e2574c'); c.fillStyle = q; c.beginPath(); c.roundRect(780, yy + 28, 440 * v, 16, 4); c.fill(); });
  dock(1256, W - 1274, 'Controls'); ['Stop stream', 'Record', 'Settings'].forEach((s, i) => { R(1270, y + 52 + i * 52, W - 1302, 42, i ? '#3b3e52' : DEEP, 6); T(s, 1270 + (W - 1302) / 2, y + 74 + i * 52, 21, '#ffffff', 600, 'center'); });
};
const laptop = () => {
  const W = 280, D = 196, silver = () => alu('#a4a9b0', .42), key = dark('#2f3238', .55), H = 11, lean = 21 * PI / 180, g = group(slab(rrect(W, D, 10), H - 2, silver(), 0, 1.6, 0, 1.6));
  const yT = H - .4; // top of the deck
  [-1, 1].forEach(a => [-1, 1].forEach(b => g.add(cyl(5, 1.8, mat.rubber('#26282c'), a * 118, 0, b * 80))));
  g.add(slab(rrect(252, 102, 5), .1, dark('#25272c', .7), 0, yT, -30));
  const deep = [10, 17.2, 17.2, 17.2, 17.2, 17.2], kz = [-75.5]; for (let i = 1; i < 6; i++) kz.push(kz[i - 1] + (i === 1 ? 14.2 : 17.4));
  const letters = ['', '1234567890-=', 'QWERTYUIOP[]', "ASDFGHJKL;'", 'ZXCVBNM,./', ''], widths = i => [Array(14).fill(1), [...Array(13).fill(1), 1.45], [1.45, ...Array(12).fill(1), 1], [1.75, ...Array(11).fill(1), 1.7], [2.25, ...Array(10).fill(1), 2.2], [1, 1, 1, 1.2, 5.25, 1.2, 1, 1, 1, .8]][i], marks = [];
  for (let i = 0; i < 6; i++) { const w = widths(i), n = w.reduce((a, b) => a + b), u = 248 / n; let x = -124; w.forEach((k, j) => { const cxk = x + k * u / 2; g.add(box(k * u - 2, 1.3, deep[i] - 2, key, cxk, yT + .1, kz[i], .5)); const ch = letters[i][j - (i > 1)]; if (ch) marks.push([ch, cxk, kz[i]]); x += k * u; }); }
  g.add(print(252, 102, c => { c.fillStyle = '#c6c9d1'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '500 4.4px Arial'; marks.forEach(([s, x, z]) => c.fillText(s, x + 126, z + 81)); }, 0, yT + 1.42, -30, { scale: 10 }));
  g.add(slab(rrect(112, 62, 4), .15, alu('#8e939b', .4), 0, yT + .02, 57), box(46, .5, 2.6, alu('#6f747c', .4), 0, yT - .1, 96, .2));
  [30, -8].forEach(z => g.add(at(slab(rrect(9, 3.2, 1.55), .3, dark('#0d0e11', .8)), W / 2 - .12, 6, z).rotateZ(-PI / 2).rotateY(PI / 2)));
  // lid: built flat, then stood up on the hinge
  const lid = group(slab(rrect(W, 188, 9), 4.6, silver(), 0, 0, 0, 1.2), slab(rrect(W - 5, 183, 7), .5, mat.plastic('#0c0d10', .4, { specularIntensity: .45 }), 0, 4.45, 0, .15));
  const tex = canvasTex(1680, 1050, ui), scr = mesh(new THREE.PlaneGeometry(262, 163.75).rotateX(-PI / 2), new THREE.MeshPhysicalMaterial({ color: '#000', emissive: '#fff', emissiveMap: tex, emissiveIntensity: 1.25, roughness: .3, specularIntensity: .2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -64 }), 0, 5.3, -3); scr.castShadow = false; lid.add(scr);
  lid.rotation.x = PI / 2; lid.position.set(0, 94, 0); const h = group(lid); h.rotation.x = -lean; h.position.set(0, H - 1, -D / 2 + 7); g.add(h);
  const hinge = cyl(3.4, 190, dark('#3a3d44'), 0, 0, 0, .5); hinge.rotation.z = PI / 2; hinge.position.set(95, H - .5, -D / 2 + 5); g.add(hinge);
  return g;
};

// ---------- cable ----------
const braid = () => { const t = canvasTex(64, 64, c => { c.fillStyle = DEEP; c.fillRect(0, 0, 64, 64); c.lineWidth = 11; for (const [col, s] of [['#7d52e0', 1], ['#5a33b4', -1]]) { c.strokeStyle = col; for (let i = -64; i <= 128; i += 32) { c.beginPath(); c.moveTo(i, s > 0 ? 0 : 64); c.lineTo(i + 64, s > 0 ? 64 : 0); c.stroke(); } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const cable = (pts, r) => { const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), map = braid(); map.repeat.set(Math.round(curve.getLength() / 5), 3);
  const tube = mesh(new THREE.TubeGeometry(curve, 500, r, 20), new THREE.MeshPhysicalMaterial({ map, roughness: .6 })); tube.userData.noFrame = true; // its box is mostly empty, so frame on points along it instead
  return group(tube, curve.getPoints(24).map(p => { const dot = mesh(new THREE.BoxGeometry(4, 4, 4), tube.material, ...p); dot.visible = false; return dot; }));
};

export default () => {
  const k = .92, computer = at(laptop(), 48, 0, -42, .16), camera = group(), tilt = group(), flat = group(phone(), clampHead()), h = 64;
  computer.scale.setScalar(k); // an 11 to 12 inch machine, so the phone keeps its weight in the picture
  const pIn = at(plug(), -73.5, 3.95, 0); flat.add(pIn); flat.rotation.x = PI / 2; flat.position.y = BALL; tilt.add(flat); tilt.rotation.x = -.16; tilt.position.y = h; camera.add(tilt, stand(h, 46)); at(camera, -112, 0, 66, .3);
  const pOut = at(plug(), 140, 6, 44, PI); pOut.scale.setScalar(1 / k); computer.add(pOut);
  const all = group(computer, camera); all.updateMatrixWorld(true);
  const out = (p, d) => p.localToWorld(new THREE.Vector3(-29 - d, 0, 0)), v = (...p) => new THREE.Vector3(...p), a = out(pIn, 0), b = out(pOut, 0);
  all.add(cable([a, out(pIn, 5), out(pIn, 11).add(v(0, -1.6, 0)), v(a.x - 21, a.y - 18, a.z + 6), v(a.x - 25, a.y * .5, a.z + 10), v(a.x - 18, 16, a.z + 16), v(a.x + 4, 2.8, a.z + 28), v(a.x + 44, 2.4, a.z + 46), v(-104, 2.4, 128), v(-36, 2.4, 108), v(40, 2.4, 82), v(110, 2.4, 70), v(b.x - 4, 2.4, b.z + 42), v(b.x + 14, 2.4, b.z + 26), v(b.x + 15, 3.4, b.z + 9), out(pOut, 5).add(v(0, -.5, 1)), b], 2.4));
  return at(all, 0, 0, 0, .1);
};
