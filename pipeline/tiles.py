import sys, os, json, math, numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
OUT="/home/claude/cell-explorer/tiles"; T=512
COL=dict(nucleus=(91,123,213),mito=(228,87,46),er=(242,193,78))
def pyramid(img, d, ext, **kw):
    w,h=img.size; maxl=math.ceil(math.log2(max(w,h))); n=0
    for l in range(maxl,-1,-1):
        os.makedirs(f"{d}/{l}",exist_ok=True)
        for r in range(0,img.size[1],T):
            for c in range(0,img.size[0],T):
                t=img.crop((c,r,min(c+T,img.size[0]),min(r+T,img.size[1])))
                t.save(f"{d}/{l}/{c//T}_{r//T}.{ext}",**kw); n+=1
        if l>0: img=img.resize((max(1,math.ceil(img.size[0]/2)),max(1,math.ceil(img.size[1]/2))), Image.LANCZOS if ext=="jpg" else Image.NEAREST)
    return maxl,n
def run(ds,key):
    e=np.load(f"slices/{ds}_em.npy"); meta=json.load(open(f"slices/{ds}_em.json"))
    nz=e[e>0]; lo,hi=np.percentile(nz[::97],[0.5,99.7]); 
    e8=np.clip((e.astype(np.float32)-lo)/(hi-lo)*255,0,255).astype(np.uint8); e8[e==0]=0
    img=Image.fromarray(e8); d=f"{OUT}/{key}"
    maxl,n=pyramid(img,f"{d}/em","jpg",quality=72)
    info=dict(key=key,dataset=ds,width=img.size[0],height=img.size[1],tile=T,maxLevel=maxl,nm_per_px=meta["scale"][1],z_index=meta["z"],level=meta["level"],labels=[])
    lp=f"slices/{ds}_lab.npz"
    if os.path.exists(lp):
        L=np.load(lp); idx=np.zeros(e.shape,np.uint8); pal=[0,0,0]
        for i,name in enumerate([k for k in ["nucleus","er","mito"] if k in L.files],1):
            idx[L[name]]=i; pal+=list(COL[name]); info["labels"].append(name)
        li=Image.fromarray(idx,mode="P"); li.putpalette(pal+[0]*(768-len(pal)))
        pyramid(li,f"{d}/lab","png",transparency=0,optimize=True)
    json.dump(info,open(f"{d}/info.json","w"))
    sz=sum(os.path.getsize(os.path.join(r,f)) for r,_,fs in os.walk(d) for f in fs)/1e6
    print(key,img.size,"tiles",n,"MB",round(sz,1),"pct",lo,hi,flush=True)
run(sys.argv[1],sys.argv[2])
