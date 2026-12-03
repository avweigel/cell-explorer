import sys, zarr, numpy as np, json
ds=sys.argv[1]; lv=int(sys.argv[2])
g=zarr.open_group(f"s3://janelia-cosem-datasets/{ds}/{ds}.zarr/recon-1/em", mode="r", storage_options={"anon":True})
k=[x for x in g.group_keys()][0]; a=g[k]
ms=a.attrs["multiscales"][0] if "multiscales" in a.attrs else a.attrs["ome"]["multiscales"][0]
d=ms["datasets"][lv]; arr=np.asarray(a[d["path"]][:])
np.save(f"vol/{ds}_em_s{lv}.npy",arr); json.dump(dict(scale=d["coordinateTransformations"][0]["scale"],shape=list(arr.shape)),open(f"vol/{ds}_em_s{lv}.json","w")); print(ds,arr.shape,arr.dtype,flush=True)
