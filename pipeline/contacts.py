import sys, json, numpy as np
from concurrent.futures import ThreadPoolExecutor
from common import *
out={}
ALL=[("jrc_hela-2","hela"),("jrc_macrophage-2","macrophage"),("jrc_jurkat-1","jurkat")]
for ds,key in [a for a in ALL if a[1] in sys.argv[1:]]:
    g=n5(ds)["labels"]; res={}
    for k in [k for k in g.group_keys() if k.endswith("_contacts")]:
        a=g[k]["s2"]; sc=g[k]["s2"].attrs.asdict()["transform"]["scale"]; vv=float(np.prod(sc))/1e9
        step=a.chunks[0]
        def f(i): return int((a[i:i+step]>0).sum())
        idx=list(range(0,a.shape[0],step)); samp=idx[::3]
        with ThreadPoolExecutor(16) as ex: n=sum(ex.map(f,samp))*len(idx)/len(samp)
        res[k.replace("_contacts","")]=round(n*vv,3); print(ds,k,res[k.replace("_contacts","")],flush=True)
    out[key]=res
    json.dump(out,open(f"contacts_{key}.json","w"),indent=1)
