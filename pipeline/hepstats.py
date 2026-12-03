import sys, zarr, numpy as np, json
from scipy import ndimage
from concurrent.futures import ThreadPoolExecutor
cid=int(sys.argv[1])
g=zarr.open_group("s3://janelia-cosem-datasets/jrc_mus-liver-6/jrc_mus-liver-6.zarr/recon-1/labels/inference/segmentations", mode="r", storage_options={"anon":True})
c4=np.load("cache/liver6/cell_s4.npy"); sl4=ndimage.find_objects((c4==cid).astype(np.uint8))[0]
sl=[slice(max(s.start*4-8,0), s.stop*4+8) for s in sl4]
A={o:g[o]["s2"] for o in ["cell","mito","ld","er"]}
Z=A["cell"].shape[0]; z0,z1=sl[0].start,min(sl[0].stop,Z)
def slab(z):
    zs=slice(z,min(z+128,z1)); c=np.asarray(A["cell"][zs,sl[1],sl[2]])==cid
    r={"cell":int(c.sum())}
    for o in ["mito","ld","er"]: r[o]=int(((np.asarray(A[o][zs,sl[1],sl[2]])>0)&c).sum())
    return r
tot={"cell":0,"mito":0,"ld":0,"er":0}
with ThreadPoolExecutor(3) as ex:
    for r in ex.map(slab, range(z0,z1,128)):
        for k in tot: tot[k]+=r[k]
vv=0.032**3
out={k:round(v*vv,1) for k,v in tot.items()}; out["pct"]={k:round(100*tot[k]/tot["cell"],2) for k in ["mito","ld","er"]}
json.dump(out,open(f"cache/liver6/c{cid}_stats_s2.json","w")); print(out)
