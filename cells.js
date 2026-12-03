import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { OrbitControls } from './vendor/OrbitControls.js';

const ORG = {
  cell:    { name: 'Cell surface',          color: '#9fb3c8', blurb: 'The outer membrane. It controls what gets in and out.' },
  nucleus: { name: 'Nucleus',               color: '#5b7bd5', blurb: 'Holds the DNA.' },
  ne:      { name: 'Nuclear envelope',      color: '#5b7bd5', blurb: 'The double membrane around the nucleus.' },
  mito:    { name: 'Mitochondria',          color: '#e4572e', blurb: 'Convert energy from food into a form the cell can use.' },
  er:      { name: 'Endoplasmic reticulum', color: '#f2c14e', blurb: 'Makes proteins and lipids.' },
  golgi:   { name: 'Golgi',                 color: '#b565d8', blurb: 'Sorts and packages proteins.' },
  lyso:    { name: 'Lysosomes',             color: '#f28c38', blurb: 'Break down and recycle material.' },
  endo:    { name: 'Endosomes',             color: '#2bb5a6', blurb: 'Sort material the cell takes in.' },
  ld:      { name: 'Lipid droplets',        color: '#8bc34a', blurb: 'Store fat.' },
  vesicle: { name: 'Vesicles',              color: '#ff8fb1', blurb: 'Small transport packages.' },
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
const key = new THREE.DirectionalLight(0xffffff, 1.5); camera.add(key); key.position.set(0.4, 0.8, 1); scene.add(camera);

let viewH = 60;            // world units (µm) visible vertically at zoom 1
let mode = 'lineup', current = null, dirty = true, explode = 0;
const groups = {};         // key -> THREE.Group
const stats = {};          // key -> json
const hidden = new Set();  // organelles switched off (kept across cells)

function material(o) {
  if (o === 'cell') return new THREE.MeshStandardMaterial({ color: ORG.cell.color, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9 });
  return new THREE.MeshStandardMaterial({ color: ORG[o].color, roughness: 0.75, metalness: 0.0, side: THREE.DoubleSide });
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
  const gap = 5; let total = -gap;
  for (const c of CELLS) total += stats[c.key].extent_um[0] + gap;
  let x = -total / 2, maxZ = 0;
  for (const c of CELLS) {
    const e = stats[c.key].extent_um, g = groups[c.key];
    g.visible = true; g.position.set(x + e[0] / 2, 0, 0); x += e[0] + gap; maxZ = Math.max(maxZ, e[2]);
  }
  frame(total, maxZ * 0.95);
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
  explode = 0; $('explode').value = 0;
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
  buildToggles();
}

function buildToggles() {
  const s = stats[current], ul = $('toggles'); ul.innerHTML = '';
  const present = new Set(groups[current].children.map((m) => m.name));
  for (const o of ORDER) {
    if (!present.has(o)) continue;
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-pressed', String(!hidden.has(o)));
    const pct = o === 'cell' ? null : s.organelles[o]?.pct;
    const pctTxt = pct == null ? '' : (pct < 0.1 ? '<0.1%' : pct.toFixed(1) + '%');
    b.innerHTML = `<span class="sw" style="background:${ORG[o].color}"></span><span class="nm">${ORG[o].name}<small>${ORG[o].blurb}</small></span><span class="pc">${pctTxt}</span>` +
      (pct == null ? '' : `<span class="bar"><i style="width:${Math.min(100, pct * 2)}%;background:${ORG[o].color}"></i></span>`);
    b.title = pct == null ? '' : `${pctTxt} of this cell's volume`;
    b.addEventListener('click', () => { hidden.has(o) ? hidden.delete(o) : hidden.add(o); b.setAttribute('aria-pressed', String(!hidden.has(o))); applyVisibility(); });
    li.append(b); ul.append(li);
  }
  const li = document.createElement('li'); li.className = 'note';
  li.textContent = 'Percentages are the share of this cell\'s volume. Bars are drawn to 50%.';
  ul.append(li);
}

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
    el.style.top = Math.min(hpx - 30, ((1 - p.y) / 2 * hpx) + e[2] * 0.42 * pxPerUm + 10 + (i % 2) * 26) + 'px';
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
  const list = $('cellList');
  for (const c of CELLS) {
    const s = stats[c.key], li = document.createElement('li');
    li.innerHTML = `<b>${c.short}</b><span>about ${(Math.round(s.cell_um3 / 10) * 10).toLocaleString('en-US')} µm³</span>`;
    li.addEventListener('click', () => show(c.key)); list.append(li);
  }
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
    d.innerHTML = `<h3>${item.q}</h3><div class="opts"></div><div class="res" hidden></div>`;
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
  $('allOn').addEventListener('click', () => { hidden.clear(); applyVisibility(); buildToggles(); });
  $('allOff').addEventListener('click', () => { ORDER.forEach((o) => hidden.add(o)); applyVisibility(); buildToggles(); });
}
export function cellDatasets() { return CELLS.map((c) => ({ name: c.short, dataset: stats[c.key]?.dataset })).filter((x) => x.dataset); }
