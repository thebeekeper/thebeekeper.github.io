// The one camera, light setup and finish used for every picture. Averages many single-light renders, which gives real soft shadows and shading.
import * as THREE from 'three';
const q = new URLSearchParams(location.search), W = +q.get('w') || 1600, H = W * 5 / 8, N = +q.get('n') || 320;
const { default: build } = await import(`/scenes/${q.get('scene')}.js`);
const r = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
r.setSize(W, H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setClearColor(0, 0);
const scene = new THREE.Scene(), subject = await build(); scene.add(subject); subject.updateMatrixWorld(true);

// Reflections: a dark room with a large softbox on the left, a strip on the right and a soft ceiling.
{ const room = new THREE.Scene(), card = (w, h, i, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(.34, .35, .37), side: 1 })));
  card(26, 20, 7, -22, 18, 12); card(6, 26, 6, 24, 10, -6); card(26, 26, 2.6, 0, 30, 0); card(30, 5, 3.4, 6, 9, 28); card(60, 14, .02, 0, -3, 30);
  scene.environment = new THREE.PMREMGenerator(r).fromScene(room, .015).texture; scene.environmentIntensity = .62; }
subject.traverse(o => { for (const m of [o.material ?? []].flat()) { m.shadowSide = THREE.DoubleSide; if (m.metalness > .5 && !m.metalnessMap) { m.envMap = scene.environment; m.envMapIntensity = 1.35; } } });

// Camera: fixed direction, framed automatically on the subject.
const cam = new THREE.PerspectiveCamera(20, W / H, 1, 1e5), v = new THREE.Vector3(), corners = [];
subject.traverse(o => { if (!o.isMesh || o.userData.noFrame) return; o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; for (let i = 0; i < 8; i++) corners.push(new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld)); });
const bounds = new THREE.Box3().setFromPoints(corners), size = bounds.getSize(new THREE.Vector3()).length(), target = bounds.getCenter(new THREE.Vector3()), dir = new THREE.Vector3(.5, .72, 1).normalize(); let dist = size * 3;
for (let k = 0; k < 24; k++) {
  cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target); cam.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (const c of corners) { v.copy(c).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
  const hh = Math.tan(cam.fov * Math.PI / 360) * dist, e = cam.matrixWorld.elements;
  target.addScaledVector(v.set(e[0], e[1], e[2]), (x0 + x1) / 2 * hh * cam.aspect).addScaledVector(v.set(e[4], e[5], e[6]), ((y0 + y1) / 2 + .02) * hh);
  dist *= Math.max((x1 - x0) / 2 / .84, (y1 - y0) / 2 / .8) ** .8;
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(size * 12, size * 12), new THREE.ShadowMaterial({ opacity: .62 })); ground.rotation.x = -Math.PI / 2; ground.position.y = bounds.min.y + size * .0002; ground.receiveShadow = true; scene.add(ground);
const sun = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -size * .72; sc.right = sc.top = size * .72; sc.near = 1; sc.far = size * 6; sun.shadow.bias = -.0004; sun.shadow.normalBias = size * .0009; bounds.getCenter(sun.target.position); scene.add(sun, sun.target);

// Averaging.
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }), sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const add = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=min(texture2D(t,u),vec4(24.));}', uniforms: { t: { value: rt.texture } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, transparent: true });
const fin = new THREE.ShaderMaterial({ vertexShader: vs, blending: THREE.NoBlending, depthTest: false, uniforms: { t: { value: sum.texture }, k: { value: 1 / N } }, fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float k;
  vec3 f(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);} // filmic curve
  void main(){vec4 c=texture2D(t,u)*k;float a=clamp(c.a,0.,1.);vec3 l=a>.001?c.rgb/a:vec3(0.);l=f(l*.74);l=mix(l*12.92,1.055*pow(l,vec3(1./2.4))-.055,step(.0031308,l));
  float e=smoothstep(0.,.06,u.x)*smoothstep(0.,.06,1.-u.x)*smoothstep(0.,.05,u.y)*smoothstep(0.,.05,1.-u.y);float s=1.-smoothstep(.0,.02,dot(l,vec3(1.)));a*=mix(1.,e*smoothstep(.02,.12,a),s*step(a,.75));gl_FragColor=vec4(l*a,a);}` });
r.setRenderTarget(sum); r.clear(); r.autoClear = false;
const h = (i, b) => { let f = 1, s = 0; while (i) { f /= b; s += f * (i % b); i = Math.floor(i / b); } return s; }, key = new THREE.Vector3(-.75, 1.15, .62).normalize(), t1 = new THREE.Vector3().crossVectors(key, new THREE.Vector3(0, 1, 0)).normalize(), t2 = new THREE.Vector3().crossVectors(key, t1);
for (let i = 1; i <= N; i++) {
  const a = h(i, 3) * Math.PI * 2, b = h(i, 5);
  if (i % 2) { const s = Math.sqrt(b) * .3; v.copy(key).addScaledVector(t1, Math.cos(a) * s).addScaledVector(t2, Math.sin(a) * s).normalize(); sun.intensity = 4.6; sun.color.set('#fff8ef'); } // softbox
  else { const s = Math.sqrt(b * .93); v.set(Math.cos(a) * s, Math.sqrt(1 - s * s), Math.sin(a) * s); sun.intensity = 2.3; sun.color.set('#eef4ff'); } // sky
  sun.position.copy(sun.target.position).addScaledVector(v, size * 3);
  cam.setViewOffset(W, H, h(i, 2) - .5, h(i, 7) - .5, W, H);
  r.setRenderTarget(rt); r.clear(); r.render(scene, cam); quad.material = add; r.setRenderTarget(sum); r.render(qs, qc);
}
quad.material = fin; r.setRenderTarget(null); r.clear(); r.render(qs, qc);
const png = r.domElement.toDataURL('image/png');

// Check sheet: on the site's light and dark tiles, large and at card size.
const c = document.createElement('canvas'); c.width = 1640; c.height = 760; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.fillStyle = '#777'; x.fillRect(0, 0, 1640, 760);
const tile = (X, Y, w, dark) => { const hh = w * .625; x.fillStyle = dark ? '#141518' : '#ffffff'; x.fillRect(X, Y, w, hh); x.fillStyle = dark ? '#2a2c31' : '#d8d7d2'; for (let i = 6; i < w; i += 12) for (let j = 6; j < hh; j += 12) x.fillRect(X + i - .75, Y + j - .75, 1.5, 1.5); x.drawImage(r.domElement, X, Y, w, hh); };
tile(10, 10, 805, false); tile(825, 10, 805, true); tile(10, 530, 340, false); tile(825, 530, 340, true);
window.result = { png, sheet: c.toDataURL('image/png'), triangles: r.info.render.triangles, gpu: (() => { const g = r.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'; })() };
