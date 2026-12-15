import sys; sys.path.insert(0,'/home/user/dem')
from rng import RangeFile; import tifffile, numpy as np
B="https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/CT_Statewide_C16/TIFF/USGS_1M_18_%s_CT_Statewide_C16.tif"
M=np.load('m4.npy'); E0,N1,S=699994,4680006,4
before=np.isnan(M).mean()
for x in (70,71):
    f=RangeFile(B%f"x{x}y466",block=8<<20); T=tifffile.TiffFile(f)
    lv=[i for i,p in enumerate(T.pages) if p.shape[0]<3000][0]; p=T.pages[lv]; a=p.asarray().astype(np.float32); a[a<-1000]=np.nan
    tp=T.pages[0].tags['ModelTiepointTag'].value; sc=T.pages[0].tags['ModelPixelScaleTag'].value; e0,n0=tp[3],tp[4]; px=sc[0]*T.pages[0].shape[1]/p.shape[1]
    print(x,'level',lv,a.shape,'px m',round(px,3),'origin',e0,n0)
    # resample onto the 4 m grid by nearest pixel
    H,W=M.shape; rr,cc=np.mgrid[0:H,0:W]; E=E0+(cc+0.5)*S; N=N1-(rr+0.5)*S
    ci=np.floor((E-e0)/px).astype(int); ri=np.floor((n0-N)/px).astype(int); ok=(ci>=0)&(ri>=0)&(ci<a.shape[1])&(ri<a.shape[0])&np.isnan(M)
    v=np.full(M.shape,np.nan,np.float32); v[ok]=a[ri[ok],ci[ok]]; m=ok&~np.isnan(v); M[m]=v[m]; print('filled',m.sum())
np.save('m4ct.npy',M); print('nan before',round(before,3),'after',round(np.isnan(M).mean(),3))
