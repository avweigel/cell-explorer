import json, numpy as np
from scipy import ndimage
from skimage.feature import peak_local_max
import nuclei
OUT="/home/claude/cell-explorer/blocks"
m,sp=nuclei.get("jrc_mus-thymus-1","n5","labels/nucleus_seg"); print(m.shape,sp,m.mean(),flush=True)
d=ndimage.distance_transform_edt(m).astype(np.float32); print("edt max",d.max(),flush=True)
pk=peak_local_max(d,min_distance=5,threshold_abs=3.0,exclude_border=False); r=d[tuple(pk.T)]*sp
print("peaks",len(pk),"median r um",np.median(r),flush=True)
meta=json.load(open(f"{OUT}/thymus.json")); c=np.array(meta["size_um"])/2
p=pk[:,[2,1,0]]*sp-c; p[:,1]*=-1
arr=np.concatenate([p,r[:,None]],1).round(2)
json.dump(dict(count=int(len(pk)),points=arr.ravel().tolist()),open(f"{OUT}/thymus_points.json","w"),separators=(",",":"))
meta["objects"]=[]; meta["points"]="nucleus"; meta["nuclei"]["count"]=int(len(pk)); meta["nuclei"]["method"]="distance peaks"; meta.pop("note",None)
json.dump(meta,open(f"{OUT}/thymus.json","w")); print("done",flush=True)
