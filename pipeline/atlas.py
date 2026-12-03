import sys, json, math, numpy as np, os
from PIL import Image
OUT="/home/claude/cell-explorer/blocks"; os.makedirs(OUT,exist_ok=True)
def run(ds,key):
    v=np.load(f"vol/{ds}_em_s5.npy"); sc=json.load(open(f"vol/{ds}_em_s5.json"))["scale"]
    f=max(2,math.ceil(max(v.shape)/256))
    Z,Y,X=[s//f for s in v.shape]
    v=v[:Z*f,:Y*f,:X*f].astype(np.float32)
    valid=(v>0).reshape(Z,f,Y,f,X,f).mean((1,3,5))
    m=v.reshape(Z,f,Y,f,X,f).mean((1,3,5))
    nz=m[valid>0.99]; lo,hi=np.percentile(nz[::7],[0.5,99.8])
    u=np.clip((m-lo)/(hi-lo)*255,1,255).astype(np.uint8); u[valid<0.5]=0
    cols=math.ceil(math.sqrt(Z*Y/X)) ; cols=max(1,min(Z,cols)); rows=math.ceil(Z/cols)
    # choose cols so atlas is roughly square
    best=None
    for c in range(1,Z+1):
        r=math.ceil(Z/c); w=c*X; h=r*Y
        if max(w,h)<=4096:
            score=abs(w-h)
            if best is None or score<best[0]: best=(score,c,r)
    _,cols,rows=best
    at=np.zeros((rows*Y,cols*X),np.uint8)
    for z in range(Z): at[(z//cols)*Y:(z//cols+1)*Y,(z%cols)*X:(z%cols+1)*X]=u[z]
    Image.fromarray(at).save(f"{OUT}/{key}.jpg",quality=85)
    vox=sc[0]*f/1000
    meta=dict(key=key,dataset=ds,dims=[X,Y,Z],voxel_um=vox,size_um=[round(X*vox,1),round(Y*vox,1),round(Z*vox,1)],cols=cols,rows=rows)
    json.dump(meta,open(f"{OUT}/{key}.json","w")); print(meta, os.path.getsize(f"{OUT}/{key}.jpg")//1000,"kB",flush=True)
for a in sys.argv[1:]:
    ds,key=a.split(":"); run(ds,key)
