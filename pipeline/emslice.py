# usage: z3/bin/python emslice.py <dataset> <z_frac> <y0_frac> <x0_frac> <size_px> [level]
import sys, zarr, numpy as np, json, time
ds=sys.argv[1]; zf,yf,xf=map(float,sys.argv[2:5]); size=int(sys.argv[5]); lv=int(sys.argv[6]) if len(sys.argv)>6 else 1
g=zarr.open_group(f"s3://janelia-cosem-datasets/{ds}/{ds}.zarr/recon-1/em", mode="r", storage_options={"anon":True})
k=[x for x in g.group_keys()][0]; a=g[k]
ms=a.attrs["multiscales"][0] if "multiscales" in a.attrs else a.attrs["ome"]["multiscales"][0]
d=ms["datasets"][lv]; ct={c["type"]:c for c in d["coordinateTransformations"]}
arr=a[d["path"]]; Z,Y,X=arr.shape
z=int(Z*zf); h=min(size,Y); w=min(size,X); y0=int((Y-h)*yf); x0=int((X-w)*xf)
t=time.time(); sl=np.asarray(arr[z,y0:y0+h,x0:x0+w])
np.save(f"slices/{ds}_em.npy", sl)
meta=dict(ds=ds,level=lv,z=z,y0=y0,x0=x0,h=h,w=w,scale=ct["scale"]["scale"],translation=ct.get("translation",{}).get("translation",[0,0,0]),shape=[Z,Y,X],dtype=str(arr.dtype))
json.dump(meta,open(f"slices/{ds}_em.json","w")); print(meta, round(time.time()-t,1),"s",flush=True)
