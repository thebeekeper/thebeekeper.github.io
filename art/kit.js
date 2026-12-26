// Shared parts, materials and helpers for the project pictures. Units are millimetres, y is up, +z faces the camera.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE, RoundedBoxGeometry };

// ---------- materials ----------
const std = (color, roughness, metalness, more) => new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...more });
export const mat = {
  plastic: (color = '#1b1c1f', rough = .55, more) => std(color, rough, 0, more),
  gloss: (color = '#0b0c0e', more) => std(color, .18, 0, { clearcoat: 1, clearcoatRoughness: .06, ...more }),
  rubber: (color = '#17181a') => std(color, .92, 0),
  metal: (color = '#c9ccd1', rough = .32) => std(color, rough, 1),
  gold: () => std('#e8b64c', .28, 1),
  tin: () => std('#d5d8dc', .3, 1),
  epoxy: () => std('#1d1e21', .62, 0),            // IC package
  glass: (color = '#0a0d12') => std(color, .05, 0, { clearcoat: 1, clearcoatRoughness: .02, reflectivity: .9 }),
  clear: (color = '#ffffff', opacity = .25) => std(color, .08, 0, { transparent: true, opacity, depthWrite: false }),
  glow: (color, power = 2.2) => new THREE.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: power, roughness: 1 }),
};

// ---------- basic shapes (all return meshes that cast and receive shadows) ----------
export const mesh = (geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
export const group = (...kids) => { const g = new THREE.Group(); for (const k of kids.flat(9)) if (k) g.add(k); return g; };
export const at = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
// Box standing ON y: (x, z) is its centre, y its underside.
export const box = (w, h, d, material, x = 0, y = 0, z = 0, r = Math.min(w, h, d) * .08) => mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), material, x, y + h / 2, z);
// Cylinder standing on y with softened edges.
export const cyl = (r, h, material, x = 0, y = 0, z = 0, bevel = Math.min(r, h) * .08) => {
  const p = [new THREE.Vector2(0, 0)], b = Math.min(bevel, h / 2, r);
  for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i / 5 * Math.PI / 2; p.push(new THREE.Vector2(r - b + Math.cos(a) * b, b + Math.sin(a) * b)); }
  for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; p.push(new THREE.Vector2(r - b + Math.cos(a) * b, h - b + Math.sin(a) * b)); }
  p.push(new THREE.Vector2(0, h));
  return mesh(new THREE.LatheGeometry(p, 72), material, x, y, z);
};
// Flat outline [x, z] with rounded corners, extruded upwards from y. holes: [x, z, radius].
export const rrect = (w, d, r) => { const s = new THREE.Shape(), a = w / 2, b = d / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
export const slab = (shape, h, material, x = 0, y = 0, z = 0, bevel = 0) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 32 });
  g.translate(0, 0, bevel); g.rotateX(-Math.PI / 2); return mesh(g, material, x, y, z); // shape y points away from the camera
};
// Cable or wire through points [[x,y,z], ...].
export const wire = (pts, r, material, segments = 120) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), segments, r, 14), material);

// ---------- printed detail ----------
export const canvasTex = (w, h, paint, scale = 1) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale); const x = c.getContext('2d'); x.scale(scale, scale); paint(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
// Flat printed patch w x d lying on y (rotate the result for walls). paint(ctx, w, h) draws in mm, transparent where unpainted.
export const print = (w, d, paint, x = 0, y = 0, z = 0, { scale = 24, rough = .6, metal = 0 } = {}) => {
  const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
  const m = mesh(g, new THREE.MeshStandardMaterial({ map: canvasTex(w, d, paint, scale), transparent: true, roughness: rough, metalness: metal, polygonOffset: true, polygonOffsetFactor: -2 }), x, y + .02, z); m.castShadow = false; return m;
};
export const text = (s, size, color = '#cfd2d6', x = 0, y = 0, z = 0, { weight = 600, font = 'Arial', w = size * s.length * .75 } = {}) =>
  print(w, size * 1.5, (c, W, H) => { c.fillStyle = color; c.font = `${weight} ${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, W / 2, H / 2); }, x, y, z, { scale: 40 });

// ---------- boards and parts ----------
export const rng = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
// Decorative routing: made up, never a copy of a real layout.
export const fakeTraces = (c, w, d, { seed = 7, n = 26, color = 'rgba(255,255,255,.09)', avoid = [] } = {}) => {
  const r = rng(seed); c.strokeStyle = color; c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    let x = 3 + r() * (w - 6), y = 3 + r() * (d - 6), a = Math.floor(r() * 4) * Math.PI / 2; c.lineWidth = .22 + r() * .25; c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 4; k++) { const L = 3 + r() * Math.min(w, d) * .28; x = Math.min(w - 2, Math.max(2, x + Math.cos(a) * L)); y = Math.min(d - 2, Math.max(2, y + Math.sin(a) * L)); c.lineTo(x, y); a += (r() < .5 ? 1 : -1) * Math.PI / 4; }
    c.stroke(); c.beginPath(); c.arc(x, y, .42, 0, 7); c.fillStyle = color; c.fill();
  }
};
// Circuit board, underside on y. Coordinates in the painters are mm from the back-left corner.
// copper/silk: painters (ctx, w, d). pads: [x, z, w, d] or [x, z, radius] in board coordinates centred on 0,0, drawn in gold.
export const pcb = ({ w, d, r = 2, t = 1.6, mask = '#12603a', holes = [], pads = [], copper, silk, y = 0 }) => {
  const s = rrect(w, d, r); for (const [x, z, q] of holes) { const h = new THREE.Path(); h.absarc(x, -z, q, 0, Math.PI * 2); s.holes.push(h); }
  const px = Math.min(28, 4000 / Math.max(w, d));
  const pad = (c, col) => { c.fillStyle = col; for (const p of pads) p.length === 3 ? (c.beginPath(), c.arc(p[0] + w / 2, p[1] + d / 2, p[2], 0, 7), c.fill()) : c.fillRect(p[0] + w / 2 - p[2] / 2, p[1] + d / 2 - p[3] / 2, p[2], p[3]); for (const [x, z, q] of holes) { c.beginPath(); c.arc(x + w / 2, z + d / 2, q * 1.75, 0, 7); c.fill(); } };
  const map = canvasTex(w, d, c => { c.fillStyle = mask; c.fillRect(0, 0, w, d); copper?.(c, w, d); pad(c, '#e8b64c'); silk?.(c, w, d); }, px);
  const orm = canvasTex(w, d, c => { c.fillStyle = 'rgb(0,96,0)'; c.fillRect(0, 0, w, d); pad(c, 'rgb(0,80,255)'); }, px / 2); orm.colorSpace = THREE.NoColorSpace; // g = roughness, b = metalness
  const top = std('#fff', 1, 1, { map, roughnessMap: orm, metalnessMap: orm, clearcoat: .35, clearcoatRoughness: .25 }), edge = std(new THREE.Color(mask).lerp(new THREE.Color('#c9b98a'), .35), .8, 0);
  const m = slab(s, t, [top, edge], 0, y, 0), uv = m.geometry.attributes.uv, pos = m.geometry.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / w + .5, .5 - pos.getZ(i) / d);
  return m;
};
// IC on y. kind: 'qfp' (gull-wing legs all round), 'soic' (two sides), 'qfn' or 'bga' (no visible legs).
export const chip = (w, d, h = 1.4, { kind = 'qfp', pins = 12, label = [], y = 0, x = 0, z = 0, labelColor = '#a9adb3' } = {}) => {
  const g = group(box(w, h, d, mat.epoxy(), 0, .15, 0, .18)), tin = mat.tin();
  const side = (n, len, ry, off) => { for (let i = 0; i < n; i++) { const p = (i - (n - 1) / 2) * (len * .86 / Math.max(1, n - 1)), pw = Math.min(.4, len * .86 / n * .5), leg = group(box(pw, .16, .75, tin, 0, h * .45, .3, 0), box(pw, h * .5, .16, tin, 0, 0, .68, 0), box(pw, .16, .7, tin, 0, 0, .98, 0)), a = group(leg); leg.position.set(p, 0, off); a.rotation.y = ry; g.add(a); } };
  if (kind === 'qfp') { side(pins, w, 0, d / 2); side(pins, w, Math.PI, d / 2); side(pins, d, Math.PI / 2, w / 2); side(pins, d, -Math.PI / 2, w / 2); }
  if (kind === 'soic') { side(pins, w, 0, d / 2); side(pins, w, Math.PI, d / 2); }
  const dot = cyl(Math.min(w, d) * .05, .02, mat.plastic('#0d0e10', .3), -w / 2 + w * .13, h + .14, d / 2 - d * .13, 0); dot.castShadow = false; g.add(dot);
  label.forEach((s, i) => g.add(text(s, Math.min(d * .15, w * 1.15 / Math.max(...label.map(q => q.length))), labelColor, 0, h + .16, (i - (label.length - 1) / 2) * d * .2)));
  return at(g, x, y, z);
};
// Resistor / capacitor. l is the long side along x.
export const smd = (x, y, z, { l = 2, w = 1.25, h = .55, color = '#1a1a1c', ry = 0 } = {}) => at(group(box(l * .62, h, w, mat.plastic(color, .5), 0, 0, 0, .06), box(l * .2, h * 1.04, w * 1.02, mat.tin(), -l * .4, 0, 0, .08), box(l * .2, h * 1.04, w * 1.02, mat.tin(), l * .4, 0, 0, .08)), x, y, z, ry);
export const cap = (x, y, z, o = {}) => smd(x, y, z, { color: '#b08a5c', h: .9, ...o });
// 2.54 mm header along x. female: black socket strip, otherwise bare gold pins.
export const header = (n, x, y, z, { rows = 1, female = false, ry = 0, pin = 8.5 } = {}) => {
  const P = 2.54, g = group(), h = female ? 8.5 : 2.5; g.add(box(n * P, h, rows * P, mat.plastic('#141517', .6), 0, 0, 0, .25));
  for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++) { const a = (i - (n - 1) / 2) * P, b = (k - (rows - 1) / 2) * P; g.add(female ? box(1, .06, 1, mat.plastic('#030304', 1), a, h - .02, b, 0) : box(.64, pin, .64, mat.gold(), a, 0, b, .12)); }
  return at(g, x, y, z, ry);
};
// JST-style side-entry connector, opening towards +z.
export const jst = (n, x, y, z, { ry = 0, color = '#efe9d6' } = {}) => {
  const w = n * 1.25 + 3, m = mat.plastic(color, .5), g = group(box(w, .8, 5, m, 0, 0, 0, .15), box(w, .7, 5, m, 0, 3.1, 0, .15), box(.9, 3.6, 5, m, -w / 2 + .45, .1, 0, .15), box(.9, 3.6, 5, m, w / 2 - .45, .1, 0, .15), box(w - 1, 3, .8, m, 0, .5, -2, 0));
  for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 1.25; g.add(box(.35, .35, 3.4, mat.tin(), a, 1.8, -.2, 0), box(.45, .2, 1.4, mat.tin(), a, 0, -3, 0)); }
  return at(g, x, y, z, ry);
};
// USB-C receptacle, opening towards +z.
export const usbC = (x, y, z, ry = 0) => {
  const o = rrect(8.9, 3.2, 1.55), i = rrect(8.3, 2.6, 1.28); o.holes.push(new THREE.Path(i.getPoints(24)));
  const s = mesh(new THREE.ExtrudeGeometry(o, { depth: 7.3, bevelEnabled: false, curveSegments: 24 }), mat.metal('#cfd2d6', .28), 0, 1.6, -3.6);
  return at(group(s, box(8.2, 2.5, .5, mat.plastic('#0c0d0f'), 0, .35, -3.2, 0), box(6.6, .7, 5, mat.plastic('#111214'), 0, 1.25, -.6, .1)), x, y, z, ry);
};
export const led = (x, y, z, color, { on = true, w = 1.6, d = .9 } = {}) => at(group(box(w, .3, d, mat.plastic('#e9e6dc', .6), 0, 0, 0, .05), box(w * .55, .45, d * .9, on ? mat.glow(color, 3) : mat.plastic(color, .3), 0, .25, 0, .1)), x, y, z);
export const screw = (x, y, z, r = 2.6) => at(group(cyl(r, 1.5, mat.metal('#d7dade', .25), 0, 0, 0, .5), box(r * 1.3, .1, .55, mat.plastic('#222', .9), 0, 1.45, 0, 0), box(.55, .1, r * 1.3, mat.plastic('#222', .9), 0, 1.45, 0, 0)), x, y, z);
