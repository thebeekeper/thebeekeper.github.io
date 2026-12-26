// ESP32-S3 SD card board. Generic redraw: the routing, labels and placement are made up. `board` and the small parts are shared with driver-interface-node.js.
import { THREE, mat, mesh, group, at, box, cyl, slab, rrect, print, text, pcb, chip, smd, jst, usbC, rng } from '../kit.js';
const Q = Math.PI / 2, T = 1.6;

// ---------- board builder: every part brings its own pads and silkscreen, then random non-crossing tracks fill the free space ----------
export const board = ({ w, d, r = 3, holes, mask = '#0a3a21', pour = '#11552f', edge = '#7f8a55', seed = 3, tracks = 170 }) => {
  const pads = [], silk = [], buses = [], parts = [], S = '#eef1ea';
  const turn = (x, z, ry, u, v) => [x + u * Math.cos(ry) + v * Math.sin(ry), z - u * Math.sin(ry) + v * Math.cos(ry)];
  const B = {
    add: (...o) => { parts.push(...o); return B; },
    pad: (x, z, a, b) => { pads.push(b ? [x, z, a, b] : [x, z, a]); return B; },
    // Pads for a part at x, z turned by ry (quarter turns): list of [u, v, w, d] in the part's own frame.
    land: (x, z, ry, list) => { for (const [u, v, a, b] of list) { const q = Math.abs(Math.sin(ry)) > .5; B.pad(...turn(x, z, ry, u, v), q ? b : a, q ? a : b); } return B; },
    line: (pts, lw = .16) => { silk.push(c => { c.strokeStyle = S; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.stroke(); }); return B; },
    rect: (x, z, a, b, lw) => B.line([[x - a / 2, z - b / 2], [x + a / 2, z - b / 2], [x + a / 2, z + b / 2], [x - a / 2, z + b / 2], [x - a / 2, z - b / 2]], lw),
    dot: (x, z, q = .3) => { silk.push(c => { c.fillStyle = S; c.beginPath(); c.arc(x, z, q, 0, 7); c.fill(); }); return B; },
    label: (s, x, z, size = 1.5, ry = 0) => { silk.push(c => { c.save(); c.translate(x, z); c.rotate(-ry); c.fillStyle = S; c.font = `600 ${size}px Consolas, monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 0, 0); c.restore(); }); return B; },
    bus: (pts, n = 1, pitch = .7, lw = .3) => { for (let k = 0; k < n; k++) buses.push([offset(pts, (k - (n - 1) / 2) * pitch), lw]); return B; },
    // Chip resistor or capacitor, 0805 by default. mark: value printed on top.
    r: (x, z, ry = 0, o = {}) => { if (!o.color && !o.l) parts.push(at(text(o.mark ?? '103', .62, '#d4d7da', 0, 0, 0, { w: 1.2 }), x, T + .57, z, ry)); const l = o.l ?? 2, a = o.w ?? 1.25; B.land(x, z, ry, [[-l * .46, 0, l * .42, a * 1.12], [l * .46, 0, l * .42, a * 1.12]]); parts.push(smd(x, T, z, { ry, ...o })); return B; },
    c: (x, z, ry = 0, o = {}) => B.r(x, z, ry, { color: '#b9976b', h: .95, ...o }),
    // SOT-23 style part with n legs per long side.
    sot: (x, z, ry = 0, n = 3, o = {}) => {
      const a = o.a ?? 2.9, b = o.b ?? 1.6, g = group(box(a, o.h ?? 1.05, b, mat.plastic('#2a2b2f', .6), 0, .1, 0, .12));
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u = (i - (n - 1) / 2) * (a * .7 / Math.max(1, n - 1)); g.add(box(.36, .14, .5, mat.tin(), u, .5, s * (b / 2 + .1), 0), box(.36, .5, .14, mat.tin(), u, .06, s * (b / 2 + .32), 0), box(.36, .14, .42, mat.tin(), u, 0, s * (b / 2 + .5), 0)); B.land(x, z, ry, [[u, s * (b / 2 + .52), .55, .8]]); }
      parts.push(at(g, x, T, z, ry)); return B;
    },
    ic: (x, z, w, d, o) => { B.rect(x, z, w + (o.kind === 'soic' ? 1.4 : 3.4), d + 3.4).dot(x - w / 2 - 1.3, z + d / 2 + 2.2); const n = o.pins, one = (len, off, q) => { for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const p = (i - (n - 1) / 2) * (len * .86 / (n - 1)), a = len * .86 / n * .62; q ? B.pad(x + s * (off + 1.05), z + p, 1.3, a) : B.pad(x + p, z + s * (off + 1.05), a, 1.3); } }; if (o.kind !== 'qfn') { one(w, d / 2); if (o.kind !== 'soic') one(d, w / 2, 1); } parts.push(chip(w, d, o.h ?? 1.4, { ...o, x, y: T, z })); return B; },
    build: () => {
      const cell = new Set(), key = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2), R = rng(seed), hw = w / 2 - 1.4, hd = d / 2 - 1.4, runs = [], vias = [];
      const mark = (x, z, q) => { for (let i = -q; i <= q + .01; i += .4) for (let j = -q; j <= q + .01; j += .4) cell.add(key(x + i, z + j)); };
      for (const [x, z, a, b = 0] of pads) for (let i = -(b ? a / 2 : a) - .3; i <= (b ? a / 2 : a) + .31; i += .4) for (let j = -(b || 2 * a) / 2 - .3; j <= (b || 2 * a) / 2 + .31; j += .4) cell.add(key(x + i, z + j));
      for (const [x, z, q] of holes) mark(x, z, q * 1.75 + .8);
      const sample = (p, f) => { for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); for (let s = 0; s <= L; s += .3) f(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * s / L, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * s / L); } };
      for (const [p] of buses) sample(p, (x, z) => mark(x, z, .4));
      for (let k = 0; k < tracks; k++) {
        let x = (R() * 2 - 1) * hw, z = (R() * 2 - 1) * hd, a = Math.floor(R() * 4) * 2; if (cell.has(key(x, z))) continue;
        const p = [[x, z]]; let stop = false;
        for (let leg = 0; leg < 5 && !stop; leg++) { const L = leg % 2 ? 1 + R() * 4 : 4 + R() * 16, dx = Math.cos(a * Math.PI / 4), dz = Math.sin(a * Math.PI / 4); let s = 0; for (; s < L; s += .3) { const X = x + dx * (s + .6), Z = z + dz * (s + .6); if (Math.abs(X) > hw || Math.abs(Z) > hd || cell.has(key(X, Z))) { stop = true; break; } } x += dx * s; z += dz * s; p.push([x, z]); a += R() < .5 ? 1 : -1; }
        let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (len < 3) continue;
        runs.push([p, R() < .12 ? .7 : .26]); vias.push(p[0], p.at(-1)); sample(p, (x, z) => mark(x, z, .4)); mark(...p[0], .6); mark(...p.at(-1), .6);
      }
      for (let k = 0; k < 260; k++) { const x = (R() * 2 - 1) * hw, z = (R() * 2 - 1) * hd; if (!cell.has(key(x, z))) { vias.push([x, z]); mark(x, z, 1); } }
      const mid = f => c => { c.save(); c.translate(w / 2, d / 2); c.lineCap = c.lineJoin = 'round'; f(c); c.restore(); }, path = (c, p, lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); p.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](...q)); c.stroke(); };
      const copper = mid(c => {
        c.fillStyle = pour; c.beginPath(); c.roundRect(-w / 2 + .5, -d / 2 + .5, w - 1, d - 1, r - .4); c.fill();
        const all = [...buses, ...runs]; for (const [p, lw] of all) path(c, p, lw + .5, mask); for (const [x, z] of vias) { c.fillStyle = mask; c.beginPath(); c.arc(x, z, .58, 0, 7); c.fill(); }
        c.fillStyle = mask; for (const [x, z, a, b] of pads) b ? c.fillRect(x - a / 2 - .2, z - b / 2 - .2, a + .4, b + .4) : (c.beginPath(), c.arc(x, z, a + .25, 0, 7), c.fill());
        const lit = '#' + new THREE.Color(pour).lerp(new THREE.Color('#8fd08a'), .13).getHexString(); for (const [p, lw] of all) path(c, p, lw, lit);
        for (const [x, z] of vias) { c.fillStyle = lit; c.beginPath(); c.arc(x, z, .36, 0, 7); c.fill(); c.fillStyle = '#06200f'; c.beginPath(); c.arc(x, z, .16, 0, 7); c.fill(); }
      });
      const plate = pcb({ w, d, r, holes, pads, mask, copper, silk: mid(c => silk.forEach(f => f(c))) }); plate.material[1].color.set(edge);
      return group(plate, parts);
    },
  };
  return B;
};
// Parallel copy of a polyline at distance o.
const offset = (p, o) => p.map((q, i) => { const n = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; }, a = n(p[Math.max(0, i - 1)], p[Math.max(1, i)]), b = n(p[Math.min(p.length - 2, i)], p[Math.min(p.length - 1, i + 1)]), k = 1 + a[0] * b[0] + a[1] * b[1]; return [q[0] + o * (a[0] + b[0]) / k, q[1] + o * (a[1] + b[1]) / k]; });

// ---------- parts ----------
// USB-C socket with a closed back, opening towards +z.
export const usb = (x, y, z, ry = 0) => { const g = usbC(x, y, z, ry); g.add(box(8.3, 2.7, .3, mat.metal('#cfd2d6', .28), 0, .25, -3.62, .1)); return g; };
export const button = (x, y, z, { w = 4, d = 3.2, cap = '#e4e2da', ry = 0 } = {}) => at(group(box(w, 1.3, d, mat.metal('#c3c7cc', .35), 0, 0, 0, .2), box(w * .5, .7, d * .55, mat.plastic(cap, .5), 0, 1.2, 0, .25)), x, y, z, ry);
export const can = (x, y, z, r = 3.15, h = 5.4) => at(group(box(r * 2.1, .9, r * 2.1, mat.plastic('#26272a', .6), 0, 0, 0, .4), cyl(r, h - .5, mat.metal('#d9dce0', .3), 0, .5, 0, .5), cyl(r * 1.015, .35, mat.metal('#aeb2b8', .4), 0, 1.5, 0, .1),
  print(r * 1.9, r * 1.9, (c, a) => { c.beginPath(); c.arc(a / 2, a / 2, a * .46, Math.PI * .62, Math.PI * 1.38); c.closePath(); c.fillStyle = '#202227'; c.fill(); }, 0, h, 0)), x, y, z);
export const inductor = (x, y, z, s = 5) => at(group(box(s, 2.6, s, mat.plastic('#3a3c41', .7), 0, 0, 0, .5), cyl(s * .36, .12, mat.plastic('#4a4c52', .6), 0, 2.6, 0, .03), text('4R7', s * .24, '#c9ccd1', 0, 2.72, 0)), x, y, z);
// Blue two-way screw terminal, wires enter from +z.
export const terminal = (n, x, y, z, ry = 0, color = '#3a68a4') => {
  const P = 5.08, w = n * P, m = mat.plastic(color, .42), s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, 9); s.lineTo(-w / 2, 9); s.closePath();
  const g = group(); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * P, h = new THREE.Path(); h.moveTo(a - 1.75, 1.2); h.lineTo(a - 1.75, 5.2); h.lineTo(a + 1.75, 5.2); h.lineTo(a + 1.75, 1.2); h.closePath(); s.holes.push(h);
    g.add(box(3.3, 3.8, .3, mat.plastic('#0d0f12', .9), a, 1.3, .2, 0), box(2.9, .5, 3, mat.metal('#cfd3d8', .3), a, 1.5, 1.8, .05), box(2.9, .5, 3, mat.metal('#cfd3d8', .3), a, 4.4, 1.8, .05),
      cyl(2.15, .1, mat.plastic('#1f3f69', .7), a, 9.02, 0, .02), cyl(1.85, .35, mat.metal('#d9dce0', .28), a, 9.05, 0, .15), at(box(3.1, .06, .5, mat.plastic('#3a3d42', .8), 0, 0, 0, 0), a, 9.39, 0, .5)); if (i) g.add(box(.18, 8.9, .06, mat.plastic('#2b558c', .6), a - P / 2, 0, 3.95, 0)); }
  const e = new THREE.ExtrudeGeometry(s, { depth: 7.4, bevelEnabled: true, bevelSize: .25, bevelThickness: .25, bevelOffset: -.25, bevelSegments: 3 }); e.translate(0, 0, -3.7); g.add(mesh(e, m)); g.add(box(w - .4, 1.4, .9, m, 0, .2, 4.1, .2));
  return at(g, x, y, z, ry);
};
// Female socket strip with a plugged-in pin strip on top when `mated`; one moulded block per pin.
export const strip = (n, x, y, z, { ry = 0, mated = false } = {}) => { const P = 2.54, g = group(), b = mat.plastic('#2b2d32', .55), m = mat.plastic('#383b41', .55); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * P; g.add(box(P + .02, 8.5, 2.5, b, a, 0, 0, .16), mated ? box(P - .04, 2.4, 2.4, m, a, 8.6, 0, .42) : box(1, .06, 1, mat.plastic('#050506', 1), a, 8.48, 0, 0)); } return at(g, x, y, z, ry); };
// Cream side-entry connector: the kit's body with latch, slots and solder tabs.
export const plugport = (n, x, y, z, ry = 0, color = '#e6d4a4') => { const w = n * 1.25 + 3, m = mat.plastic(color, .5), g = jst(n, 0, 0, 0, { color }); g.add(box(w * .46, .35, 2.6, m, 0, 3.7, .9, .12), box(w * .3, .2, 1.3, mat.plastic('#6d6248', .9), 0, 3.66, -1.5, 0)); for (const s of [-1, 1]) g.add(box(.5, .12, 2.6, mat.plastic('#8b7e5c', .9), s * w * .37, 3.72, .8, 0), box(.7, 1.6, 1.8, mat.tin(), s * (w / 2 + .1), 0, 1, .06), box(1.3, .2, 1.8, mat.tin(), s * (w / 2 + .5), 0, 1, .04)); return at(g, x, y, z, ry); };
// Hexagonal brass spacer under a mounting hole.
export const spacer = (x, z, h = 5) => { const g = new THREE.CylinderGeometry(2.8, 2.8, h, 6); return group(mesh(g, mat.metal('#cda566', .34), x, -h / 2, z), cyl(1.6, .02, mat.plastic('#171310', .9), x, 0, z, 0)); };
// Right-angle pin header on a board edge, pins towards +z. z is the middle of the plastic strip.
export const angled = (n, x, y, z, ry = 0) => { const P = 2.54, g = group(); for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * P; g.add(box(P - .12, 2.5, 2.5, mat.plastic('#26282c', .6), a, 0, 0, .3), box(.64, .64, 11, mat.gold(), a, .95, 2.4, .12), box(.64, 1.4, .64, mat.gold(), a, 0, -2.8, .12)); } return at(g, x, y, z, ry); };

// microSD socket (14 x 14.8 x 1.9) with the card part of the way in. Opening towards +z, origin in the middle of the socket.
const OUT = 7.6; // how far the card sticks out
const socket = () => {
  const steel = mat.metal('#f1f3f5', .26), s = new THREE.Shape(), hole = (x, z, a, b) => { const h = new THREE.Path(); h.moveTo(x - a / 2, -z - b / 2); h.lineTo(x + a / 2, -z - b / 2); h.lineTo(x + a / 2, -z + b / 2); h.lineTo(x - a / 2, -z + b / 2); h.closePath(); s.holes.push(h); };
  s.moveTo(-7, 7.2); s.lineTo(6.2, 7.2); s.lineTo(7, 6.4); s.lineTo(7, -7.4); s.lineTo(3.6, -7.4); s.lineTo(3, -5.6); s.lineTo(-3, -5.6); s.lineTo(-3.6, -7.4); s.lineTo(-7, -7.4); s.closePath();
  hole(-3.9, -2.2, 1.5, 4.4); hole(0, -2.2, 1.5, 4.4); hole(3.9, -2.2, 1.5, 4.4); hole(-5.7, 3.2, .7, 2.6); hole(5.7, 3.2, .7, 2.6);
  const g = group(slab(s, .22, steel, 0, 1.68, 0, .05), box(.22, 1.8, 14.4, steel, -6.89, 0, .1, .05), box(.22, 1.8, 14.4, steel, 6.89, 0, .1, .05), box(13.5, .5, 14.2, mat.plastic('#1c1d20', .7), 0, 0, 0, .05), box(13.5, 1.6, 1.2, mat.plastic('#1c1d20', .7), 0, 0, -6.7, .1));
  for (const x of [-3.9, 0, 3.9]) g.add(at(box(.9, .14, 3.6, steel, 0, 0, 0, .05), x, 1.5, -2)); // spring tongues in the windows
  for (let i = 0; i < 8; i++) g.add(box(.42, .18, 1.6, mat.gold(), -3.85 + i * 1.1, 0, -8, .04));
  for (const x of [-7.3, 7.3]) for (const z of [-5.6, 5.8]) g.add(box(.9, .2, 1.5, steel, x, 0, z, .05));
  // Card: the contact end is narrower, with the usual step on one side.
  const k = new THREE.Shape(), c = .7; k.moveTo(-5.5 + c, 0); k.lineTo(5.5 - c, 0); k.quadraticCurveTo(5.5, 0, 5.5, c); k.lineTo(5.5, 8.2); k.lineTo(4.7, 9); k.lineTo(4.7, 15 - c); k.lineTo(4, 15); k.lineTo(-5.5 + c, 15); k.quadraticCurveTo(-5.5, 15, -5.5, 15 - c); k.closePath();
  const body = mat.plastic('#33363c', .42), card = group(slab(k, .78, body, 0, 0, 0, .1), box(10.4, .34, 1.3, body, 0, .72, -.95, .16),
    print(10.2, 12.4, (x, w, d) => { x.fillStyle = '#a5663c'; x.beginPath(); x.roundRect(0, 0, w, d, .5); x.fill(); x.fillStyle = '#f3ece2'; x.font = '800 3.4px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SD', w / 2, 9.4); x.fillStyle = 'rgba(40,20,8,.6)'; x.fillRect(0, d - .9, w, .9); }, 0, .78, -8, { scale: 48, rough: .42 }));
  g.add(at(card, 0, .62, 7.4 + OUT)); return g;
};

// ESP32-S3 development module, 63 x 28 mm, USB ports towards +x. Origin: middle of the underside.
const devkit = () => {
  const L = 63, D = 28.2, P = 2.54, pins = [], g = group(), holes = [];
  for (let i = 0; i < 22; i++) for (const z of [-12.7, 12.7]) pins.push([(i - 10.5) * P, z, .85]);
  g.add(pcb({ w: L, d: D, r: 1.2, mask: '#23262c', holes, pads: pins, silk: c => { c.fillStyle = '#d9dcdf'; c.font = '600 1.15px Consolas, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; const n = ['3V3', '3V3', 'RST', '4', '5', '6', '7', '15', '16', '17', '18', '8', '3', '46', '9', '10', '11', '12', '13', '14', '5V', 'GND']; n.forEach((s, i) => { for (const z of [3.6, D - 3.6]) { c.save(); c.translate((i - 10.5) * P + L / 2, z); c.rotate(-Q); c.fillText(s, 0, 0); c.restore(); } }); c.strokeStyle = '#d9dcdf'; c.lineWidth = .16; c.strokeRect(39.2, 8.2, 5.6, 5.6); c.strokeRect(39.2, 16.2, 5.6, 4); } }));
  for (const [x, z] of pins) g.add(cyl(.62, .5, mat.tin(), x, T, z, .3), box(.6, 1.2, .6, mat.gold(), x, T, z, .12));
  // Radio module
  g.children[0].material[1].color.set('#4a4438');
  const m = group(box(25.5, .8, 18, mat.plastic('#25282d', .5), 0, 0, 0, .1), box(17.4, 2.35, 15.9, mat.metal('#f0f2f4', .3), 3.4, .8, 0, .45), text('ESP32-S3', 2.5, '#5d6168', 3.4, 3.16, -2.2, { weight: 700 }),
    print(9, 2.6, (c, w, d) => { c.fillStyle = '#878c93'; for (let i = 0; i < 26; i++) c.fillRect(i * .35, 0, i % 3 ? .12 : .2, d * (i % 7 ? .8 : 1)); }, 1.2, 3.16, 3.6), print(2.6, 2.6, (c, w) => { c.fillStyle = '#878c93'; const r = rng(5); for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) if (r() < .5 || !i || j === 12) c.fillRect(i * .2, j * .2, .2, .2); }, 8.6, 3.16, 3.6),
    print(5.6, 17, (c, w, d) => { c.strokeStyle = '#d59a5f'; c.lineWidth = .55; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(w, 1.6); for (let i = 0; i < 7; i++) { const u = i % 2 ? 3.9 : .8; c.lineTo(u, 1.6 + i * 1.4); c.lineTo(u, 3 + i * 1.4); } c.lineTo(.8, 15.4); c.stroke(); }, -9.6, .8, 0, { rough: .35 }));
  for (let i = 0; i < 14; i++) for (const z of [-8.9, 8.9]) m.add(box(.9, .84, .3, mat.gold(), -5.4 + i * 1.27, 0, z, .05));
  g.add(at(m, -18.9, T, 0));
  g.add(chip(4, 4, .9, { kind: 'qfn', x: 10.5, y: T, z: -3.1 }), box(6.5, 1.6, 3.5, mat.epoxy(), 10.5, T, 4.1, .2), box(3.1, .3, 1.7, mat.tin(), 10.5, T, 6.4, .05), ...[-2.3, 0, 2.3].map(x => box(.8, .3, 1.5, mat.tin(), 10.5 + x, T, 1.7, .05)));
  g.add(button(18.4, T, -8.2, { ry: Q }), button(18.4, T, 8.2, { ry: Q }), box(3.4, 1.5, 3.4, mat.plastic('#eceae2', .5), 17.6, T, 0, .2), cyl(1.25, .12, mat.plastic('#fbf7df', .2), 17.6, T + 1.45, 0, .02));
  g.add(group([-7, -5, -3].map(z => smd(-3.4, T, z, { l: 1.6, w: .8 })), [3, 5, 7].map(z => smd(-3.4, T, z, { l: 1.6, w: .8, color: '#b9976b', h: .8 })), [5.5, 7.5, 9.5, 11.5].map(x => smd(x, T, -8, { l: 1.6, w: .8, ry: Q, color: x % 4 > 2 ? '#b9976b' : '#1a1a1c' })), [6, 8, 13, 15].map(x => smd(x, T, 9, { l: 1.6, w: .8, ry: Q }))));
  g.add(usb(28.6, T, -6.6, Q), usb(28.6, T, 6.6, Q)); return g;
};

export default () => {
  const holes = [[-37.6, -31.6, 1.65], [37.6, -31.6, 1.65], [-37.6, 31.6, 1.65], [37.6, 31.6, 1.65]], B = board({ w: 84, d: 72, holes });
  const Mx = -5, Mz = -13.8, Sx = -4, Sz = 28.4;
  // Module on its two long sockets
  for (const z of [-12.7, 12.7]) { B.add(strip(22, Mx, T, Mz + z, { mated: true })); for (let i = 0; i < 22; i++) B.pad(Mx + (i - 10.5) * 2.54, Mz + z, .85); }
  B.rect(Mx, Mz, 64, 29); B.add(at(devkit(), Mx, T + 11, Mz));
  // microSD socket, ESD parts, pull-ups and the bus back to the module
  B.add(at(socket(), Sx, T, Sz)); for (let i = 0; i < 8; i++) B.pad(Sx - 3.85 + i * 1.1, Sz - 8.3, .62, 1.7);
  for (const x of [-7.4, 7.4]) for (const z of [-5.6, 5.8]) B.pad(Sx + x, Sz + z, 1.5, 2); B.rect(Sx, Sz - .2, 17.6, 15.2); B.label('SD CARD', Sx - 11.2, Sz - .5, 1.7, Q);
  for (const x of [-5, 0, 5]) B.sot(Sx + x, 15.4, 0, 3);
  for (let i = 0; i < 6; i++) { const x = Sx - 6.25 + i * 2.5; B.r(x, 10.6, Q).r(x, 6.2, Q); B.bus([[x, 12.2], [x, 13.4]]).bus([[x, 9], [x, 7.6]]).bus([[x, 4.8], [x, 2.6]]).pad(x, 2.8, .72).label(['CLK', 'CMD', 'D0', 'D1', 'D2', 'D3'][i], x, 8.4, 1); }
  B.label('R1', Sx - 8.6, 10.6, 1.1).label('R7', Sx - 8.6, 6.2, 1.1).c(Sx + 10.4, 16, Q).c(Sx + 10.4, 12, Q);
  // Power corner
  B.add(terminal(2, -26.6, T, 30.6)); B.rect(-26.6, 30.7, 10.8, 8.8); B.label('5V', -29.2, 24.9, 1.6).label('GND', -24, 24.9, 1.6);
  B.add(can(-35, T, 7)); B.rect(-35, 7, 7.6, 7.6).dot(-29.9, 7, .35); B.pad(-38.4, 7, 1.6, 1.4).pad(-31.6, 7, 1.6, 1.4);
  B.add(inductor(-19.2, T, 18.6)); B.pad(-21.6, 18.6, 1.6, 4).pad(-16.8, 18.6, 1.6, 4).rect(-19.2, 18.6, 6.4, 6);
  B.sot(-19.4, 11.4, 0, 3).c(-23.4, 11.4, Q).c(-26, 11.4, Q).r(-23.4, 16, Q).r(-26, 16, Q).c(-30, 13).c(-30, 16.4).r(-36, 15, Q).r(-36, 19, Q);
  ['#22d35e', '#ff9a2e'].forEach((c, i) => { const x = -25.4 + i * 4; B.add(at(group(box(1.25, .35, 2, mat.plastic('#e9e6dc', .6), 0, 0, 0, .05), box(1.1, .5, 1.1, mat.glow(c, 1.6), 0, .3, 0, .15)), x, T, 3.8)); B.pad(x, 2.7, 1.4, .8).pad(x, 4.9, 1.4, .8).r(x + 1.9, 3.8, Q); }); B.label('PWR', -23.4, 7.4, 1.3);
  // Pin header, chips and connectors
  B.add(angled(8, 21, T, 34.2)); for (let i = 0; i < 8; i++) B.pad(21 + (i - 3.5) * 2.54, 31.4, .95); B.rect(21, 32.9, 21.4, 5.6);
  B.ic(16, 20.5, 5, 4, { kind: 'soic', pins: 4, h: 1.5, label: ['CAN'] }).ic(26.4, 20.5, 5, 4, { kind: 'soic', pins: 4, h: 1.5, label: ['ADC'] });
  for (const x of [13, 15.6, 18.2, 22, 24.6, 27.2]) B.r(x, 13.6, Q); for (const x of [16, 26.4]) B.c(x, 26.2);
  B.ic(20.5, 6.6, 6, 6, { kind: 'qfp', pins: 8 });
  ['CAN', 'I2C', 'UART', 'ADC', 'SPI'].forEach((s, i) => { const z = -22 + i * 11; B.add(plugport(4, 39, T, z, Q)); for (const q of [-4.6, 4.6]) B.pad(40, z + q, 2, 1.5); for (let k = 0; k < 4; k++) B.pad(35.6, z + (k - 1.5) * 1.25, 1.8, .6); B.rect(38.6, z, 7, 9).label(s, 33, z, 1.5, Q); if (i < 4) B.r(31, z - 1.6, 0, { l: 1.6, w: .8 }).r(31, z + 1.6, 0, { l: 1.6, w: .8 }); });
  const g = B.build(); for (const [x, z] of holes) g.add(spacer(x, z)); return at(g, 0, 0, 0, .1);
};
