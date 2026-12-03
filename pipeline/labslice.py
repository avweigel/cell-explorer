# system python (zarr2). usage: labslice.py <dataset> <name>=<store>:<path> ...   store = n5|zarr
import sys, json, numpy as np
from common import *
ds=sys.argv[1]; meta=json.load(open(f"slices/{ds}_em.json"))
zc=(meta["z"]+0.5)*meta["scale"][0]; y0=meta["y0"]*meta["scale"][1]; x0=meta["x0"]*meta["scale"][2]
H,W=meta["h"],meta["w"]; out={}
for spec in sys.argv[2:]:
    name,rest=spec.split("="); store,path=rest.split(":")
    g=(n5(ds) if store=="n5" else zr(ds))[path]
    levels=[]
    if store=="n5":
        for k in g.array_keys():
            t=g[k].attrs.asdict().get("transform"); 
            if t: levels.append((t["scale"][0],k))
    else:
        for d in dict(g.attrs)["multiscales"][0]["datasets"]: levels.append((d["coordinateTransformations"][0]["scale"][0],d["path"]))
    levels.sort()
    cand=[l for l in levels if l[0]>=meta["scale"][0]-0.01] or levels[-1:]
    sc,k=cand[0]; a=g[k]; f=sc/meta["scale"][0]
    z=min(int(zc/sc),a.shape[0]-1); ya=int(y0/sc); xa=int(x0/sc); hh=int(np.ceil(H/f)); ww=int(np.ceil(W/f))
    sl=load(a.oindex[[z]][...,0:0] ) if False else None
    # threaded 2D read in row bands
    from concurrent.futures import ThreadPoolExecutor
    band=a.chunks[1]; res=np.zeros((min(hh,a.shape[1]-ya),min(ww,a.shape[2]-xa)),bool)
    def rd(i): res[i:i+band]=a[z,ya+i:ya+min(i+band,res.shape[0]),xa:xa+res.shape[1]]>0
    with ThreadPoolExecutor(12) as ex: list(ex.map(rd,range(0,res.shape[0],band)))
    if f>1.01:
        from PIL import Image
        r=int(round(f)); im=Image.fromarray((res*255).astype(np.uint8)).resize((res.shape[1]*r,res.shape[0]*r),Image.BICUBIC); res=np.asarray(im)>127
    full=np.zeros((H,W),bool); full[:min(H,res.shape[0]),:min(W,res.shape[1])]=res[:H,:W]
    out[name]=full; print(ds,name,k,sc,full.mean().round(4),flush=True)
np.savez_compressed(f"slices/{ds}_lab.npz",**out)
