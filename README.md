# Cell explorer (prototype)

**Live page: https://avweigel.github.io/cell-explorer/**

A rough prototype of a student-facing explorer that goes from real tissue down to the organelles in one cell, built to have something concrete to react to. Everything on the page comes from public FIB-SEM data on [OpenOrganelle](https://openorganelle.janelia.org).

![Four views of the page: the organ picker, the microscope, the cut-away block and the cell viewer](docs/preview.jpg)

## Start here

- Open the live page and scroll. It runs in a browser on a laptop or Chromebook, nothing to install.
- This is a prototype for discussion. The wording, the choice of tissues and the questions are all meant to be changed.
- The rest of this README says where each part comes from and what is still rough.

## What is on the page

A scale ladder at the top (mouse, organ, tissue block, cell, organelle) links to the six sections.

1. **Pick an organ.** A mouse illustration and ten organ tiles. The choice carries through sections 2 and 3.
2. **Drive the microscope.** One full-detail EM slice per tissue that you pan and zoom like a map, with a picture ruler of familiar sizes, jump-to buttons, and a label overlay where labels exist.
3. **Cut into the block.** The whole EM volume as a 3D block you turn and cut, with nuclei (and liver blood channels) as 3D objects. An "Open the full data" button loads Neuroglancer in the page, reading the full-resolution volume live from the public bucket.
4. **Open up a cell.** One liver cell and four cultured cells at the same scale. Tap a part to identify it, pull the parts apart, slice through the cell. Sizes are shown as balls next to a red blood cell, and contents as 100-square pictures.
5. **Who touches whom.** A draggable network of organelle contacts for HeLa, macrophage and Jurkat, built from the contact-site labels.
6. **Predict, then reveal.** Three comparison questions.

Illustrations of the mouse, organs, organelles, hair, red blood cell, bacterium and virus are from [Servier Medical Art](https://smart.servier.com/) (CC BY), taken from the [bioicons](https://bioicons.com) collection and stored in `art/`. The ribosome is by jaiganesh (CC0), also from bioicons. The thymus tile is Servier's T lymphocyte, since the set has no thymus, and lysosome, endosome and lipid droplet use Servier's plain vacuole shapes. The 3D models, label overlays and charts take their colors from this artwork.

## Where things come from

All datasets are on the 18 Nov 2026 list of public OpenOrganelle data.

| Part | Datasets | Notes |
| :-- | :-- | :-- |
| Microscope slices | jrc_mus-liver, -kidney, -heart-1, -skel-muscle-1, -pancreas-4, -duodenum-1a, -lung-2a, -hippocampus-1, -thymus-1, -skin-1 | Middle z slice at s1 (16 nm). Labels: liver (nucleus, mitochondria, ER), kidney (nucleus, mitochondria), heart, pancreas, thymus, skin (nucleus). |
| 3D blocks | same ten | EM at 0.5 to 0.8 um per voxel. Nucleus labels meshed at 256 nm. Liver blood channels from `ecs_seg`. |
| Liver cell | jrc_mus-liver-6, cell id 8 | Shapes at 64 nm, numbers at 32 nm. |
| Cultured cells | jrc_hela-2, jrc_macrophage-2, jrc_jurkat-1, jrc_ctl-id8-2 (cell id 3) | About 32 nm. |
| Contact graph | `*_contacts` layers of jrc_hela-2, jrc_macrophage-2, jrc_jurkat-1 | Labeled contact volume per organelle pair at s2 (16 nm), estimated from every third z slab of the whole volume. |
| Neuroglancer | same ten tissues | iframe of neuroglancer-demo.appspot.com pointed at the public zarr EM volumes. |

- Cell volume for the cultured cells: `masks/foreground` minus `ecs_seg`, then one cell picked by connected components after erosion. The liver cell and killer T cell use the dataset's own cell labels.
- Organelle share: labeled voxels inside the cell, divided by the cell volume.
- Nucleus counts: connected components of the nucleus label at 256 nm after one erosion step, ignoring pieces under 4 um3.
- The labels are automated and were not proofread for this page.

## Known rough edges

- Jump-to captions in the microscope were written from looking at the images and need an expert check.
- The hippocampus nucleus labels did not line up with the EM slice, so brain has no overlay.
- Thymus nuclei touch each other in the labels, so they are drawn as balls at the peaks of a distance transform (about 16,200), not as meshes. That count is an estimate.
- jrc_mus-liver-6 cells carry very large lipid droplets and only the nuclear envelope is labeled, not the nucleus.
- ER volume depends on resolution. In the liver cell it reads 3.8% at 64 nm and 7.7% at 32 nm.
- Single-cell masks for the cultured cells are approximate, and several cells are cut by the edge of the imaged block.
- The killer T cell has no nucleus, Golgi or endosome labels in the public data.

## Repo layout

| Path | Contents |
| :-- | :-- |
| `index.html`, `style.css` | The page |
| `main.js`, `tissues.js`, `microscope.js`, `block.js`, `cells.js`, `graph.js` | Page logic, one file per section |
| `icons.js` | References to the illustrations in `art/` |
| `art/` | Servier Medical Art illustrations (CC BY) |
| `tiles/` | Zoomable EM slices and label overlays, one folder per tissue |
| `blocks/` | EM volumes (as image atlases) and 3D objects for the block view |
| `data/` | One `.glb` mesh file and one `.json` stats file per cell |
| `vendor/` | three.js, OpenSeadragon and two open-license fonts (Bricolage Grotesque, Atkinson Hyperlegible), all bundled, no CDN |
| `pipeline/` | Scripts that fetched the data and built everything above |
| `docs/` | Preview image for this README |

Opening `index.html` straight from disk will not load the 3D models. Use the live page, or run `python3 -m http.server` in this folder.

## Credits and reuse

- EM data and segmentations: [OpenOrganelle](https://openorganelle.janelia.org), CC BY 4.0.
- Illustrations: Servier Medical Art, CC BY. Ribosome by jaiganesh, CC0.
- Fonts: SIL Open Font License, license files in `vendor/fonts`.
- The page code has no license yet. That is to be decided with HHMI BioInteractive.
