import sys, zarr, numpy as np, json
from scipy import ndimage
cid=int(sys.argv[1])
g=zarr.open_group("s3://janelia-cosem-datasets/jrc_mus-liver-6/jrc_mus-liver-6.zarr/recon-1/labels/inference/segmentations", mode="r", storage_options={"anon":True})
c4=np.load("cache/liver6/cell_s4.npy"); sl4=ndimage.find_objects((c4==cid).astype(np.uint8))[0]
sl=tuple(slice(max(s.start*2-4,0), s.stop*2+4) for s in sl4)
for o in ["cell","mito","ld","er","nuc_mem"]:
    try:
        a=np.asarray(g[o]["s3"][sl]); np.save(f"cache/liver6/c{cid}_{o}.npy", (a==cid) if o=="cell" else (a>0)); print(o,a.shape,flush=True)
    except Exception as e: print(o,"ERR",repr(e)[:200],flush=True)
