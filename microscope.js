// Pan-and-zoom EM viewer built on OpenSeadragon (loaded as a global from vendor/).
import { SIZES, LABEL_COLORS, LABEL_NAMES } from './tissues.js';
import { TISSUE_ICONS, ORGANELLE_ICONS, THING_ICONS } from './icons.js';
const SIZE_ICONS = [THING_ICONS.hair, ORGANELLE_ICONS.cell, THING_ICONS.rbc, THING_ICONS.bacterium, ORGANELLE_ICONS.mito, THING_ICONS.virus, ORGANELLE_ICONS.pm];

const $ = (id) => document.getElementById(id);
let viewer = null, info = null, labelItem = null, tissue = null;

function source(key, inf, kind) {
  const ext = kind === 'em' ? 'jpg' : 'png';
  return { width: inf.width, height: inf.height, tileSize: inf.tile, tileOverlap: 0, minLevel: 9, maxLevel: inf.maxLevel,
    getTileUrl: (l, x, y) => `tiles/${key}/${kind}/${l}/${x}_${y}.${ext}` };
}

function fmtLen(um) {
  if (um >= 1) return (um >= 10 ? Math.round(um) : um.toFixed(1)) + ' µm';
  return Math.round(um * 1000) + ' nm';
}
function fmtBig(m) {
  if (m >= 1000) return (m / 1000).toFixed(m >= 10000 ? 0 : 1) + ' km';
  if (m >= 1) return (m >= 10 ? Math.round(m) : m.toFixed(1)) + ' m';
  return Math.round(m * 100) + ' cm';
}

function readout() {
  if (!viewer || !info || !viewer.world.getItemCount()) return;
  const b = viewer.viewport.getBounds(true);                 // in image-width units
  const fovUm = b.width * info.width * info.nm_per_px / 1000;
  const wpx = viewer.container.clientWidth, pxPerUm = wpx / fovUm;
  // scale bar
  const nice = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].find((u) => u * pxPerUm >= 70) || 50;
  $('msBar').style.width = nice * pxPerUm + 'px'; $('msBarTxt').textContent = fmtLen(nice);
  $('msFov').textContent = fmtLen(fovUm);
  // nearest familiar thing
  let best = SIZES[0];
  for (const s of SIZES) if (Math.abs(Math.log(s.um / fovUm)) < Math.abs(Math.log(best.um / fovUm))) best = s;
  const ratio = fovUm / best.um;
  $('msLike').textContent = ratio >= 1.5 ? `about ${Math.round(ratio)} × ${best.name}` : ratio <= 0.67 ? `about 1/${Math.round(1 / ratio)} of ${best.name}` : `about ${best.name}`;
  // how big a mouse would be at this magnification (CSS pixel is about 0.26 mm)
  const mouseM = 80000 * pxPerUm * 0.000264;
  $('msMouse').textContent = fmtBig(mouseM);
  // ruler marker (log scale 0.005 to 200 µm)
  const lo = Math.log10(0.005), hi = Math.log10(200);
  const pos = (Math.log10(Math.min(200, Math.max(0.005, fovUm))) - lo) / (hi - lo);
  $('rulerYou').style.left = (pos * 100) + '%';
}

function buildRuler() {
  const lo = Math.log10(0.005), hi = Math.log10(200), box = $('rulerTicks'); box.innerHTML = '';
  SIZES.forEach((s, i) => {
    const el = document.createElement('div'); el.className = 'tick' + (i % 2 ? ' low' : '');
    el.style.left = ((Math.log10(s.um) - lo) / (hi - lo) * 100) + '%';
    el.innerHTML = `<span class="ico" style="width:30px;height:30px">${SIZE_ICONS[i]}</span><i></i><span>${s.name}<br><b>${fmtLen(s.um)}</b></span>`;
    box.append(el);
  });
}

export function initMicroscope() {
  viewer = OpenSeadragon({
    element: $('osd'), showNavigationControl: false, showNavigator: true, navigatorPosition: 'TOP_RIGHT', navigatorSizeRatio: 0.16,
    maxZoomPixelRatio: 2.5, visibilityRatio: 0.7, minZoomImageRatio: 0.8, animationTime: 0.9, springStiffness: 8,
    gestureSettingsMouse: { clickToZoom: false, dblClickToZoom: true }, gestureSettingsTouch: { pinchRotate: false },
    imageLoaderLimit: 6, timeout: 60000,
  });
  ['animation', 'open', 'resize'].forEach((ev) => viewer.addHandler(ev, readout));
  buildRuler();
  $('msIn').addEventListener('click', () => viewer.viewport.zoomBy(2));
  $('msOut').addEventListener('click', () => viewer.viewport.zoomBy(0.5));
  $('msHome').addEventListener('click', () => viewer.viewport.goHome());
  $('msLabels').addEventListener('change', applyLabels);
  $('msOpacity').addEventListener('input', applyLabels);
}

function applyLabels() {
  if (!labelItem) return;
  labelItem.setOpacity($('msLabels').checked ? $('msOpacity').value / 100 : 0);
}

export async function showTissue(t) {
  tissue = t;
  info = await fetch(`tiles/${t.key}/info.json`).then((r) => r.json());
  labelItem = null;
  viewer.open(source(t.key, info, 'em'));
  viewer.addOnceHandler('open', () => {
    if (info.labels.length) {
      viewer.addTiledImage({ tileSource: source(t.key, info, 'lab'), opacity: 0, success: (e) => { labelItem = e.item; applyLabels(); } });
    }
    readout();
  });
  $('msName').textContent = t.name; $('msBlurb').textContent = t.blurb; $('msIcon').innerHTML = `<span class="ico">${TISSUE_ICONS[t.key]}</span>`;
  $('msSay').textContent = 'Scroll or pinch to zoom, drag to move. Or jump to something below.';
  const has = info.labels.length > 0;
  $('msLabelBox').hidden = !has; $('msNoLabels').hidden = has;
  $('msLegend').innerHTML = info.labels.map((l) => `<li><span class="ico" style="width:22px;height:22px">${ORGANELLE_ICONS[l]}</span>${LABEL_NAMES[l]}</li>`).join('');
  $('msData').innerHTML = `From dataset <a href="https://openorganelle.janelia.org/datasets/${t.dataset}" target="_blank" rel="noopener">${t.dataset}</a>. One slice, ${Math.round(info.width * info.nm_per_px / 1000)} × ${Math.round(info.height * info.nm_per_px / 1000)} µm, shown at ${info.nm_per_px} nm per pixel.`;
  const ul = $('msSpots'); ul.innerHTML = '';
  for (const s of t.spots) {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button';
    const ic = /nucleus/i.test(s.label) ? ORGANELLE_ICONS.nucleus : /mitochondria/i.test(s.label + s.say) ? ORGANELLE_ICONS.mito : /blood|vessel/i.test(s.label) ? THING_ICONS.rbc : /granule/i.test(s.label) ? ORGANELLE_ICONS.vesicle : TISSUE_ICONS[t.key];
    b.innerHTML = `<span class="ico" style="width:24px;height:24px;margin-right:8px">${ic}</span>${s.label}`;
    b.addEventListener('click', () => {
      const ar = viewer.container.clientHeight / viewer.container.clientWidth, a = info.height / info.width;
      const h = s.w * ar;
      viewer.viewport.fitBounds(new OpenSeadragon.Rect(s.x - s.w / 2, s.y * a - h / 2, s.w, h));
      $('msSay').textContent = s.say;
    });
    li.append(b); ul.append(li);
  }
}
