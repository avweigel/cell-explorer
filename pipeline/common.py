import zarr, numpy as np, s3fs, json
from concurrent.futures import ThreadPoolExecutor
fs = s3fs.S3FileSystem(anon=True)
def n5(ds):
    return zarr.open(zarr.N5FSStore(f"s3://janelia-cosem-datasets/{ds}/{ds}.n5", anon=True), mode="r")
def zr(ds):
    return zarr.open(s3fs.S3Map(f"janelia-cosem-datasets/{ds}/{ds}.zarr", s3=fs), mode="r")
def load(arr, nthreads=6):
    """read full zarr array in parallel slabs along axis 0"""
    step = arr.chunks[0]
    out = np.empty(arr.shape, arr.dtype)
    def f(i): out[i:i+step] = arr[i:i+step]
    with ThreadPoolExecutor(nthreads) as ex: list(ex.map(f, range(0, arr.shape[0], step)))
    return out
