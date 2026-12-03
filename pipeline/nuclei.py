import sys, json, numpy as np, trimesh, os
from scipy import ndimage
from common import *
from mesh import mesh
OUT="/home/claude/cell-explorer/blocks"
def get(ds,store,path,target=256.0):
    g=(n5(ds) if store=="n5" else zr(ds))[path]; levels=[]
    if store=="n5":
        for k in g.array_keys():
            t=g[k].attrs.asdict().get("transform")
            if t: levels.append((t["scale"][0],k))
    else:
        for d in dict(g.attrs)["multiscales"][0]["datasets"]: levels.append((d["coordinateTransformations"][0]["scale"][0],d["path"]))
    levels.sort(); sc,k=[l for l in levels if l[0]>=target-1][0]
    return load(g[k])>0, sc/1000.0
def export(key, parts, size):
    scene=trimesh.Scene(); c=np.array(size)/2
    for name,(v,f) in parts.items():
        p=v[:,[2,1,0]]-c; p[:,1]*=-1
        scene.add_geometry(trimesh.Trimesh(p.astype(np.float32),f[:,::-1],process=False),node_name=name,geom_name=name)
    scene.export(f"{OUT}/{key}_objects.glb"); print(key,"glb MB",round(os.path.getsize(f"{OUT}/{key}_objects.glb")/1e6,2),flush=True)
def run(key,ds,store,path):
    meta=json.load(open(f"{OUT}/{key}.json")); m,sp=get(ds,store,path)
    lab,n=ndimage.label(ndimage.binary_erosion(m)); sizes=np.bincount(lab.ravel())[1:]
    big=sizes[sizes*sp**3>4]   # > 4 um3 after erosion
    meta["nuclei"]=dict(count=int(len(big)),largest_frac=float(big.max()/big.sum()) if len(big) else 0, vol_frac=float(m.mean()), median_um3=float(np.median(big)*sp**3) if len(big) else 0)
    del lab
    parts={"nucleus":mesh(m,(sp,sp,sp),160000,sigma=0.6)}
    if key=="liver":
        a=n5(ds)["labels/ecs_seg/s4"]; outs=[]
        for z0 in range(0,a.shape[0],128):
            b=a[z0:z0+128]>0; Z,Y,X=[s//4*4 for s in b.shape]
            outs.append(b[:Z,:Y,:X].reshape(Z//4,4,Y//4,4,X//4,4).mean((1,3,5))>0.5); print("ecs slab",z0,flush=True)
        e=np.concatenate(outs); sp2=0.256
        e=ndimage.binary_opening(e,iterations=2)
        parts["vessel"]=mesh(e,(sp2,sp2,sp2),90000,sigma=1.0)
    export(key,parts,meta["size_um"]); meta["objects"]=list(parts.keys())
    json.dump(meta,open(f"{OUT}/{key}.json","w")); print(key,meta["nuclei"],flush=True)
if __name__=="__main__":
    run(*sys.argv[1:5])
