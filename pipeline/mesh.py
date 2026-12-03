import sys, os, json, numpy as np, trimesh, fast_simplification
from scipy import ndimage
from skimage.measure import marching_cubes
BUDGET = dict(cell=16000, nucleus=10000, mito=50000, er=80000, golgi=10000, lyso=8000, endo=10000, ld=6000, vesicle=4000)
OUT = "/home/claude/cell-explorer/data"
def _mc(sub, sp, sigma):
    sub = np.pad(sub.astype(np.float32), 2)
    if sigma: sub = ndimage.gaussian_filter(sub, sigma)
    if sub.max() < 0.5 or sub.min() > 0.5: return None
    v, f, _, _ = marching_cubes(sub, 0.5, spacing=sp)
    return v.astype(np.float32), f
def mesh(mask, spacing, faces, sigma=0.8, step=1, slab=96):
    n = int(mask.sum())
    if n < 50: return None
    a0 = np.argwhere(mask.any(axis=(1,2)))[[0,-1],0]; a1 = np.argwhere(mask.any(axis=(0,2)))[[0,-1],0]; a2 = np.argwhere(mask.any(axis=(0,1)))[[0,-1],0]
    lo = [int(a0[0]), int(a1[0]), int(a2[0])]; hi = [int(a0[1])+1, int(a1[1])+1, int(a2[1])+1]
    sp = tuple(float(s)*step for s in spacing)
    V=[]; F=[]; nv=0; ov=4
    for z0 in range(lo[0], hi[0], slab):
        z1 = min(z0+slab, hi[0])
        za = max(z0-ov, 0); zb = min(z1+ov, mask.shape[0])
        sub = mask[za:zb:step, lo[1]:hi[1]:step, lo[2]:hi[2]:step]
        k = int(sub.sum())
        if k == 0: continue
        r = _mc(sub, sp, sigma)
        if r is None: continue
        v, f = r
        v += (np.array([za, lo[1], lo[2]]) - 2*step) * np.array(spacing, dtype=np.float32)
        # keep only faces whose centroid lies in the slab proper (dedupe overlap)
        cz = v[f][:,:,0].mean(1); zlo = z0*spacing[0]; zhi = z1*spacing[0]
        f = f[(cz >= zlo) & (cz < zhi)]
        if len(f) == 0: continue
        used = np.unique(f); remap = np.full(len(v), -1, np.int64); remap[used] = np.arange(len(used)); v = v[used]; f = remap[f]
        tgt = max(200, int(faces * k * (z1-z0) / (zb-za) / n * 1.0))
        if len(f) > tgt:
            v, f = fast_simplification.simplify(v, f.astype(np.int64), target_reduction=1 - tgt/len(f))
        V.append(v); F.append(f + nv); nv += len(v)
    if not V: return None
    return np.concatenate(V).astype(np.float64), np.concatenate(F)
def build(key, ds, masks, spacing_nm, cellmask, meta):
    sp = np.array(spacing_nm)/1000.0
    vox = float(np.prod(sp))
    cellvol = float(cellmask.sum())*vox
    stats = dict(key=key, dataset=ds, cell_um3=round(cellvol,1), voxel_nm=[round(s,2) for s in spacing_nm], organelles={}, **meta)
    scene = trimesh.Scene(); parts = {}
    r = mesh(cellmask, sp, BUDGET["cell"], sigma=1.5, step=2); parts["cell"] = r
    for o, m in masks.items():
        m = np.asarray(m) & cellmask
        vol = float(m.sum())*vox
        stats["organelles"][o] = dict(um3=round(vol,2), pct=round(100*vol/cellvol,2))
        parts[o] = mesh(m, sp, BUDGET[o], step=(2 if o=="nucleus" else 1), sigma=(1.2 if o=="nucleus" else 0.7)); del m
        print(key, o, stats["organelles"][o], flush=True)
    allv = parts["cell"][0]; c = (allv.min(0)+allv.max(0))/2
    ext = (allv.max(0)-allv.min(0))
    stats["touches_volume_edge"] = bool(cellmask[0].any() or cellmask[-1].any() or cellmask[:,0].any() or cellmask[:,-1].any() or cellmask[:,:,0].any() or cellmask[:,:,-1].any())
    stats["extent_um"] = [round(float(e),1) for e in ext[[2,1,0]]]
    for o, r in parts.items():
        if r is None: continue
        v, f = r
        v = (v - c)[:, [2,1,0]].astype(np.float32)   # -> x,y,z with y = thin axis
        v[:,1] *= -1; f = f[:, ::-1]
        scene.add_geometry(trimesh.Trimesh(v, f, process=False), node_name=o, geom_name=o)
    os.makedirs(OUT, exist_ok=True)
    scene.export(f"{OUT}/{key}.glb")
    json.dump(stats, open(f"{OUT}/{key}.json","w"), indent=1)
    print(key, "glb MB", os.path.getsize(f"{OUT}/{key}.glb")/1e6, stats["extent_um"], stats["cell_um3"])
def cosem(key, ds, meta):
    sc = json.load(open(f"cache/{ds}/scale.json"))["scale"]
    cell = np.load(f"cache/{ds}/single.npy")
    masks = {o: np.load(f"cache/{ds}/{o}.npy", mmap_mode="r") for o in ["nucleus","mito","er","golgi","lyso","endo","ld","vesicle"]}
    build(key, ds, masks, sc, cell, meta)
def ctl(key, cid, meta):
    ds = "jrc_ctl-id8-2"
    c = np.load(f"cache/{ds}/cell.npy", mmap_mode="r")
    cm = np.zeros(c.shape, bool)
    for i in range(0, c.shape[0], 200): cm[i:i+200] = c[i:i+200] == cid
    w = np.argwhere(cm.any(axis=(1,2)))[[0,-1],0]; w1 = np.argwhere(cm.any(axis=(0,2)))[[0,-1],0]; w2 = np.argwhere(cm.any(axis=(0,1)))[[0,-1],0]
    sl = (slice(w[0],w[1]+1), slice(w1[0],w1[1]+1), slice(w2[0],w2[1]+1))
    cm = cm[sl].copy()
    masks = {o: np.load(f"cache/{ds}/{o}.npy", mmap_mode="r")[sl].copy() for o in ["mito","er","lyso"]}
    build(key, ds, masks, [32.0,32.0,32.0], cm, meta)
if __name__ == "__main__":
    k = sys.argv[1]
    if k == "hela": cosem("hela", "jrc_hela-2", dict(name="HeLa cell", level="s3"))
    if k == "jurkat": cosem("jurkat", "jrc_jurkat-1", dict(name="Jurkat T cell", level="s3"))
    if k == "macrophage": cosem("macrophage", "jrc_macrophage-2", dict(name="Macrophage", level="s3"))
    if k == "ctl": ctl("killer_t", int(sys.argv[2]), dict(name="Killer T cell", level="s2", not_segmented=["nucleus","golgi","endo","ld","vesicle"]))
