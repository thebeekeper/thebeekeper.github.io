// x72: the processor running on its FPGA board. Part positions follow the top-view photo in the DE10-Lite manual, no brand names.
import { THREE, RoundedBoxGeometry, mat, mesh, group, at, box, cyl, slab, rrect, print, pcb, chip, fakeTraces, header, canvasTex, rng } from '../kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const W = 98, D = 81, T = 1.6, VALUE = 0x72; // the switches hold 0x72 and the digits show it
const PI = Math.PI, YELLOW = '#f2c230', RED = '#ff1a10', black = () => mat.plastic('#26282c', .5), tin = mat.metal('#a9adb3', .3), steel = (color = '#9a9fa6', rough = .22) => mat.metal(color, rough);
// Small box with a cheap bevel: there are hundreds of them.
const bit = (w, h, d, m, x = 0, y = 0, z = 0, r = .07) => mesh(new RoundedBoxGeometry(w, h, d, 1, r), m, x, y + h / 2, z);

// ---------- small parts: [kind, x, z, turned] ----------
const row = (kind, x, z, n, dx, dz, turned = 0) => Array.from({ length: n }, (_, i) => [kind, x + i * dx, z + i * dz, turned]);
const small = [
  ...row('r', -43.8, -25.2, 2, 2, 0, 1), ...row('c', -33.4, -23, 4, 0, 1.55), ...row('r', -30.4, -27.4, 2, 1.5, 0, 1), ['c', -29, -5.1], ['c', -24.6, -5.1], ['c', -13.4, -18.5, 1], ['c', -13.4, -15.5, 1],
  ...row('r', -8.6, -23.6, 4, 0, 1.6), ...row('c', -5, -23.8, 2, 2.4, 0), ...row('c', 1.4, -23.8, 5, 0, 1.6), ...row('r', -8.2, -15.7, 5, 2.3, 0),
  ...row('r', 18.6, -21.6, 4, 1.7, 0, 1), ...row('r', 18.6, -9.6, 4, 1.7, 0, 1), ['r', 31, -7.4], ['r', 31, -5.8], ['c', 18.2, -2.6, 1], ['c', 18.2, .4, 1], ['c', 22.6, 2.3], ['c', 27.4, -4.6], ['c', 27.4, -3],
  ...row('c', 15.6, 6.2, 6, 1.45, 0, 1), ...row('r', 15.6, 9, 6, 1.45, 0, 1), ['c', 32.6, 7.2], ['c', 32.6, 8.8], ['c', 32.6, 10.4], ...row('r', 38, .4, 3, 1.5, 0, 1), ...row('r', 38, 3.2, 3, 1.5, 0, 1), ...row('r', 37, 11.2, 3, 0, 1.6),
  ...row('r', -46.6, 9.4, 3, 0, 1.7), ...row('r', -43.8, 9.4, 3, 0, 1.7), ['c', -37, 10], ...row('c', -32.4, 10.2, 5, 1.55, 0, 1), ...row('c', -31, 13.4, 3, 0, 1.6), ['c', -28.6, 22.2, 1], ['c', -27, 22.2, 1], ['r', -25.4, 22.2, 1], ['r', -23.8, 22.2, 1],
  ...row('c', -5.4, 13.2, 7, 1.55, 0, 1), ...row('r', -5.4, 16.2, 7, 1.55, 0, 1), ['r', 40.4, 23.8], ['r', 43.4, 23.8], ['r', -39, 24.2], ['c', 28.6, 11, 1], ['c', 30.2, 11, 1],
];
const smallPart = ([kind, x, z, turned]) => at(group(bit(1, kind === 'c' ? .85 : .5, .85, mat.plastic(kind === 'c' ? '#b8946a' : '#1c1d20', .5), 0, .03), [-.62, .62].map(a => bit(.4, kind === 'c' ? .9 : .54, .9, tin, a, 0))), x, T, z, turned ? PI / 2 : 0);
const sot = (x, z, ry = 0) => at(group(bit(2.9, 1, 1.4, mat.epoxy(), 0, .1), bit(.45, .3, .8, tin, -.95, 0, .9, .04), bit(.45, .3, .8, tin, .95, 0, .9, .04), bit(.45, .3, .8, tin, 0, 0, -.9, .04)), x, T, z, ry);
const coil = (x, z, s = 4) => group(box(s, 1.9, s, mat.plastic('#64686d', .45), x, T + .15, z, .35), bit(s * 1.06, .5, s * .5, tin, x, T, z), print(s, s, (c, w) => { c.fillStyle = '#d8dadd'; c.font = `600 ${w * .34}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('100', w / 2, w / 2); }, x, T + 2.06, z));
const tantalum = (x, z, ry = 0) => at(group(box(3.4, 1.8, 2.7, mat.plastic(YELLOW, .45), 0, .1, 0, .2), bit(.7, .9, 2, tin, -1.65, 0), bit(.7, .9, 2, tin, 1.65, 0), box(.55, .02, 2.5, mat.plastic('#8a5a08', .6), -1.05, 1.89, 0, 0)), x, T, z, ry);
const array4 = (x, z, ry = 0) => at(group(bit(3.2, .55, 1.3, mat.plastic('#1b1c1f', .5), 0, .03), [-1.2, -.4, .4, 1.2].map(a => bit(.45, .5, 1.75, tin, a, 0, 0, .04))), x, T, z, ry);

// ---------- lights ----------
const halo = (w, d, x, y, z, power) => { // soft light around something lit
  const m = mesh(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, `rgba(255,40,24,${power})`); g.addColorStop(.45, `rgba(255,30,18,${power * .35})`); g.addColorStop(1, 'rgba(255,20,10,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), x, y, z);
  m.castShadow = m.receiveShadow = false; m.userData.noFrame = true; return m;
};
const boardLed = (x, z, on, color = RED) => group(bit(2.1, .35, 1.25, mat.plastic('#eceae2', .5), x, T, z), [-.9, .9].map(a => bit(.42, .42, 1.3, tin, x + a, T, z, .04)), bit(1.35, .85, 1.3, on ? mat.glow(color, 3.6) : mat.plastic('#e4e0d2', .25), x, T + .1, z, .15), on && color === RED && halo(6, 6, x, T + 1.1, z, .8));

// ---------- seven-segment modules, two digits each ----------
const SEG = 'abcdefg', CODE = { 7: 'abc', 2: 'abged' };
const segments = (() => { // one digit, 5.1 x 9 mm, leaning like the real ones
  const w = 5, h = 9.2, t = 1.3, g = .16, a = w / 2 - t / 2, b = h / 2 - t / 2, bar = (x, y, len, up) => { const L = len / 2 - g, k = t / 2, p = [[-L, 0], [-L + k, k], [L - k, k], [L, 0], [L - k, -k], [-L + k, -k]]; return new THREE.Shape(p.map(([u, v]) => up ? [x + v, y + u] : [x + u, y + v]).map(([u, v]) => new THREE.Vector2(u + v * .13, v))); };
  return { a: bar(0, b, a * 2), g: bar(0, 0, a * 2), d: bar(0, -b, a * 2), b: bar(a, b / 2, b, 1), c: bar(a, -b / 2, b, 1), f: bar(-a, b / 2, b, 1), e: bar(-a, -b / 2, b, 1) };
})();
const digit = (char, x, y, z) => {
  const on = CODE[char] ?? '', flat = (s, m, up) => { const f = mesh(new THREE.ShapeGeometry(s, 12).rotateX(-PI / 2), m, x, y + up, z); f.castShadow = false; return f; }, off = mat.plastic('#34353a', .6);
  const dot = new THREE.Shape(); dot.absarc(3.5, -3.95, .58, 0, PI * 2);
  return group([...SEG].map(s => flat(segments[s], on.includes(s) ? mat.glow('#ff0f08', 4.6) : off, .03)), flat(dot, off, .03), on && halo(13, 15, x, y + .06, z, .26));
};
const module2 = (x, z, pair) => group(box(15.6, 6.6, 14, mat.plastic('#26282c', .5), x, T + .4, z, .35), box(15.1, .5, 13.5, mat.plastic('#23252a', .6), x, T, z, 0), digit(pair[0], x - 3.95, T + 7, z), digit(pair[1], x + 3.75, T + 7, z));

// ---------- switches and buttons ----------
const slideSwitch = (x, z, up) => group(
  box(3.9, 3.5, 8.6, steel('#8d9197', .26), x, T + .2, z, .4), box(2.15, .06, 5.6, mat.plastic('#0c0d0f', .8), x, T + 3.69, z, 0), box(1.9, 3.4, 2.5, mat.plastic('#2b2d32', .42), x, T + 3.3, z + (up ? -1.4 : 1.4), .3),
  [-1, 1].map(s => bit(1.3, .8, .7, tin, x, T, z + s * 4.5, .1)));
const button = (x, z) => group(box(6.2, 3.1, 6.2, mat.plastic('#2a2c30', .5), x, T + .1, z, .25), box(5.7, .35, 5.7, steel('#8f949b', .3), x, T + 3.05, z, .12), cyl(1.75, 2, mat.plastic('#1d1e22', .4), x, T + 3.2, z, .35),
  [-1, 1].flatMap(a => [-1, 1].map(b => cyl(.42, .25, mat.metal('#8d9197', .4), x + a * 2.1, T + 3.35, z + b * 2.1))), [-1, 1].flatMap(a => [-1, 1].map(b => bit(1.3, .5, .9, tin, x + a * 3.3, T, z + b * 2.2))));

// ---------- connectors ----------
const boxHeader = (x, z) => { // 2 x 20 pins in a shroud
  const L = 58.4, B = 8.9, m = black(), g = group(box(L, 2.4, B, m, 0, 0, 0, .2), box(L, 9, 1.1, m, 0, 0, -B / 2 + .55, .3), [-1, 1].map(s => box(1.3, 9, B, m, s * (L / 2 - .65), 0, 0, .3)), [-1, 1].map(s => box(L / 2 - 2.3, 9, 1.1, m, s * (L / 4 + 1.15), 0, B / 2 - .55, .3)));
  for (let i = 0; i < 20; i++) for (const k of [-1.27, 1.27]) g.add(bit(.64, 8, .64, mat.gold(), (i - 9.5) * 2.54, 0, k, .12)); return at(g, x, T, z);
};
const usbB = (x, z) => group(box(16, 10.8, 12, steel(), x, T + .1, z, .5), [-3.2, 3.2].map(a => box(5, .1, 1.5, steel('#6d7177', .35), x - 3, T + 10.85, z + a, .04)), box(.2, 10, 11.6, steel('#6d7177', .35), x + 4.6, T + .75, z, 0), [-1, 1].map(s => box(2.2, 3, .5, steel(), x + 3, T, z + s * 6.1, .1)));
const vga = (x, z) => { // opening to the right
  const m = mat.plastic('#2a2c31', .48), shell = steel(), dee = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2, k = h * .18, p = [[-a, b], [a, b], [a - k, -b], [-a + k, -b]]; for (let i = 0; i < 4; i++) { const q = new THREE.Vector2(...p[i]), n = new THREE.Vector2(...p[(i + 1) % 4]), l = new THREE.Vector2(...p[(i + 3) % 4]), s0 = q.clone().add(l.sub(q).setLength(r)), s1 = q.clone().add(n.sub(q).setLength(r)); i ? s.lineTo(s0.x, s0.y) : s.moveTo(s0.x, s0.y); s.quadraticCurveTo(q.x, q.y, s1.x, s1.y); } s.closePath(); return s; };
  const side = (shape, depth, mm, px, py) => mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 2, curveSegments: 14 }).rotateY(PI / 2), mm, px, py, z), ring = dee(17.4, 8.6, 2.2); ring.holes.push(new THREE.Path(dee(16.2, 7.4, 1.8).getPoints(12)));
  const hex = new THREE.Shape(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.cos(i * PI / 3) * 2.75, Math.sin(i * PI / 3) * 2.75))); hex.holes.push(new THREE.Path().absarc(0, 0, 1.3, 0, PI * 2));
  const y = T + 6.4, holes = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) holes.push(mesh(new THREE.CircleGeometry(.42, 14).rotateY(PI / 2), mat.plastic('#050506', 1), x + 17.36, y + (1 - r) * 1.95, z + (i - 2) * 2.29 + (r === 1 ? .6 : -.5)));
  return group(box(12, 11.2, 18.6, m, x + 5, T, z, .5), box(10.5, 8, 30.4, m, x + 5.6, T, z, .5), box(2, 12.6, 31, m, x + 11.8, T, z, .5), box(.5, 12.2, 30.6, shell, x + 13, T + .2, z, .15),
    side(ring, 5.6, shell, x + 13.2, y), side(dee(15, 6.3, 1.5), 3.9, mat.plastic('#1f2125', .6), x + 13.3, y), holes,
    [-1, 1].map(s => { const h = side(hex, 4.6, shell, x + 13.2, y); h.position.z = z + s * 12.5; return h; }), [-1, 1].map(s => group(box(10.4, .6, 4.6, shell, x + 5.6, T + 8, z + s * 12.4, .15), cyl(1.3, 1, mat.gold(), x + 3, T + 8.5, z + s * 12.4), box(4, 1.1, 2.6, shell, x + 8.4, T + 8.5, z + s * 12.4, .3))));
};
const powerIn = (x, z) => group(box(5.6, 5.2, 6.2, mat.plastic('#efece0', .5), x, T, z, .3), box(4, .06, 4.4, mat.plastic('#a29f93', .8), x - .3, T + 5.17, z, 0), [-1.25, 1.25].map(a => bit(.64, 4.6, .64, tin, x - .3, T + 1.4, z + a, .1)));

// ---------- printed layer ----------
const LEDX = i => 45.6 - i * 4.92, holes = [[-45.5, -37, 1.7], [45.5, -37, 1.7], [-35.5, 21.5, 1.7], [33.4, 21.5, 1.7]];
const jtag = Array.from({ length: 10 }, (_, i) => [-47 + (i % 5) * 2.54, -30.9 + Math.floor(i / 5) * 2.54, .85]), test = [[26.4, 21.7, .8], [28.9, 21.7, .8], [47, 2.2, .8], [47, 4.7, .8]];
const copper = (c, w, d) => {
  const r = rng(11); c.lineCap = c.lineJoin = 'round'; fakeTraces(c, w, d, { seed: 5, n: 46, color: 'rgba(120,175,255,.13)' });
  const bus = (pts, n, dx, dy) => { c.strokeStyle = 'rgba(130,185,255,.2)'; c.lineWidth = .2; for (let i = 0; i < n; i++) { c.beginPath(); pts.forEach(([x, y], k) => c[k ? 'lineTo' : 'moveTo'](x + 49 + i * dx, y + 40.5 + i * dy)); c.stroke(); } };
  bus([[-18, -2], [-14, -2], [-11.5, -4], [-9, -4]], 9, 0, .62); bus([[-10, -26], [-10, -20], [-4, -14]], 10, .6, 0); bus([[14, -6], [17, -6], [22, -11], [31, -11]], 8, 0, .55); bus([[4, 11], [4, 18], [8, 22], [8, 27]], 10, .8, 0); bus([[-40, 24.4], [-14, 24.4], [-8, 18.4], [-8, 11]], 5, .5, .3); bus([[13, -12], [17, -16], [17, -25]], 7, .6, .2);
  for (let i = 0; i < 260; i++) { const x = 2 + r() * (w - 4), y = 2 + r() * (d - 4); c.fillStyle = 'rgba(150,195,255,.34)'; c.beginPath(); c.arc(x, y, .3, 0, 7); c.fill(); c.fillStyle = 'rgba(3,14,34,.8)'; c.beginPath(); c.arc(x, y, .13, 0, 7); c.fill(); }
};
const silk = c => {
  c.save(); c.translate(49, 40.5); c.strokeStyle = c.fillStyle = '#e9edf2'; c.lineWidth = .17; c.textAlign = 'center'; c.textBaseline = 'middle';
  const t = (s, x, z, size = 1.3, turn = 0) => { c.save(); c.translate(x, z); c.rotate(turn); c.font = `700 ${size}px Arial`; c.fillText(s, 0, 0); c.restore(); }, frame = (x, z, w, d) => c.strokeRect(x - w / 2, z - d / 2, w, d);
  for (const [, x, z, turned] of small) frame(x, z, turned ? 1.35 : 2.3, turned ? 2.3 : 1.35);
  for (let i = 0; i < 10; i++) { t('LEDR' + i, LEDX(i), 25.2, 1.25); t('SW' + i, LEDX(i), 29.1, 1.2); frame(LEDX(i), 27.2, 2.8, 1.8); }
  frame(-42, -29.65, 13.4, 5.4); t('JTAG', -40.6, -33, 1.2); t('GPIO', 30, -35.4, 1.5, PI / 2); t('VGA', 36.4, -1.5, 1.4); t('KEY0', 37.3, 17); t('KEY1', 37.3, 19); frame(43.8, 11, 7.6, 7); frame(43.8, 19.2, 7.6, 7);
  t('LOAD', -38.4, -36.8, 1.15); t('CONF', -34.2, -36.8, 1.15); t('USB', -35.4, -13, 1.5, -PI / 2); t('5V', -44.6, -5.5); t('DC 5V', -45.8, 23.2); t('U4', -16.3, 4.6, 1.3, -PI / 2); t('U2', -31.2, -25.4); t('U5', -7.6, -13.6); t('TP1', 26.4, 19.6, 1.1); t('TP2', 28.9, 19.6, 1.1); frame(27.65, 21.7, 5, 2.4); frame(47, 3.45, 2.4, 5);
  t('16-bit CPU', -12.3, 1.5, 3.5, -PI / 2);
  frame(-3, -20, 14, 10); frame(2.2, -1.2, 24.2, 24.2); frame(-22.8, -15, 17.7, 17.7); frame(-1.6, -28.6, 49, 3.4); frame(2.8, 21.5, 40.4, 3.4); frame(22.4, -4, 5.8, 8.4); frame(32.4, 2.4, 5, 5); frame(-20.6, 18, 5, 5);
  ['3V3', '5V', 'GND', 'VIN', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'].forEach((s, i) => t(s, -12 + i * 3.5, 24, .95)); c.restore();
};

const board = () => {
  const g = group(
    pcb({ w: W, d: D, r: 1, t: T, mask: '#04245c', holes, pads: [...jtag, ...test], copper, silk }),
    [...jtag, ...test].map(([x, z]) => cyl(.45, .03, mat.plastic('#1a1408', .9), x, T, z, 0)),
    // displays, lights, switches
    module2(-41.1, 33.1, '  '), module2(-25.3, 33.1, '  '), module2(-9.5, 33.1, '72'),
    Array.from({ length: 10 }, (_, i) => { const on = VALUE >> i & 1; return [boardLed(LEDX(i), 27.2, on), slideSwitch(LEDX(i), 34.9, on)]; }), button(43.8, 11), button(43.8, 19.2),
    boardLed(-38.4, -34.9, 0), boardLed(-34.2, -34.9, 1, '#35d35a'), boardLed(-44.6, -3.2, 1, '#4a9bff'), boardLed(-44.6, -.6, 0),
    // the FPGA: substrate, moulded lid, marking
    box(23, .55, 23, mat.plastic('#22382c', .6), 2.2, T + .35, -1.2, .1), slab(rrect(21.8, 21.8, .7), 1.7, mat.plastic('#2b2d31', .42), 2.2, T + .85, -1.2, .35),
    print(20, 20, c => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#c9ccd1'; c.font = '700 3.1px Arial'; c.letterSpacing = '.5px'; c.fillText('FPGA', 10.2, 4.4); c.letterSpacing = '0px'; c.fillStyle = YELLOW; c.font = '800 8.6px Arial'; c.fillText('x72', 10, 11.4); c.beginPath(); c.arc(1.7, 18.3, .75, 0, 7); c.fill(); }, 2.2, T + 2.55, -1.2, { scale: 60 }),
    // other chips
    chip(14, 14, 1.4, { pins: 25, label: ['USB', 'JTAG'], x: -22.8, y: T, z: -15 }), chip(22.2, 10.2, 1.1, { kind: 'soic', pins: 27, label: ['SDRAM'], x: -29.4, y: T, z: 2 }), chip(4, 4, .9, { kind: 'qfn', x: -3, y: T, z: -20.2 }), chip(6.6, 4.5, 1.2, { kind: 'soic', pins: 10, x: 21.2, y: T, z: -15.4 }),
    chip(10, 3.9, 1.5, { kind: 'soic', pins: 8, x: 13.6, y: T, z: 15 }), chip(10, 3.9, 1.5, { kind: 'soic', pins: 8, x: 26, y: T, z: 15.8 }), chip(4, 4, .9, { kind: 'qfn', x: 36.8, y: T, z: 7 }), chip(4, 4, .9, { kind: 'qfn', x: -26.2, y: T, z: 18 }),
    // power and passives
    small.map(smallPart), coil(32.4, 2.4), coil(-20.6, 18), tantalum(27.4, 1.2, PI / 2), tantalum(27.4, 6.6, PI / 2), tantalum(-21.6, 12.6), sot(-43.6, 5.4), sot(-40, 13.4, PI / 2), sot(-36, 13.6, PI / 2), array4(30.6, -20.4, PI / 2), array4(30.6, -15.4, PI / 2), array4(30.6, -10.8, PI / 2),
    at(group(box(3.4, .9, 2.6, steel('#a8a087', .3), 0, 0, 0, .15)), 26.8, T, -17.4, PI / 4),
    // connectors
    boxHeader(-1, -35.4), header(10, -13.1, T, -28.6, { female: true }), header(8, 12.4, T, -28.6, { female: true }), header(8, -6.8, T, 21.5, { female: true }), header(6, 14.7, T, 21.5, { female: true }), header(3, 22.4, T, -4, { rows: 2, ry: PI / 2, pin: 7 }),
    usbB(-44.8, -17), vga(33.6, -18.6), powerIn(-45.4, 18.6),
    // fixing screws and standoffs down to the stand
    holes.map(([x, z]) => group(cyl(2.9, 1.7, steel('#a4a8ae', .24), x, T, z, .7), cyl(1.15, .05, mat.plastic('#2a2c30', .8), x, T + 1.68, z, 0))),
    holes.map(([x, z]) => mesh(new THREE.CylinderGeometry(2.9, 2.9, 5, 6).toNonIndexed(), mat.metal('#d9b35a', .3), x, -2.5, z)));
  return bake(g);
};

// Join everything that shares a plain material: hundreds of parts become a few draw calls.
const bake = g => {
  g.updateMatrixWorld(true); const sets = new Map(), out = group();
  g.traverse(o => { if (!o.isMesh) return; const m = o.material, geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
    if (Array.isArray(m) || m.map) { const k = mesh(geo, m); k.castShadow = o.castShadow; k.receiveShadow = o.receiveShadow; Object.assign(k.userData, o.userData); return out.add(k); }
    for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(n)) geo.deleteAttribute(n); geo.clearGroups();
    const key = [m.type, m.color.getHex(), m.roughness, m.metalness, m.emissive.getHex(), m.emissiveIntensity, m.clearcoat, o.castShadow].join(); sets.has(key) || sets.set(key, { m, cast: o.castShadow, list: [] }); sets.get(key).list.push(geo); });
  for (const { m, cast, list } of sets.values()) { const k = mesh(mergeGeometries(list), m); k.castShadow = cast; out.add(k); }
  return out;
};

// Bent sheet-metal stand: outline of a 2 mm sheet following the points [z, y].
const sheet = (pts, width, material, t = 2, R = 2) => {
  const v = pts.map(p => new THREE.Vector2(...p)), path = new THREE.Path().moveTo(v[0].x, v[0].y);
  for (let i = 1; i < v.length - 1; i++) { const a = v[i].clone().add(v[i - 1].clone().sub(v[i]).setLength(R)), b = v[i].clone().add(v[i + 1].clone().sub(v[i]).setLength(R)); path.lineTo(a.x, a.y); path.quadraticCurveTo(v[i].x, v[i].y, b.x, b.y); }
  path.lineTo(v.at(-1).x, v.at(-1).y); const line = path.getPoints(14).filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > .01), off = s => line.map((p, i) => { const d = (line[i + 1] ?? p).clone().sub(line[i - 1] ?? p).normalize(); return new THREE.Vector2(p.x - d.y * s, p.y + d.x * s); });
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([...off(t / 2), ...off(-t / 2).reverse()]), { depth: width - .6, bevelEnabled: true, bevelSize: .3, bevelThickness: .3, bevelOffset: -.3, bevelSegments: 3 }); g.translate(0, 0, -width / 2 + .3); g.rotateY(-PI / 2); return mesh(g, material); // shape x -> z
};

export default () => {
  const tilt = 17 * PI / 180, b = board(), s = Math.sin(tilt), c = Math.cos(tilt), y0 = 18.6, plate = z => [z * c - 6 * s, y0 - z * s - 6 * c]; // a point on the sheet, 6 mm under the board
  b.rotation.x = tilt; b.position.y = y0;
  const [zb, yb] = plate(-39);
  return at(group(b, sheet([[plate(30)[0], 0], plate(30), [zb, yb], [zb - 6, 0]], 80, mat.metal('#8d9299', .4))), 0, 0, 0, .24);
};
