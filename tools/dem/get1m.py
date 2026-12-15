import sys; sys.path.insert(0,'/home/user/dem')
from rng import RangeFile; import tifffile, numpy as np
B="https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/MA_ME_MA_QL2_UTM18_L1_2015/TIFF/USGS_one_meter_x71y466_MA_ME_MA_QL2_UTM18_L1_2015.tif"
f=RangeFile(B,block=1<<20); T=tifffile.TiffFile(f); p=T.pages[0]
tp=p.tags['ModelTiepointTag'].value; e0,n0=tp[3],tp[4]
c0,c1,r0,r1=480,1200,600,1300   # pixel window around the house (house ~ col 813, row 935)
tw=p.tilewidth; tl=p.tilelength; ntx=(p.imagewidth+tw-1)//tw
out=np.full((r1-r0,c1-c0),np.nan,np.float32)
fh=T.filehandle
for ty in range(r0//tl,(r1-1)//tl+1):
  for tx in range(c0//tw,(c1-1)//tw+1):
    k=ty*ntx+tx; fh.seek(p.dataoffsets[k]); data=fh.read(p.databytecounts[k])
    seg,idx,shape=p.decode(data,k); seg=np.asarray(seg).reshape(tl,tw)
    ys,xs=ty*tl,tx*tw
    a0,a1=max(r0,ys),min(r1,ys+tl); b0,b1=max(c0,xs),min(c1,xs+tw)
    out[a0-r0:a1-r0,b0-c0:b1-c0]=seg[a0-ys:a1-ys,b0-xs:b1-xs]
out[out<-1000]=np.nan
np.save('m1.npy',out); print(out.shape,np.nanmin(out),np.nanmax(out),np.isnan(out).mean(),'E0',e0+c0,'N1',n0-r0, len(f.cache),'MB')
