// Original cartoon icons, drawn for this page. All use a 64 x 64 box.
const S = (inner, extra = '') => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" ${extra}>${inner}</svg>`;

// Organelle illustrations are from Servier Medical Art (CC BY), except the ribosome (CC0, by jaiganesh). All via bioicons.com, in art/.
export const ORGANELLE_ICONS = {
  cell: '<img src="art/cell.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  nucleus: '<img src="art/nucleus.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  mito: '<img src="art/mito.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  er: '<img src="art/er.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  golgi: '<img src="art/golgi.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  lyso: '<img src="art/lyso.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  endo: '<img src="art/endo.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  ld: '<img src="art/ld.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  vesicle: '<img src="art/vesicle.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  pm: '<img src="art/pm.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  mt: '<img src="art/mt.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  ribo: '<img src="art/ribo.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  ne: '<img src="art/nucleus.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  cellfull: '<img src="art/cellfull.svg" alt="" loading="lazy" decoding="async" draggable="false">',
};
export const ORGANELLE_ART = Object.fromEntries(Object.keys(ORGANELLE_ICONS).map((k) => [k, `art/${k === 'ne' ? 'nucleus' : k}.svg`]));

// Organ, mouse and size-comparison illustrations are from Servier Medical Art (CC BY), in art/.
export const TISSUE_ICONS = {
  liver: '<img src="art/liver.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  kidney: '<img src="art/kidney.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  heart: '<img src="art/heart.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  muscle: '<img src="art/muscle.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  pancreas: '<img src="art/pancreas.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  gut: '<img src="art/gut.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  lung: '<img src="art/lung.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  brain: '<img src="art/brain.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  thymus: '<img src="art/thymus.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  skin: '<img src="art/skin.svg" alt="" loading="lazy" decoding="async" draggable="false">',
};

export const THING_ICONS = {
  mouse: '<img src="art/mouse.svg" alt="" draggable="false">',
  hair: '<img src="art/hair.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  rbc: '<img src="art/rbc.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  bacterium: '<img src="art/bacterium.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  virus: '<img src="art/virus.svg" alt="" loading="lazy" decoding="async" draggable="false">',
  block: S(`<path d="M32 6l24 12v28L32 58 8 46V18z" fill="#8793a3" stroke="#4d5866" stroke-width="2" stroke-linejoin="round"/><path d="M8 18l24 12 24-12M32 30v28" fill="none" stroke="#4d5866" stroke-width="2" stroke-linejoin="round"/>`),
};

export function iconImg(svg, size = 28, cls = '') {
  return `<span class="ico ${cls}" style="width:${size}px;height:${size}px">${svg}</span>`;
}
