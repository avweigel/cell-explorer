import { TISSUES } from './tissues.js';
import { TISSUE_ICONS, ORGANELLE_ICONS, THING_ICONS } from './icons.js';
import { initMicroscope, showTissue } from './microscope.js';
import { initBlock, showBlock } from './block.js';
import { initCells, cellDatasets } from './cells.js';
import { initGraph } from './graph.js';

const $ = (id) => document.getElementById(id);
let blockReady = false, current = null;

// Where each organ sits on the cartoon mouse (percent of the picture, head on the left).
const SPOT = { brain: [17, 55], thymus: [31, 68], lung: [38, 45], heart: [42, 73], liver: [50, 48], pancreas: [56, 71],
  kidney: [64, 44], gut: [67, 72], muscle: [79, 58], skin: [57, 21] };

function ladder() {
  const t = current || TISSUES[0];
  const steps = [
    { href: '#pick', ico: THING_ICONS.mouse, wide: true, name: 'A mouse', size: 'about 8 cm' },
    { times: 10 },
    { href: '#pick', ico: TISSUE_ICONS[t.key], name: t.name, size: 'about 1 cm' },
    { times: 100 },
    { href: '#block', ico: THING_ICONS.block, name: 'A block of tissue', size: 'about 0.1 mm' },
    { times: 5 },
    { href: '#cells', ico: ORGANELLE_ICONS.cell, name: 'One cell', size: 'about 20 µm' },
    { times: 20 },
    { href: '#cells', ico: ORGANELLE_ICONS.mito, name: 'One organelle', size: 'about 1 µm' },
  ];
  $('ladder').innerHTML = steps.map((s) => s.times
    ? `<div class="step"><span>${s.times}× smaller</span></div>`
    : `<a href="${s.href}"><span class="ico ${s.wide ? 'wide' : ''}">${s.ico}</span><b>${s.name}</b><small>${s.size}</small></a>`).join('');
}

function pick(t, scroll) {
  current = t;
  document.querySelectorAll('#tissuePick button, #mouseMap button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.key === t.key)));
  showTissue(t); ladder(); resetNg();
  if (blockReady) showBlock(t);
  if (scroll) $('scope').scrollIntoView({ behavior: 'smooth' });
}

function buildPicker() {
  const map = $('mouseMap'); map.innerHTML = THING_ICONS.mouse;
  const box = $('tissuePick');
  for (const t of TISSUES) {
    const m = document.createElement('button'); m.type = 'button'; m.dataset.key = t.key; m.setAttribute('aria-label', t.name);
    m.style.left = SPOT[t.key][0] + '%'; m.style.top = SPOT[t.key][1] + '%';
    m.innerHTML = TISSUE_ICONS[t.key] + `<span>${t.name}</span>`;
    m.addEventListener('click', () => pick(t, true)); map.append(m);
    const b = document.createElement('button'); b.type = 'button'; b.dataset.key = t.key; b.setAttribute('role', 'tab');
    b.innerHTML = `<span class="ico">${TISSUE_ICONS[t.key]}</span><span class="nm">${t.name}</span>`;
    b.addEventListener('click', () => pick(t, true)); box.append(b);
  }
}

/* ---------- Neuroglancer (loaded only when asked for) ---------- */
const NG_RANGE = { liver: [32, 186], kidney: [44, 191], heart: [76, 206], muscle: [44, 216], pancreas: [51, 190], gut: [35102, 36319], lung: [32776, 34381], brain: [60, 182], thymus: [97, 197], skin: [50, 190] };
function ngUrl(t) {
  const state = {
    dimensions: { x: [8e-9, 'm'], y: [8e-9, 'm'], z: [8e-9, 'm'] },
    layers: [{ type: 'image', source: `zarr://s3://janelia-cosem-datasets/${t.dataset}/${t.dataset}.zarr/recon-1/em/${t.em || 'fibsem-uint8'}`, name: t.name,
      shaderControls: { normalized: { range: NG_RANGE[t.key] } } }],
    layout: 'xy', crossSectionScale: 8, showAxisLines: false, showDefaultAnnotations: false, showSlices: false, selectedLayer: { visible: false },
  };
  return 'https://neuroglancer-demo.appspot.com/#!' + encodeURIComponent(JSON.stringify(state));
}
function resetNg() {
  const w = $('ngWrap'); const f = w.querySelector('iframe'); if (f) f.remove(); w.classList.remove('loading'); w.hidden = true;
  $('ngStart').hidden = false; $('ngIcon').innerHTML = TISSUE_ICONS[current.key];
  $('ngOpen').textContent = `Open the full ${current.name.toLowerCase()} data`;
}
function openNg() {
  $('ngStart').hidden = true;
  const f = document.createElement('iframe'); f.src = ngUrl(current); f.title = `Neuroglancer view of ${current.name}`; f.allow = 'fullscreen';
  const w = $('ngWrap'); w.hidden = false; w.classList.add('loading'); w.append(f);
  f.addEventListener('load', () => setTimeout(() => w.classList.remove('loading'), 9000));
}

function whenVisible(el, fn) {
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '300px' });
  io.observe(el);
}

(function boot() {
  initMicroscope();
  buildPicker();
  $('ngOpen').addEventListener('click', openNg);
  pick(TISSUES[0], false);
  whenVisible($('block'), () => { initBlock(); blockReady = true; showBlock(current); });
  whenVisible($('cells'), async () => {
    await initCells();
    $('sources').innerHTML = 'Datasets used. Tissues: ' + TISSUES.map((t) => `<a href="https://openorganelle.janelia.org/datasets/${t.dataset}" target="_blank" rel="noopener">${t.dataset}</a>`).join(', ') +
      '. Cells: ' + cellDatasets().map((c) => `<a href="https://openorganelle.janelia.org/datasets/${c.dataset}" target="_blank" rel="noopener">${c.dataset}</a>`).join(', ') + '.';
  });
  whenVisible($('touch'), initGraph);
})();
