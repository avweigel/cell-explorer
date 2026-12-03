import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { ORGANELLE_ICONS, THING_ICONS } from './icons.js';

const ORG = {
  cell:    { name: 'Cell surface',          color: '#9fb3c8', blurb: 'The outer membrane. It controls what gets in and out.' },
  nucleus: { name: 'Nucleus',               color: '#cf0267', blurb: 'Holds the DNA.' },
  ne:      { name: 'Nuclear envelope',      color: '#d15a92', blurb: 'The double membrane around the nucleus.' },
  mito:    { name: 'Mitochondria',          color: '#fc8356', blurb: 'Convert energy from food into a form the cell can use.' },
  er:      { name: 'Endoplasmic reticulum', color: '#bc576d', blurb: 'Makes proteins and lipids.' },
  golgi:   { name: 'Golgi',                 color: '#6fa3cc', blurb: 'Sorts and packages proteins.' },
  lyso:    { name: 'Lysosomes',             color: '#f6c69a', blurb: 'Break down and recycle material.' },
  endo:    { name: 'Endosomes',             color: '#a0c7d7', blurb: 'Sort material the cell takes in.' },
  ld:      { name: 'Lipid droplets',        color: '#fcda6f', blurb: 'Store fat.' },
  vesicle: { name: 'Vesicles',              color: '#fffa8e', blurb: 'Small transport packages.' },
};
const ORDER = ['cell', 'nucleus', 'ne', 'mito', 'er', 'golgi', 'lyso', 'endo', 'ld', 'vesicle'];

let CELLS = [
  { key: 'hepatocyte', short: 'Liver cell',
    blurb: 'A hepatocyte lifted out of a block of mouse liver. Unlike the others here, it grew inside a real organ, pressed against its neighbors.',
    note: 'This liver sample carries a lot of fat. The large green lipid droplets belong to this sample, not to every liver cell. Only the thin envelope around the nucleus is labeled, so the nucleus shows up as a hollow shell with no percentage. Golgi, lysosomes and endosomes are not labeled.' },
  { key: 'hela', short: 'HeLa cell',
    blurb: 'A human cancer cell line, descended from cells taken from Henrietta Lacks in 1951 and grown in labs ever since. It lies flat on its dish, like a fried egg.',
    note: 'Its thin outer edges were trimmed where they touched neighboring cells.' },
  { key: 'macrophage', short: 'Macrophage',
    blurb: 'A human immune cell (THP-1 line). Macrophages crawl around, then engulf and digest microbes and debris.',
    note: '' },
  { key: 'killer_t', short: 'Killer T cell', quiz: false,
    blurb: 'An immune cell caught in the act of attacking a cancer cell. Killer T cells carry toxic cargo in lysosome-like granules and release it onto their target.',
    note: 'Only mitochondria, ER and lysosomes are labeled in this dataset. The nucleus is there, it is just not labeled yet.' },
  { key: 'jurkat', short: 'Jurkat T cell',
    blurb: 'A human T cell line. T cells are white blood cells. They float freely instead of sticking to a surface, so they stay compact.',
    note: '' },
];

const $ = (id) => document.getElementById(id);
const canvas = $('gl'), viewer = $('viewer');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const scene = new THREE.Scene();
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 2000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.enablePan = false; controls.minZoom = 0.4; controls.maxZoom = 12;
scene.add(new THREE.HemisphereLight(0xffffff, 0x1a2230, 1.15));
renderer.localClippingEnabled = true;
const slicePlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e6);
const key = new THREE.DirectionalLight(0xffffff, 1.5); camera.add(key); key.position.set(0.4, 0.8, 1); scene.add(camera);

let viewH = 60;            // world units (µm) visible vertically at zoom 1
let mode = 'lineup', current = null, dirty = true, explode = 0, picked = null;
const groups = {};         // key -> THREE.Group
const stats = {};          // key -> json
const hidden = new Set();  // organelles switched off (kept across cells)

function material(o) {
  if (o === 'cell') return new THREE.MeshStandardMaterial({ color: ORG.cell.color, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9, clippingPlanes: [slicePlane] });
  return new THREE.MeshStandardMaterial({ color: ORG[o].color, roughness: 0.75, metalness: 0.0, side: THREE.DoubleSide, transparent: true, opacity: 1, clippingPlanes: [slicePlane] });
}

async function loadCell(c, onProgress) {
  const [gltf, js] = await Promise.all([
    new Promise((res, rej) => new GLTFLoader().load(`data/${c.key}.glb`, res, onProgress, rej)),
    fetch(`data/${c.key}.json`).then((r) => r.json()),
  ]);
  const g = new THREE.Group(); g.name = c.key;
  const meshes = [];
  gltf.scene.traverse((m) => { if (m.isMesh) meshes.push(m); });
  for (const m of meshes) {
    const o = ORDER.find((k) => m.name === k || m.parent?.name === k || m.name.startsWith(k));
    if (!o) continue;
    m.geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(m.geometry, material(o));
    mesh.name = o; mesh.renderOrder = o === 'cell' ? 2 : 1;
    g.add(mesh);
  }
  groups[c.key] = g; stats[c.key] = js; scene.add(g);
}

function size() {
  const w = viewer.clientWidth, h = viewer.clientHeight;
  renderer.setSize(w, h, false);
  const a = w / h;
  camera.left = -viewH * a / 2; camera.right = viewH * a / 2; camera.top = viewH / 2; camera.bottom = -viewH / 2;
  camera.updateProjectionMatrix(); dirty = true;
}

function frame(widthUm, heightUm) {
  const a = viewer.clientWidth / viewer.clientHeight;
  viewH = Math.max(heightUm, widthUm / a) * 1.12;
  camera.zoom = 1; controls.target.set(0, 0, 0);
  camera.position.set(0, 0.62, 0.78).multiplyScalar(500);
  camera.lookAt(0, 0, 0); controls.update(); size();
}

function layoutLineup() {
  // one row on wide screens, two rows (big cells behind, small cells in front) on tall ones
  const gap = 5, tall = viewer.clientWidth / viewer.clientHeight < 1.15;
  const rows = tall ? [CELLS.slice(0, 2), CELLS.slice(2)] : [CELLS];
  const info = rows.map((r) => ({ r, w: r.reduce((s, c) => s + stats[c.key].extent_um[0] + gap, -gap), d: Math.max(...r.map((c) => stats[c.key].extent_um[2])) }));
  const depth = info.reduce((s, o) => s + o.d + gap, -gap);
  let z = -depth / 2;
  for (const o of info) {
    let x = -o.w / 2;
    for (const c of o.r) { const e = stats[c.key].extent_um, g = groups[c.key]; g.visible = true; c.above = tall && o === info[0]; g.position.set(x + e[0] / 2, 0, z + o.d / 2); x += e[0] + gap; }
    z += o.d + gap;
  }
  frame(Math.max(...info.map((o) => o.w)), depth * (tall ? 0.8 : 0.95));
}

function applyExplode() {
  if (!current) return;
  const g = groups[current], e = stats[current].extent_um;
  const parts = g.children.filter((m) => m.name !== 'cell' && m.visible);
  const step = e[0] * 0.75 * explode;
  parts.forEach((m, i) => { m.position.x = (i - (parts.length - 1) / 2) * step; });
  g.children.forEach((m) => { if (m.name === 'cell' || !m.visible) m.position.x = 0; });
  const shell = g.children.find((m) => m.name === 'cell'); if (shell) shell.material.opacity = 0.16 * (1 - explode);
  const a = viewer.clientWidth / viewer.clientHeight;
  const w = e[0] + step * Math.max(0, parts.length - 1);
  viewH = Math.max(Math.max(e[2] * 0.95, e[1] * 1.5), w / a) * 1.12; size();
}

function applyVisibility() {
  for (const c of CELLS) for (const m of groups[c.key].children) m.visible = !hidden.has(m.name);
  applyExplode(); dirty = true;
}

function show(keyOrNull) {
  current = keyOrNull; mode = current ? 'cell' : 'lineup';
  document.querySelectorAll('#cellChips button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.key === (current || 'all'))));
  $('panelLineup').hidden = !!current; $('panelCell').hidden = !current;
  explode = 0; $('explode').value = 0; $('slice').value = 100; slicePlane.constant = 1e6; setPicked(null);
  $('cellTools').hidden = !current;
  for (const c of CELLS) for (const m of groups[c.key].children) { m.position.x = 0; if (m.name === 'cell') m.material.opacity = 0.16; }
  if (!current) { layoutLineup(); $('labels').style.display = ''; return; }
  $('labels').style.display = 'none';
  for (const c of CELLS) { groups[c.key].visible = c.key === current; groups[c.key].position.set(0, 0, 0); }
  const s = stats[current], c = CELLS.find((k) => k.key === current), e = s.extent_um;
  frame(e[0], Math.max(e[2] * 0.95, e[1] * 1.5));
  $('cellName').textContent = c.short; $('cellBlurb').textContent = c.blurb;
  $('cellMeta').textContent = `About ${Math.round(e[0])} × ${Math.round(e[2])} µm across and ${Math.round(e[1])} µm tall. Volume about ${(Math.round(s.cell_um3 / 10) * 10).toLocaleString('en-US')} µm³. Dataset ${s.dataset}.`;
  const notes = [c.note];
  if (s.touches_volume_edge) notes.push('Part of this cell reaches the edge of the imaged block, so it is slightly cut off.');
  $('cellNote').textContent = notes.filter(Boolean).join(' ');
  $('cellWaffle').innerHTML = waffle(current); $('cellWaffle').insertAdjacentHTML('afterend', '');
  buildToggles();
}

function squares(key) {
  // how many of 100 squares each organelle gets (largest remainder, so tiny ones still show when they round up)
  const o = stats[key].organelles, list = ORDER.filter((k) => o[k] && o[k].pct != null).map((k) => ({ k, n: Math.round(o[k].pct) }));
  return list.filter((x) => x.n > 0);
}
function waffle(key) {
  const sq = squares(key); let cells = '';
  for (const x of sq) cells += `<i style="background:${ORG[x.k].color}" title="${ORG[x.k].name}"></i>`.repeat(x.n);
  const used = sq.reduce((a, x) => a + x.n, 0);
  cells += '<i title="Everything else"></i>'.repeat(Math.max(0, 100 - used));
  return cells;
}
function waffleLegend(keys) {
  const seen = new Set(); keys.forEach((k) => squares(k).forEach((x) => seen.add(x.k)));
  return ORDER.filter((k) => seen.has(k)).map((k) => `<span><span class="ico">${ORGANELLE_ICONS[k]}</span>${ORG[k].name}</span>`).join('') + '<span><i class="rest"></i>Everything else</span>';
}

function buildToggles() {
  const ul = $('toggles'); ul.innerHTML = '';
  const present = new Set(groups[current].children.map((m) => m.name));
  for (const o of ORDER) {
    if (!present.has(o)) continue;
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-pressed', String(!hidden.has(o)));
    b.innerHTML = `<span class="ico">${ORGANELLE_ICONS[o]}</span><span class="nm">${ORG[o].name}<small>${ORG[o].blurb}</small></span><span class="pc"></span>`;
    b.addEventListener('click', () => { hidden.has(o) ? hidden.delete(o) : hidden.add(o); b.setAttribute('aria-pressed', String(!hidden.has(o))); applyVisibility(); });
    li.append(b); ul.append(li);
  }
  const old = document.querySelector('#panelCell .wlegend'); if (old) old.remove();
  $('cellWaffle').insertAdjacentHTML('afterend', `<div class="wlegend">${waffleLegend([current])}</div>`);
}

/* ---------- tap a part to find out what it is ---------- */
function setPicked(o) {
  picked = o;
  for (const c of CELLS) for (const m of groups[c.key].children) {
    if (m.name === 'cell') continue;
    m.material.opacity = !o || m.name === o ? 1 : 0.08; m.material.depthWrite = !o || m.name === o;
  }
  const box = $('picked');
  if (!o || !current) { box.hidden = true; dirty = true; return; }
  const n = squares(current).find((x) => x.k === o);
  const share = n ? `In this cell it fills about ${n.n} of every 100 squares.` : (stats[current].organelles[o] ? 'In this cell it fills less than 1 of every 100 squares.' : '');
  box.innerHTML = `<span class="ico">${ORGANELLE_ICONS[o]}</span><div><b>${ORG[o].name}</b><span>${ORG[o].blurb} ${share}</span></div><button type="button">Show everything again</button>`;
  box.querySelector('button').addEventListener('click', () => setPicked(null));
  box.hidden = false; dirty = true;
}
const ray = new THREE.Raycaster(); let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  if (mode === 'lineup') {
    for (const c of CELLS) { if (ray.intersectObject(groups[c.key], true).length) { show(c.key); return; } }
    return;
  }
  const hits = ray.intersectObject(groups[current], true).filter((h) => h.object.visible && h.object.name !== 'cell' && h.point.z <= slicePlane.constant + 0.01 && (!picked || h.object.name === picked));
  setPicked(hits.length ? hits[0].object.name : null);
});

function updateOverlay() {
  const hpx = viewer.clientHeight, pxPerUm = hpx / (viewH / camera.zoom);
  const pick = [1, 2, 5, 10, 20, 50].find((u) => u * pxPerUm >= 50) || 50;
  const sb = $('scalebar'); sb.firstElementChild.style.width = pick * pxPerUm + 'px'; sb.lastElementChild.textContent = pick + ' µm';
  if (mode !== 'lineup') return;
  const box = $('labels'); const w = viewer.clientWidth;
  CELLS.forEach((c, i) => {
    let el = box.children[i];
    if (!el) { el = document.createElement('span'); el.textContent = c.short; box.append(el); }
    const p = groups[c.key].position.clone().project(camera);
    const e = stats[c.key].extent_um;
    el.style.left = ((p.x + 1) / 2 * w) + 'px';
    const cy = (1 - p.y) / 2 * hpx;
    el.style.top = (c.above ? Math.max(6, cy - (e[2] * 0.36 + e[1] * 0.4) * pxPerUm - 26) : Math.min(hpx - 30, cy + e[2] * 0.42 * pxPerUm + 10 + (i % 2) * 26)) + 'px';
  });
}

function tick() {
  requestAnimationFrame(tick);
  if (controls.update() || dirty) { renderer.render(scene, camera); updateOverlay(); dirty = false; }
}
controls.addEventListener('change', () => { dirty = true; });
new ResizeObserver(size).observe(viewer);

function buildChips() {
  const box = $('cellChips');
  const mk = (k, label) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.key = k; b.textContent = label; b.setAttribute('role', 'tab'); b.addEventListener('click', () => show(k === 'all' ? null : k)); box.append(b); };
  mk('all', 'All together'); CELLS.forEach((c) => mk(c.key, c.short));
  // balls: each cell as a sphere of the same volume, drawn to scale next to a red blood cell
  const d = CELLS.map((c) => Math.cbrt(6 * stats[c.key].cell_um3 / Math.PI));
  const big = matchMedia('(max-width:760px)').matches, fs = big ? 16 : 8, k = 2.4, gap = big ? 18 : 12; let x = 4; const maxD = Math.max(...d) * k; let svg = '';
  CELLS.forEach((c, i) => {
    const r = d[i] * k / 2; x += r;
    svg += `<g data-key="${c.key}" style="cursor:pointer"><circle cx="${x}" cy="${maxD - r + 4}" r="${r}" fill="#9fb3c8" fill-opacity=".28" stroke="#9fb3c8" stroke-width="1.2"/><text x="${x}" y="${maxD + 8 + fs + (i % 3) * (fs + 2)}" font-size="${fs}" text-anchor="middle">${c.short}</text></g>`;
    x += r + gap;
  });
  const rr = 7 * k / 2; x += rr;
  svg += `<ellipse cx="${x}" cy="${maxD - rr * 0.35 + 4}" rx="${rr}" ry="${rr * 0.35}" fill="#d9455f"/><text x="${x + rr}" y="${maxD + 8 + fs + (big ? 3 : 2) * (fs + 2)}" font-size="${fs}" text-anchor="end">red blood cell</text>`;
  $('balls').innerHTML = `<svg viewBox="0 0 ${Math.max(x + rr + 26, 200)} ${maxD + 16 + (big ? 4 : 3) * (fs + 2)}">${svg}</svg>`;
  $('balls').querySelectorAll('g[data-key]').forEach((g) => g.addEventListener('click', () => show(g.dataset.key)));
  const wf = $('waffles');
  for (const c of CELLS) {
    const f = document.createElement('figure');
    f.innerHTML = `<div class="waffle">${waffle(c.key)}</div><figcaption>${c.short}</figcaption>`;
    f.addEventListener('click', () => show(c.key)); wf.append(f);
  }
  wf.insertAdjacentHTML('afterend', `<div class="wlegend">${waffleLegend(CELLS.map((c) => c.key))}</div>`);
}

/* ---------- Story 3: predict, then reveal ---------- */
const QUIZ = [
  { o: 'nucleus', q: 'In which cell does the nucleus take up the biggest share of the cell?',
    why: 'T cells are small and have very little cytoplasm, so the nucleus fills much of the cell. The nucleus itself is not unusually large.' },
  { o: 'er', q: 'Which cell gives the biggest share of its volume to endoplasmic reticulum?',
    why: 'The ER makes proteins and lipids. Cells differ a lot in how much of it they build.' },
  { o: 'mito', q: 'Which cell gives the biggest share of its volume to mitochondria?',
    why: 'More mitochondria by volume does not mean a cell is using more energy at this moment. It only tells you how much space they take up.' },
];
function buildQuiz() {
  const box = $('quiz');
  const pool = CELLS.filter((c) => c.quiz !== false);
  for (const item of QUIZ) {
    const vals = pool.map((c) => ({ c, v: stats[c.key].organelles[item.o]?.pct })).filter((x) => x.v != null).sort((a, b) => b.v - a.v);
    const qpool = vals.map((x) => x.c);
    const close = (vals[0].v - vals[1].v) / vals[0].v < 0.15;
    const d = document.createElement('div'); d.className = 'q';
    d.innerHTML = `<h3><span class="ico">${ORGANELLE_ICONS[item.o]}</span>${item.q}</h3><div class="opts"></div><div class="res" hidden></div>`;
    const opts = d.querySelector('.opts'), res = d.querySelector('.res');
    for (const c of CELLS.filter((k) => qpool.includes(k))) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'opt'; b.textContent = c.short;
      b.addEventListener('click', () => {
        opts.querySelectorAll('.opt').forEach((x) => { x.disabled = true; if (x.textContent === vals[0].c.short && !close) x.classList.add('right'); });
        b.classList.add('picked');
        const max = vals[0].v;
        const verdict = close
          ? `Too close to call. ${vals[0].c.short} and ${vals[1].c.short} are within a few tenths of a percent, and we only measured one cell of each.`
          : (c.key === vals[0].c.key ? `Your prediction matched: ${vals[0].c.short}.` : `The data says ${vals[0].c.short}.`);
        res.innerHTML = vals.map((x) => `<div class="row"><span>${x.c.short}</span><span class="b"><i style="width:${(x.v / max) * 100}%;background:${ORG[item.o].color}"></i></span><span class="v">${x.v.toFixed(1)}%</span></div>`).join('') +
          `<p class="verdict">${verdict}</p><p class="why">${item.why}</p>`;
        res.hidden = false;
      });
      opts.append(b);
    }
    box.append(d);
  }
}

/* ---------- boot ---------- */
let started = false;
export async function initCells() {
  if (started) return; started = true;
  // keep only cells whose data files exist
  const ok = await Promise.all(CELLS.map((c) => fetch(`data/${c.key}.json`, { method: 'HEAD' }).then((r) => r.ok).catch(() => false)));
  CELLS = CELLS.filter((c, i) => ok[i]);
  const prog = {};
  try {
    await Promise.all(CELLS.map((c) => loadCell(c, (e) => {
      if (e.total) { prog[c.key] = e.loaded / e.total; $('loadPct').textContent = Math.round(100 * Object.values(prog).reduce((a, b) => a + b, 0) / CELLS.length) + '%'; }
    })));
  } catch (err) {
    $('loading').textContent = 'The 3D cells could not be loaded. If you opened this file directly, use the web link instead.';
    console.error(err); return;
  }
  $('loading').remove();
  buildChips(); buildQuiz(); size(); show(null); tick();
  $('resetView').addEventListener('click', () => show(current));
  $('explode').addEventListener('input', (e) => { explode = e.target.value / 100; applyExplode(); });
  $('slice').addEventListener('input', (e) => { if (!current) return; const d = stats[current].extent_um[2]; slicePlane.constant = e.target.value >= 100 ? 1e6 : -d / 2 + d * (e.target.value / 100); dirty = true; });
  $('allOn').addEventListener('click', () => { hidden.clear(); applyVisibility(); buildToggles(); });
  $('allOff').addEventListener('click', () => { ORDER.forEach((o) => hidden.add(o)); applyVisibility(); buildToggles(); });
}
export function cellDatasets() { return CELLS.map((c) => ({ name: c.short, dataset: stats[c.key]?.dataset })).filter((x) => x.dataset); }
