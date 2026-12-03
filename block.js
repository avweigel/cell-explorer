// A real tissue block in 3D: the EM volume as a solid you can cut into, with labeled objects inside.
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { TISSUE_ICONS } from './icons.js';

const $ = (id) => document.getElementById(id);
const OBJ = {
  nucleus: { name: 'Nuclei', color: '#5b7bd5' },
  vessel:  { name: 'Blood channels', color: '#d9455f' },
};
let renderer, scene, camera, controls, box, boxMat, objects = null, points = null, frame, viewH = 200, dirty = true, meta = null, token = 0;
const cut = { x: 1, y: 1, z: 1 };

const VERT = `varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP,1.0); }`;
const FRAG = `precision highp float; precision highp sampler3D;
uniform sampler3D vol; uniform vec3 size; uniform vec3 dir; uniform vec3 bmin; uniform vec3 bmax; varying vec3 vP;
float samp(vec3 p){ vec3 u = vec3(p.x/size.x + 0.5, 0.5 - p.y/size.y, p.z/size.z + 0.5); return texture(vol, clamp(u, 0.004, 0.996)).r; }
void main(){
  vec3 p = vP; float stepLen = max(size.x, max(size.y, size.z)) / 220.0; float v = 0.0; bool hit = false;
  for (int i = 0; i < 220; i++) {
    v = samp(p);
    if (v > 0.03) { hit = true; break; }
    p += dir * stepLen;
    if (any(lessThan(p, bmin - 0.01)) || any(greaterThan(p, bmax + 0.01))) break;
  }
  if (!hit) discard;
  gl_FragColor = vec4(vec3(clamp(pow(v, 0.75) * 1.15, 0.0, 1.0)), 1.0);
}`;

const PVERT = `attribute float r; uniform float pxPerUm; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = max(2.0, 2.0 * r * pxPerUm); }`;
const PFRAG = `precision highp float; void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float d = dot(c,c); if (d > 1.0) discard; vec3 n = vec3(c.x, -c.y, sqrt(1.0 - d)); float l = 0.38 + 0.72 * max(dot(n, normalize(vec3(0.4,0.6,1.0))), 0.0); gl_FragColor = vec4(vec3(0.357,0.482,0.835) * l, 1.0); }`;

function size() {
  const el = $('blockView'), w = el.clientWidth, h = el.clientHeight;
  renderer.setSize(w, h, false);
  const a = w / h;
  camera.left = -viewH * a / 2; camera.right = viewH * a / 2; camera.top = viewH / 2; camera.bottom = -viewH / 2;
  camera.updateProjectionMatrix(); dirty = true;
}

function applyCut() {
  if (!meta) return;
  const [sx, sy, sz] = meta.size_um;
  const kx = Math.max(0.02, cut.x), ky = Math.max(0.02, cut.y), kz = Math.max(0.02, cut.z);
  box.scale.set(sx * kx, sy * ky, sz * kz);
  box.position.set(-sx / 2 + sx * kx / 2, -sy / 2 + sy * ky / 2, -sz / 2 + sz * kz / 2);
  boxMat.uniforms.bmin.value.set(-sx / 2, -sy / 2, -sz / 2); boxMat.uniforms.bmax.value.set(-sx / 2 + sx * kx, -sy / 2 + sy * ky, -sz / 2 + sz * kz);
  dirty = true;
}

function overlay() {
  const hpx = $('blockView').clientHeight, pxPerUm = hpx / (viewH / camera.zoom);
  const pick = [5, 10, 20, 50, 100].find((u) => u * pxPerUm >= 50) || 100;
  $('blockBar').style.width = pick * pxPerUm + 'px'; $('blockBarTxt').textContent = pick + ' µm';
  if (points) points.material.uniforms.pxPerUm.value = pxPerUm * renderer.getPixelRatio();
}

function tick() {
  requestAnimationFrame(tick);
  if (controls.update() || dirty) { camera.getWorldDirection(boxMat.uniforms.dir.value); overlay(); renderer.render(scene, camera); dirty = false; }
}

export function initBlock() {
  const canvas = $('blockGl');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  scene = new THREE.Scene();
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -5000, 5000);
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.enablePan = false; controls.minZoom = 0.5; controls.maxZoom = 10;
  controls.addEventListener('change', () => { dirty = true; });
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222a38, 1.2));
  const key = new THREE.DirectionalLight(0xffffff, 1.4); camera.add(key); key.position.set(0.4, 0.8, 1); scene.add(camera);
  boxMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { vol: { value: null }, size: { value: new THREE.Vector3(1, 1, 1) }, dir: { value: new THREE.Vector3(0, 0, -1) }, bmin: { value: new THREE.Vector3() }, bmax: { value: new THREE.Vector3() } } });
  box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), boxMat); scene.add(box);
  frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: 0x55606f }));
  scene.add(frame);
  new ResizeObserver(size).observe($('blockView'));
  for (const ax of ['x', 'y', 'z']) {
    $('cut' + ax.toUpperCase()).addEventListener('input', (e) => { cut[ax] = e.target.value / 100; applyCut(); });
  }
  $('blockReset').addEventListener('click', () => { setCuts(1, 1, 0.5); home(); });
  tick();
}

function setCuts(x, y, z) {
  cut.x = x; cut.y = y; cut.z = z;
  $('cutX').value = x * 100; $('cutY').value = y * 100; $('cutZ').value = z * 100; applyCut();
}
function home() {
  const [sx, sy, sz] = meta.size_um;
  viewH = Math.hypot(sx, sy, sz) * 1.05; camera.zoom = 1; controls.target.set(0, 0, 0);
  camera.position.set(0.55, 0.45, 0.9).multiplyScalar(1500); camera.lookAt(0, 0, 0); controls.update(); size();
}

async function loadVolume(key, m) {
  const img = new Image(); img.src = `blocks/${key}.jpg`; await img.decode();
  const [X, Y, Z] = m.dims, c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
  const data = new Uint8Array(X * Y * Z);
  for (let z = 0; z < Z; z++) {
    const px = ctx.getImageData((z % m.cols) * X, Math.floor(z / m.cols) * Y, X, Y).data, off = z * X * Y;
    for (let i = 0, n = X * Y; i < n; i++) data[off + i] = px[i * 4];
  }
  const tex = new THREE.Data3DTexture(data, X, Y, Z);
  tex.format = THREE.RedFormat; tex.type = THREE.UnsignedByteType; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
  return tex;
}

export async function showBlock(t) {
  const my = ++token;
  $('blockLoading').hidden = false;
  const m = await fetch(`blocks/${t.key}.json`).then((r) => r.json());
  const tex = await loadVolume(t.key, m);
  if (my !== token) return;
  meta = m;
  if (boxMat.uniforms.vol.value) boxMat.uniforms.vol.value.dispose();
  boxMat.uniforms.vol.value = tex; boxMat.uniforms.size.value.set(...m.size_um);
  frame.scale.set(...m.size_um);
  if (objects) { scene.remove(objects); objects.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); objects = null; }
  if (points) { scene.remove(points); points.geometry.dispose(); points.material.dispose(); points = null; }
  setCuts(1, 1, 1); home();
  $('blockLoading').hidden = true;
  $('blockTitle').textContent = `${t.name}: a block ${Math.round(m.size_um[0])} × ${Math.round(m.size_um[1])} × ${Math.round(m.size_um[2])} µm`;
  $('blockIcon').innerHTML = `<span class="ico">${TISSUE_ICONS[t.key]}</span>`;
  const ul = $('blockLayers'); ul.innerHTML = '';
  let fact = m.note || 'No objects are labeled across this whole block yet, so there is only the image to cut through.';
  if (m.objects && m.objects.length) {
    const gltf = await new Promise((res, rej) => new GLTFLoader().load(`blocks/${t.key}_objects.glb`, res, undefined, rej));
    if (my !== token) return;
    objects = new THREE.Group();
    const ms = []; gltf.scene.traverse((o) => { if (o.isMesh) ms.push(o); });
    for (const o of ms) {
      const k = Object.keys(OBJ).find((n) => o.name.startsWith(n) || o.parent?.name === n); if (!k) continue;
      o.geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(o.geometry, new THREE.MeshStandardMaterial({ color: OBJ[k].color, roughness: 0.7, side: THREE.DoubleSide }));
      mesh.name = k; objects.add(mesh);
      const li = document.createElement('li');
      li.innerHTML = `<label><input type="checkbox" checked> <i style="background:${OBJ[k].color}"></i>${OBJ[k].name}</label>`;
      li.querySelector('input').addEventListener('change', (e) => { mesh.visible = e.target.checked; dirty = true; });
      ul.append(li);
    }
    scene.add(objects);
    if (m.note) fact = m.note;
    const n = m.nuclei;
    if (n && n.count) {
      const round = n.count >= 1000 ? Math.round(n.count / 100) * 100 : Math.round(n.count / 10) * 10;
      const vol = m.size_um[0] * m.size_um[1] * m.size_um[2] * (m.valid_frac || 1);
      fact = `The computer found about ${round.toLocaleString('en-US')} nuclei in this block. That is roughly ${(Math.round(n.count / vol * 1e5) * 10).toLocaleString('en-US')} for every cube of tissue 100 µm on a side (100 µm is about the width of a hair).`;
    }
  }
  if (m.points) {
    const pj = await fetch(`blocks/${t.key}_points.json`).then((r) => r.json());
    if (my !== token) return;
    const n = pj.points.length / 4, pos = new Float32Array(n * 3), rad = new Float32Array(n);
    for (let i = 0; i < n; i++) { pos[i * 3] = pj.points[i * 4]; pos[i * 3 + 1] = pj.points[i * 4 + 1]; pos[i * 3 + 2] = pj.points[i * 4 + 2]; rad[i] = pj.points[i * 4 + 3]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('r', new THREE.BufferAttribute(rad, 1));
    points = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: PVERT, fragmentShader: PFRAG, uniforms: { pxPerUm: { value: 1 } } }));
    points.frustumCulled = false; scene.add(points);
    const li = document.createElement('li');
    li.innerHTML = `<label><input type="checkbox" checked> <i style="background:${OBJ.nucleus.color}"></i>${OBJ.nucleus.name}</label>`;
    li.querySelector('input').addEventListener('change', (e) => { points.visible = e.target.checked; dirty = true; });
    ul.append(li);
    const vol = m.size_um[0] * m.size_um[1] * m.size_um[2] * (m.valid_frac || 1);
    fact = `The computer found roughly ${(Math.round(pj.count / 100) * 100).toLocaleString('en-US')} nuclei in this block, each drawn as a ball. That is about ${(Math.round(pj.count / vol * 1e4) * 100).toLocaleString('en-US')} for every cube of tissue 100 µm on a side (100 µm is about the width of a hair).`;
    dirty = true;
  }
  $('blockFact').textContent = fact;
  // animate a first cut so it is obvious the block is solid data
  const t0 = performance.now();
  (function step(now) { if (my !== token) return; const k = Math.min(1, (now - t0) / 1400); setCuts(1, 1, 1 - 0.5 * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(t0);
}
