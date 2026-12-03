# Cell explorer (prototype)

**Live page: https://avweigel.github.io/cell-explorer/**

A rough prototype of a student-facing cell explorer, built to have something concrete to react to. Everything on the page comes from public FIB-SEM data on [OpenOrganelle](https://openorganelle.janelia.org).

## What is on the page

1. **Meet the cells.** Four cells at the same scale: HeLa, THP-1 macrophage, killer T cell, Jurkat T cell.
2. **Take one apart.** Pick a cell, switch organelles on and off, and see each organelle's share of the cell volume.
3. **Predict, then reveal.** Three comparison questions answered by the measured numbers.
4. **How we know.** A slider from a raw EM slice to the labeled slice.

## Where the numbers come from

| Cell | Dataset | Labels used | Resolution used |
| :-- | :-- | :-- | :-- |
| HeLa | jrc_hela-2 | `*_seg` (ML predictions, refined) | s3, about 32 x 32 x 42 nm |
| Macrophage | jrc_macrophage-2 | `*_seg` | s3, about 32 x 32 x 27 nm |
| Jurkat T cell | jrc_jurkat-1 | `*_seg` | s3, about 32 x 32 x 28 nm |
| Killer T cell | jrc_ctl-id8-2 | `inference/*_seg`, cell id 3 | s2, 32 nm |

- Cell volume: `masks/foreground` minus `ecs_seg`, then one cell picked by connected components after erosion (HeLa, macrophage, Jurkat). The killer T cell uses the dataset's own `cell_seg`.
- Organelle share: labeled voxels inside that cell mask, divided by the cell volume.
- A spot check on jrc_hela-2 showed the reduced resolution changes mitochondria and ER volume by under 6% relative to full resolution.
- The labels are automated and were not proofread for this page.

## Known rough edges

- Single-cell masks are approximate. HeLa's thin edges are trimmed where it touches neighbors, and the macrophage and killer T cell are cut by the edge of the imaged block.
- The killer T cell has no nucleus, Golgi or endosome labels in the public data.
- ER meshes are heavily simplified to keep the files small (about 3 MB per cell).

## Repo layout

| Path | Contents |
| :-- | :-- |
| `index.html`, `style.css`, `app.js` | The page |
| `data/` | One `.glb` mesh file and one `.json` stats file per cell |
| `img/` | EM slice and label overlay |
| `vendor/` | three.js (bundled, no CDN) |
| `pipeline/` | Scripts that fetched the data and built `data/` |

Opening `index.html` straight from disk will not load the 3D models. Use the live page, or run `python3 -m http.server` in this folder.
