import sys; sys.path.insert(0,'/home/user/dem')
from rng import RangeFile; import tifffile, numpy as np, time
B="https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/MA_ME_MA_QL2_UTM18_L1_2015/TIFF/USGS_one_meter_%s_MA_ME_MA_QL2_UTM18_L1_2015.tif"
E0,N1=699994,4680006; S=4; W=int(20000/S)+8; H=int(30000/S)+8
M=np.full((H,W),np.nan,np.float32)
for x in (70,71):
  for y in (466,467,468):
    t0=time.time(); f=RangeFile(B%f"x{x}y{y}",block=8<<20); T=tifffile.TiffFile(f); p=T.pages[2]
    a=p.asarray().astype(np.float32); a[a<-1000]=np.nan
    tp=T.pages[0].tags['ModelTiepointTag'].value; e0,n0=tp[3],tp[4]
    c=int(round((e0-E0)/S)); r=int(round((N1-n0)/S)); h,w=a.shape
    sub=M[r:r+h,c:c+w]; m=np.isnan(sub[:a.shape[0],:a.shape[1]]); sub[m]=a[:sub.shape[0],:sub.shape[1]][m]
    print(x,y,a.shape,np.nanmin(a),np.nanmax(a),round(time.time()-t0),'s',len(f.cache)*8,'MB',flush=True)
np.save('m4.npy',M); print('nan frac',np.isnan(M).mean())
