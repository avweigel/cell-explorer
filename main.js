import { TISSUES } from './tissues.js';
import { initMicroscope, showTissue } from './microscope.js';
import { initBlock, showBlock } from './block.js';
import { initCells, cellDatasets } from './cells.js';

const $ = (id) => document.getElementById(id);
let blockReady = false, blockTissue = null, current = null;

function pick(t, scroll) {
  current = t;
  document.querySelectorAll('#tissuePick button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.key === t.key)));
  showTissue(t);
  if (blockReady) { blockTissue = t; showBlock(t); }
  if (scroll) $('scope').scrollIntoView({ behavior: 'smooth' });
}

async function buildPicker() {
  const box = $('tissuePick');
  for (const t of TISSUES) {
    const info = await fetch(`tiles/${t.key}/info.json`).then((r) => r.json());
    const b = document.createElement('button'); b.type = 'button'; b.dataset.key = t.key; b.setAttribute('role', 'tab');
    b.innerHTML = `<img src="tiles/${t.key}/em/${info.maxLevel - 4}/0_0.jpg" alt="" loading="lazy"><span>${t.name}</span>`;
    b.addEventListener('click', () => pick(t, true));
    box.append(b);
  }
}

function whenVisible(el, fn) {
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '300px' });
  io.observe(el);
}

(async function boot() {
  initMicroscope();
  await buildPicker();
  pick(TISSUES[0], false);
  whenVisible($('block'), () => { initBlock(); blockReady = true; blockTissue = current; showBlock(current); });
  whenVisible($('cells'), async () => {
    await initCells();
    $('sources').innerHTML = 'Datasets used. Tissues: ' + TISSUES.map((t) => `<a href="https://openorganelle.janelia.org/datasets/${t.dataset}" target="_blank" rel="noopener">${t.dataset}</a>`).join(', ') +
      '. Cells: ' + cellDatasets().map((c) => `<a href="https://openorganelle.janelia.org/datasets/${c.dataset}" target="_blank" rel="noopener">${c.dataset}</a>`).join(', ') + '.';
  });
})();
