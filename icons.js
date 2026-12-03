// Original cartoon icons, drawn for this page. All use a 64 x 64 box.
const S = (inner, extra = '') => `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" ${extra}>${inner}</svg>`;

export const ORGANELLE_ICONS = {
  cell: S(`<path d="M32 5c13 0 26 8 26 24 0 17-11 30-27 30S6 48 6 31C6 15 19 5 32 5z" fill="#c9d6e4" stroke="#6f859c" stroke-width="2"/><path d="M32 11c10 0 20 6 20 19 0 13-9 23-21 23S12 44 12 31c0-13 10-20 20-20z" fill="none" stroke="#8da3b9" stroke-width="1.5" stroke-dasharray="3 3"/><circle cx="29" cy="31" r="9" fill="#8da3b9"/>`),
  nucleus: S(`<circle cx="32" cy="32" r="25" fill="#5b7bd5" stroke="#34509e" stroke-width="2"/><circle cx="32" cy="32" r="20" fill="#7f9bea"/><path d="M24 30c2-6 9-8 13-4s3 11-3 12-12-2-10-8z" fill="#34509e"/><circle cx="43" cy="24" r="2.5" fill="#34509e"/><circle cx="22" cy="42" r="2" fill="#34509e"/><g fill="#0e1116"><circle cx="32" cy="7" r="2"/><circle cx="57" cy="32" r="2"/><circle cx="32" cy="57" r="2"/><circle cx="7" cy="32" r="2"/><circle cx="50" cy="14" r="2"/><circle cx="14" cy="50" r="2"/></g>`),
  ne: S(`<circle cx="32" cy="32" r="24" fill="none" stroke="#34509e" stroke-width="2"/><circle cx="32" cy="32" r="18" fill="none" stroke="#7f9bea" stroke-width="2"/><g fill="#0e1116"><circle cx="32" cy="11" r="2.4"/><circle cx="53" cy="32" r="2.4"/><circle cx="32" cy="53" r="2.4"/><circle cx="11" cy="32" r="2.4"/></g>`),
  mito: S(`<g transform="rotate(-28 32 32)"><rect x="5" y="17" width="54" height="30" rx="15" fill="#e4572e" stroke="#9c3113" stroke-width="2"/><path d="M14 40V28q0-4 4-4t4 4v8q0 4 4 4t4-4v-8q0-4 4-4t4 4v8q0 4 4 4t4-4v-8q0-4 4-4" fill="none" stroke="#ffd0c2" stroke-width="2" stroke-linecap="round"/></g>`),
  er: S(`<g fill="none" stroke-linecap="round"><path d="M8 18c10-8 20 6 30-2s14 2 18 0" stroke="#f2c14e" stroke-width="7"/><path d="M8 33c10-8 20 6 30-2s14 2 18 0" stroke="#f2c14e" stroke-width="7"/><path d="M8 48c10-8 20 6 30-2s14 2 18 0" stroke="#f2c14e" stroke-width="7"/></g><g fill="#7a5a09"><circle cx="14" cy="9" r="2"/><circle cx="27" cy="12" r="2"/><circle cx="43" cy="8" r="2"/><circle cx="20" cy="25" r="2"/><circle cx="48" cy="24" r="2"/><circle cx="34" cy="40" r="2"/></g>`),
  golgi: S(`<g fill="none" stroke="#b565d8" stroke-linecap="round"><path d="M8 18q24 12 48 0" stroke-width="6"/><path d="M12 29q20 10 40 0" stroke-width="6"/><path d="M16 39q16 8 32 0" stroke-width="6"/><path d="M21 48q11 6 22 0" stroke-width="6"/></g><g fill="#d9a8ee"><circle cx="54" cy="36" r="3.5"/><circle cx="58" cy="46" r="2.5"/><circle cx="9" cy="38" r="3"/><circle cx="50" cy="54" r="3"/></g>`),
  lyso: S(`<circle cx="32" cy="32" r="23" fill="#f28c38" stroke="#a9540f" stroke-width="2"/><g fill="#7c3b06"><path d="M22 24l6 3-6 3z"/><path d="M40 20l5 4-6 2z"/><path d="M27 40l6-2-1 6z"/><path d="M42 36l5 3-5 3z"/><circle cx="33" cy="29" r="2.2"/><circle cx="21" cy="37" r="2"/></g>`),
  endo: S(`<circle cx="32" cy="32" r="23" fill="#2bb5a6" stroke="#12766b" stroke-width="2"/><g fill="#c9f3ee" stroke="#12766b" stroke-width="1.5"><circle cx="24" cy="26" r="6"/><circle cx="40" cy="28" r="5"/><circle cx="31" cy="42" r="6.5"/><circle cx="44" cy="41" r="3.5"/></g>`),
  ld: S(`<circle cx="32" cy="33" r="24" fill="#8bc34a" stroke="#507a1d" stroke-width="2"/><path d="M19 24c3-7 11-10 17-8" fill="none" stroke="#e3f6c7" stroke-width="5" stroke-linecap="round"/>`),
  vesicle: S(`<g fill="#ff8fb1" stroke="#b9476b" stroke-width="2"><circle cx="21" cy="22" r="11"/><circle cx="44" cy="30" r="8"/><circle cx="27" cy="46" r="7"/></g><g fill="#ffd3e0"><circle cx="18" cy="19" r="3.5"/><circle cx="42" cy="28" r="2.5"/><circle cx="25" cy="44" r="2"/></g>`),
  pm: S(`<path d="M4 26c10-8 18 8 28 0s18 8 28 0" fill="none" stroke="#9fb3c8" stroke-width="6" stroke-linecap="round"/><path d="M4 40c10-8 18 8 28 0s18 8 28 0" fill="none" stroke="#6f859c" stroke-width="6" stroke-linecap="round"/>`),
  mt: S(`<g stroke-linecap="round" fill="none"><path d="M6 50L58 12" stroke="#7fd0ff" stroke-width="6"/><path d="M6 50L58 12" stroke="#1d6d9c" stroke-width="2" stroke-dasharray="1 5"/><path d="M8 20l48 30" stroke="#7fd0ff" stroke-width="5"/><path d="M8 20l48 30" stroke="#1d6d9c" stroke-width="1.6" stroke-dasharray="1 5"/></g>`),
  ribo: S(`<g fill="#c9a37a" stroke="#7b5a35" stroke-width="2"><ellipse cx="20" cy="24" rx="9" ry="7"/><ellipse cx="20" cy="14" rx="6" ry="4.5"/><ellipse cx="43" cy="34" rx="9" ry="7"/><ellipse cx="43" cy="24" rx="6" ry="4.5"/><ellipse cx="26" cy="50" rx="9" ry="7"/><ellipse cx="26" cy="40" rx="6" ry="4.5"/></g>`),
};

// Organ, mouse and size-comparison illustrations are from Servier Medical Art (CC BY), in art/.
export const TISSUE_ICONS = {
  liver: '<img src="art/liver.svg" alt="" draggable="false">',
  kidney: '<img src="art/kidney.svg" alt="" draggable="false">',
  heart: '<img src="art/heart.svg" alt="" draggable="false">',
  muscle: '<img src="art/muscle.svg" alt="" draggable="false">',
  pancreas: '<img src="art/pancreas.svg" alt="" draggable="false">',
  gut: '<img src="art/gut.svg" alt="" draggable="false">',
  lung: '<img src="art/lung.svg" alt="" draggable="false">',
  brain: '<img src="art/brain.svg" alt="" draggable="false">',
  thymus: '<img src="art/thymus.svg" alt="" draggable="false">',
  skin: '<img src="art/skin.svg" alt="" draggable="false">',
};

export const THING_ICONS = {
  mouse: '<img src="art/mouse.svg" alt="" draggable="false">',
  hair: '<img src="art/hair.svg" alt="" draggable="false">',
  rbc: '<img src="art/rbc.svg" alt="" draggable="false">',
  bacterium: '<img src="art/bacterium.svg" alt="" draggable="false">',
  virus: S(`<circle cx="32" cy="32" r="14" fill="#c98be0" stroke="#7a3d92" stroke-width="2"/><g stroke="#7a3d92" stroke-width="2" stroke-linecap="round"><path d="M32 6v9m0 34v9M6 32h9m34 0h9M14 14l6 6m24 24l6 6M50 14l-6 6M20 44l-6 6"/></g>`),
  block: S(`<path d="M32 6l24 12v28L32 58 8 46V18z" fill="#8793a3" stroke="#4d5866" stroke-width="2" stroke-linejoin="round"/><path d="M8 18l24 12 24-12M32 30v28" fill="none" stroke="#4d5866" stroke-width="2" stroke-linejoin="round"/>`),
};

export function iconImg(svg, size = 28, cls = '') {
  return `<span class="ico ${cls}" style="width:${size}px;height:${size}px">${svg}</span>`;
}
