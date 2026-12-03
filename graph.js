// "Who touches whom": a draggable network of organelle contacts measured in each cell.
import { ORGANELLE_ICONS, ORGANELLE_ART } from './icons.js';

const $ = (id) => document.getElementById(id);
const NODES = {
  er: 'Endoplasmic reticulum', mito: 'Mitochondria', golgi: 'Golgi', endo: 'Endosomes', vesicle: 'Vesicles',
  pm: 'Cell surface', nucleus: 'Nucleus', mt: 'Microtubules', ribo: 'Ribosomes',
};
const SHORT = { er: 'ER', mito: 'Mitochondria', golgi: 'Golgi', endo: 'Endosomes', vesicle: 'Vesicles', pm: 'Cell surface', nucleus: 'Nucleus', mt: 'Microtubules', ribo: 'Ribosomes' };
const CELLS = [['hela', 'HeLa cell'], ['macrophage', 'Macrophage'], ['jurkat', 'Jurkat T cell']];
const SAY = {
  'er|mito': 'Where the ER meets a mitochondrion, it hands over lipids and calcium signals.',
  'er|pm': 'Here the ER sits just under the cell surface, where the two trade lipids and signals.',
  'er|golgi': 'Newly made proteins leave the ER and move on to the Golgi.',
  'er|ribo': 'Ribosomes sitting on the ER build proteins straight into it. This is what makes "rough" ER rough.',
  'golgi|vesicle': 'The Golgi packs its cargo into vesicles for delivery.',
  'endo|er': 'The ER wraps around endosomes while they sort what the cell has taken in.',
};
const MT_SAY = 'Microtubules are the cell\'s tracks. Organelles are carried along them.';
const NARROW = matchMedia('(max-width:760px)').matches;
const W = NARROW ? 470 : 760, H = NARROW ? 600 : 560;
let data = null, cell = 'hela', nodes = [], edges = [], sel = null, raf = 0, alpha = 1, drag = null;

function pairKey(a, b) { return [a, b].sort().join('|'); }

function build() {
  const raw = data[cell], max = Math.max(...Object.values(raw));
  const keys = Object.keys(NODES), old = Object.fromEntries(nodes.map((n) => [n.k, n]));
  nodes = keys.map((k, i) => old[k] || { k, x: W / 2 + (NARROW ? 140 : 200) * Math.cos(i / keys.length * 6.283), y: H / 2 + 180 * Math.sin(i / keys.length * 6.283), vx: 0, vy: 0 });
  const idx = Object.fromEntries(nodes.map((n, i) => [n.k, i]));
  edges = Object.entries(raw).map(([p, v]) => { const [a, b] = p.split('_'); return { a: idx[a], b: idx[b], w: v / max, key: pairKey(a, b) }; })
    .filter((e) => e.a != null && e.b != null && e.w > 0.004);
  alpha = 1; draw(true); if (!raf) raf = requestAnimationFrame(step);
  topList();
}

function step() {
  raf = 0;
  for (const n of nodes) { n.fx = (W / 2 - n.x) * 0.012; n.fy = (H / 2 - n.y) * 0.016; }
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i], b = nodes[j]; let dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + 1; const f = 26000 / d2, d = Math.sqrt(d2);
    a.fx += dx / d * f; a.fy += dy / d * f; b.fx -= dx / d * f; b.fy -= dy / d * f;
  }
  for (const e of edges) {
    const a = nodes[e.a], b = nodes[e.b], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) + 0.01;
    const rest = (NARROW ? 210 : 250) - 130 * Math.sqrt(e.w), f = (d - rest) * (0.004 + 0.03 * e.w);
    a.fx += dx / d * f; a.fy += dy / d * f; b.fx -= dx / d * f; b.fy -= dy / d * f;
  }
  for (const n of nodes) {
    if (drag && drag.n === n) continue;
    n.vx = (n.vx + n.fx * alpha) * 0.82; n.vy = (n.vy + n.fy * alpha) * 0.82;
    n.x = Math.min(W - 44, Math.max(44, n.x + n.vx)); n.y = Math.min(H - 54, Math.max(44, n.y + n.vy));
  }
  alpha = Math.max(0.02, alpha * 0.992); draw(false);
  if (alpha > 0.03 || drag) raf = requestAnimationFrame(step);
}

function draw(rebuild) {
  const svg = $('graphSvg');
  if (rebuild) {
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = '<g id="gE"></g><g id="gN"></g>';
    $('gE').innerHTML = edges.map((e, i) => `<line class="edge" data-i="${i}" stroke-width="${(2 + 20 * Math.sqrt(e.w)).toFixed(1)}"/>`).join('');
    $('gN').innerHTML = nodes.map((n, i) => `<g class="node" data-i="${i}"><circle r="34"/><g class="ic"></g><text y="${NARROW ? 54 : 50}">${SHORT[n.k]}</text></g>`).join('');
    svg.querySelectorAll('.node').forEach((g) => {
      const n = nodes[+g.dataset.i]; g.querySelector('.ic').innerHTML = `<image href="${ORGANELLE_ART[n.k]}" x="-23" y="-23" width="46" height="46" preserveAspectRatio="xMidYMid meet"/>`;
      g.addEventListener('pointerdown', (ev) => { drag = { n, moved: false }; g.setPointerCapture(ev.pointerId); ev.preventDefault(); if (!raf) raf = requestAnimationFrame(step); });
      g.addEventListener('pointermove', (ev) => { if (!drag || drag.n !== n) return; const p = pt(ev); n.x = p.x; n.y = p.y; n.vx = n.vy = 0; drag.moved = true; alpha = Math.max(alpha, 0.3); });
      g.addEventListener('pointerup', () => { const m = drag && drag.moved; drag = null; if (!m) select({ node: n.k }); });
    });
    svg.querySelectorAll('.edge').forEach((l) => l.addEventListener('click', () => select({ edge: edges[+l.dataset.i] })));
    mark();
  }
  svg.querySelectorAll('.edge').forEach((l) => { const e = edges[+l.dataset.i], a = nodes[e.a], b = nodes[e.b]; l.setAttribute('x1', a.x); l.setAttribute('y1', a.y); l.setAttribute('x2', b.x); l.setAttribute('y2', b.y); });
  svg.querySelectorAll('.node').forEach((g) => { const n = nodes[+g.dataset.i]; g.setAttribute('transform', `translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`); });
}
function pt(ev) { const r = $('graphSvg').getBoundingClientRect(); const s = Math.min(r.width / W, r.height / H); return { x: (ev.clientX - r.left - (r.width - W * s) / 2) / s, y: (ev.clientY - r.top - (r.height - H * s) / 2) / s }; }

function mark() {
  const svg = $('graphSvg');
  svg.querySelectorAll('.edge').forEach((l) => {
    const e = edges[+l.dataset.i], on = sel && ((sel.edge && sel.edge.key === e.key) || (sel.node && (nodes[e.a].k === sel.node || nodes[e.b].k === sel.node)));
    l.classList.toggle('on', !!on); l.classList.toggle('dim', !!sel && !on);
  });
  svg.querySelectorAll('.node').forEach((g) => {
    const k = nodes[+g.dataset.i].k;
    const on = sel && ((sel.node === k) || (sel.edge && (nodes[sel.edge.a].k === k || nodes[sel.edge.b].k === k)) || (sel.node && edges.some((e) => (nodes[e.a].k === sel.node && nodes[e.b].k === k) || (nodes[e.b].k === sel.node && nodes[e.a].k === k))));
    g.classList.toggle('on', !!sel && (sel.node === k || (sel.edge && on))); g.classList.toggle('dim', !!sel && !on);
  });
}

function bars(list) {
  return list.map((e) => { const a = nodes[e.a].k, b = nodes[e.b].k; return `<div class="pair"><span class="ico">${ORGANELLE_ICONS[a]}</span><span class="ico">${ORGANELLE_ICONS[b]}</span><div><div>${SHORT[a]} and ${SHORT[b]}</div><div class="b"><i style="width:${Math.max(3, Math.sqrt(e.w) * 100)}%"></i></div></div></div>`; }).join('');
}
function topList() {
  if (sel) return;
  $('graphTitle').textContent = 'The closest neighbors in this cell';
  $('graphSay').textContent = 'Each bubble is a part of the cell. Lines connect parts that the microscope caught sitting right next to each other. Tap a bubble or a line.';
  $('graphTop').innerHTML = bars([...edges].sort((a, b) => b.w - a.w).slice(0, 5));
}
function select(s) {
  const same = sel && ((s.node && sel.node === s.node) || (s.edge && sel.edge && sel.edge.key === s.edge.key));
  sel = same ? null : s; mark();
  if (!sel) { topList(); return; }
  if (sel.node) {
    const mine = edges.filter((e) => nodes[e.a].k === sel.node || nodes[e.b].k === sel.node).sort((a, b) => b.w - a.w);
    $('graphTitle').textContent = NODES[sel.node];
    $('graphSay').textContent = (sel.node === 'mt' ? MT_SAY + ' ' : '') + (mine.length ? 'Its neighbors in this cell, from most touching to least:' : 'No contacts are labeled for this part in this cell.');
    $('graphTop').innerHTML = bars(mine);
  } else {
    const a = nodes[sel.edge.a].k, b = nodes[sel.edge.b].k;
    $('graphTitle').textContent = `${SHORT[a]} and ${SHORT[b]}`;
    $('graphSay').textContent = SAY[sel.edge.key] || ((a === 'mt' || b === 'mt') ? MT_SAY : 'These two were caught sitting right next to each other.');
    $('graphTop').innerHTML = bars([sel.edge]);
  }
}

export async function initGraph() {
  try { data = await fetch('data/contacts.json').then((r) => { if (!r.ok) throw new Error('no contacts'); return r.json(); }); }
  catch (e) { $('touch').hidden = true; return; }
  const have = CELLS.filter(([k]) => data[k] && Object.keys(data[k]).length >= 16);
  if (!have.length) { $('touch').hidden = true; return; }
  cell = have[0][0];
  const box = $('graphChips');
  for (const [k, name] of have) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.dataset.key = k; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(k === cell));
    b.addEventListener('click', () => { cell = k; sel = null; box.querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b))); build(); });
    box.append(b);
  }
  build();
}
