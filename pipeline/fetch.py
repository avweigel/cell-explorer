import sys, os, numpy as np, warnings; warnings.filterwarnings("ignore")
from common import *
ORG = ["nucleus","mito","er","golgi","lyso","endo","ld","vesicle","pm","ecs"]
def fetch_cosem(ds, lvl="s3"):
    g = n5(ds); os.makedirs(f"cache/{ds}", exist_ok=True)
    for o in ORG:
        p=f"cache/{ds}/{o}.npy"
        if os.path.exists(p): continue
        a = g[f"labels/{o}_seg/{lvl}"]
        np.save(p, (load(a) > 0))
        print(ds, o, a.shape, flush=True)
    sc = g[f"labels/mito_seg/{lvl}"].attrs.asdict()["transform"]
    json.dump(sc, open(f"cache/{ds}/scale.json","w")); print(sc)
def fetch_ctl(lvl="s2"):
    ds="jrc_ctl-id8-2"; z=zr(ds); os.makedirs(f"cache/{ds}", exist_ok=True)
    for o in ["cell","nucleus","mito","er","golgi","lyso","cent"]:
        p=f"cache/{ds}/{o}.npy"
        if os.path.exists(p): continue
        a=z[f"recon-1/labels/inference/{o}_seg/{lvl}"]; x=load(a)
        np.save(p, x if o=="cell" else x>0); print(ds,o,a.shape, np.unique(x)[:10], flush=True)
if sys.argv[1]=="ctl": fetch_ctl()
else: fetch_cosem(sys.argv[1])
