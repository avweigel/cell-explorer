import sys, numpy as np, json
from scipy import ndimage
from PIL import Image
ds=sys.argv[1]; er=int(sys.argv[2]); pick=sys.argv[3] if len(sys.argv)>3 else None
cell=np.load(f"cache/{ds}/cell.npy"); sc=json.load(open(f"cache/{ds}/scale.json"))["scale"]; vv=np.prod(sc)/1e9
st=2
core=ndimage.binary_erosion(cell[::st,::st,::st], iterations=er)
lab,n=ndimage.label(core); del core
sizes=np.bincount(lab.ravel(),minlength=n+1); sizes[0]=0
nuc=np.load(f"cache/{ds}/nucleus.npy",mmap_mode="r")[::st,::st,::st]
cnt=np.bincount(lab[np.asarray(nuc)],minlength=n+1); cnt[0]=0
objs=ndimage.find_objects(lab)
top=np.argsort(sizes)[::-1][:12]
for i in top:
    if sizes[i]<2000: continue
    sl=objs[i-1]; touch=[(s.start==0, s.stop==d) for s,d in zip(sl,lab.shape)]
    print(int(i),"um3~",round(sizes[i]*vv*st**3),"nuc um3",round(cnt[i]*vv*st**3),"touch zyx",touch, "center",[int((s.start+s.stop)/2*st) for s in sl])
if pick:
    i=int(pick); m=lab==i
    big=[j for j in range(1,n+1) if sizes[j]>2000 and j!=i]
    others=np.isin(lab,big); del lab
    others=ndimage.binary_dilation(others, iterations=er+1)
    m=ndimage.binary_dilation(m, iterations=er+10, mask=cell[::st,::st,::st]) & ~others
    m=np.repeat(np.repeat(np.repeat(m,st,0),st,1),st,2)[:cell.shape[0],:cell.shape[1],:cell.shape[2]]
    full=np.zeros(cell.shape,bool); full[:m.shape[0],:m.shape[1],:m.shape[2]]=m; full&=cell
    np.save(f"cache/{ds}/single.npy", full); print("single um3", round(full.sum()*vv))
    Image.fromarray((full.max(axis=1)*255).astype(np.uint8)).resize((500,int(500*full.shape[0]*sc[0]/(full.shape[2]*sc[2])))).save(f"single_{ds}.png")
else:
    p=lab.max(axis=1).astype(np.int32); 
    rng=np.random.RandomState(1); pal=rng.randint(60,255,(n+1,3)).astype(np.uint8); pal[0]=0
    Image.fromarray(pal[p]).resize((500,int(500*p.shape[0]*sc[0]/(p.shape[1]*sc[2])))).save(f"comp_{ds}.png")
