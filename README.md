# Cell explorer (prototype)

**Live page: https://avweigel.github.io/cell-explorer/**

A rough prototype of a student-facing explorer that goes from real tissue down to the organelles in one cell, built to have something concrete to react to. Everything on the page comes from public FIB-SEM data on [OpenOrganelle](https://openorganelle.janelia.org).

## What is on the page

1. **Pick a tissue.** Ten mouse tissues: liver, kidney, heart, skeletal muscle, pancreas, small intestine, lung, brain, thymus, skin.
2. **Drive the microscope.** One full-detail EM slice per tissue (16 nm per pixel) that you pan and zoom like a map. A live readout and ruler compare the view to familiar sizes. Jump-to buttons point at things worth finding. Where labels exist, they can be overlaid.
3. **Cut into the block.** The whole EM volume as a 3D block that you turn and cut with sliders. Nuclei (and blood channels in liver) are shown as 3D objects where they are labeled.
4. **Open up a cell.** One liver cell from tissue next to four cultured cells, at the same scale. Toggle organelles and pull the parts apart.
5. **Predict, then reveal.** Three comparison questions answered by the measured numbers.

## Where things come from

All datasets are on the 18 Nov 2026 list of public OpenOrganelle data.

| Part | Datasets | Notes |
| :-- | :-- | :-- |
| Microscope slices | jrc_mus-liver, -kidney, -heart-1, -skel-muscle-1, -pancreas-4, -duodenum-1a, -lung-2a, -hippocampus-1, -thymus-1, -skin-1 | Middle z slice at s1 (16 nm). Labels: liver (nucleus, mitochondria, ER), kidney (nucleus, mitochondria), heart, pancreas, thymus, skin (nucleus). |
| 3D blocks | same ten | EM at 0.5 to 0.8 um per voxel. Nucleus labels meshed at 256 nm. Liver blood channels from `ecs_seg`. |
| Liver cell | jrc_mus-liver-6, cell id 8 | Shapes at 64 nm, numbers at 32 nm. |
| Cultured cells | jrc_hela-2, jrc_macrophage-2, jrc_jurkat-1, jrc_ctl-id8-2 (cell id 3) | About 32 nm. |

- Cell volume for the cultured cells: `masks/foreground` minus `ecs_seg`, then one cell picked by connected components after erosion. The liver cell and killer T cell use the dataset's own cell labels.
- Organelle share: labeled voxels inside the cell, divided by the cell volume.
- Nucleus counts: connected components of the nucleus label at 256 nm after one erosion step, ignoring pieces under 4 um3.
- The labels are automated and were not proofread for this page.

## Known rough edges

- Jump-to captions in the microscope were written from looking at the images and need an expert check.
- The hippocampus nucleus labels did not line up with the EM slice, so brain has no overlay.
- Thymus nuclei touch each other in the labels, so there is no count for that block.
- jrc_mus-liver-6 cells carry very large lipid droplets and only the nuclear envelope is labeled, not the nucleus.
- ER volume depends on resolution. In the liver cell it reads 3.8% at 64 nm and 7.7% at 32 nm.
- Single-cell masks for the cultured cells are approximate, and several cells are cut by the edge of the imaged block.
- The killer T cell has no nucleus, Golgi or endosome labels in the public data.

## Repo layout

| Path | Contents |
| :-- | :-- |
| `index.html`, `style.css` | The page |
| `main.js`, `tissues.js`, `microscope.js`, `block.js`, `cells.js` | Page logic, one file per section |
| `tiles/` | Zoomable EM slices and label overlays, one folder per tissue |
| `blocks/` | EM volumes (as image atlases) and 3D objects for the block view |
| `data/` | One `.glb` mesh file and one `.json` stats file per cell |
| `vendor/` | three.js and OpenSeadragon (bundled, no CDN) |
| `pipeline/` | Scripts that fetched the data and built everything above |

Opening `index.html` straight from disk will not load the 3D models. Use the live page, or run `python3 -m http.server` in this folder.
