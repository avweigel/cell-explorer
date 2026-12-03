import sys, json, numpy as np
from scipy import ndimage
from common import *
import mesh as M
cid=int(sys.argv[1]); key=sys.argv[2]
cell=np.load(f"cache/liver6/c{cid}_cell.npy")
print("cell vox",cell.shape,cell.sum(),flush=True)
masks={}
for o,src in [("mito","mito"),("ld","ld"),("er","er"),("nm","nuc_mem")]:
    masks[o]=np.load(f"cache/liver6/c{cid}_{src}.npy")&cell; print(o,masks[o].sum(),flush=True)
nm=masks.pop("nm")
masks={"ne":ndimage.binary_dilation(nm,iterations=1)&cell,**masks}
touch=bool(cell[0].any() or cell[-1].any() or cell[:,0].any() or cell[:,-1].any() or cell[:,:,0].any() or cell[:,:,-1].any())
M.BUDGET.update(er=90000,mito=60000,ld=20000,ne=12000,cell=14000)
M.build(key,"jrc_mus-liver-6",masks,[64.0,64.0,64.0],cell,dict(name="Liver cell",level="s3",cell_id=cid,not_segmented=["nucleus","golgi","lyso","endo","vesicle"]))

p=f"{M.OUT}/{key}.json"; st=json.load(open(p)); s2=json.load(open(f"cache/liver6/c{cid}_stats_s2.json"))
st["organelles"].pop("ne",None)
for o in ["mito","ld","er"]: st["organelles"][o]=dict(um3=s2[o],pct=s2["pct"][o])
st["cell_um3"]=s2["cell"]; st["level"]="s2 for numbers, s3 for shapes"; json.dump(st,open(p,"w"),indent=1); print(st["organelles"])
