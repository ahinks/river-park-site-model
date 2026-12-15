import math, numpy as np
from utm import ll2utm
a=6378137.0; f=1/298.257222101; e=math.sqrt(2*f-f*f); r=math.pi/180
p1=41.716666666666667*r; p2=42.683333333333333*r; p0=41*r; l0=-71.5*r
m=lambda p: math.cos(p)/math.sqrt(1-e*e*math.sin(p)**2)
tt=lambda p: math.tan(math.pi/4-p/2)/((1-e*math.sin(p))/(1+e*math.sin(p)))**(e/2)
n=(math.log(m(p1))-math.log(m(p2)))/(math.log(tt(p1))-math.log(tt(p2))); F=m(p1)/(n*tt(p1)**n); rho0=a*F*tt(p0)**n
def lcc(lat,lon):
    rho=a*F*tt(lat*r)**n; th=n*(lon*r-l0); return 200000+rho*math.sin(th), 750000+rho0-rho*math.cos(th)
def ilcc(E,N):
    x=E-200000; y=rho0-(N-750000); rho=math.copysign(math.hypot(x,y),n); th=math.atan2(x,y); t=(rho/(a*F))**(1/n)
    phi=math.pi/2-2*math.atan(t)
    for _ in range(8): phi=math.pi/2-2*math.atan(t*((1-e*math.sin(phi))/(1+e*math.sin(phi)))**(e/2))
    return phi/r, (th/n+l0)/r
XF={'c':[0.30226345715854963,-0.002961378333958908],'ma':[-32.4925,-27.03],'mb':[121152.37434993125,867658.8840503488]}
c0,c1=XF['c']; D2=c0*c0+c1*c1
def ll2w(lat,lon):
    E,N=lcc(lat,lon); ee=E-XF['mb'][0]; nn=N-XF['mb'][1]; A=(ee*c0+nn*c1)/D2; B=(nn*c0-ee*c1)/D2; return A+XF['ma'][0], -(B+XF['ma'][1])
def w2sp(X,Z):
    A=X-XF['ma'][0]; B=-Z-XF['ma'][1]; return XF['mb'][0]+c0*A-c1*B, XF['mb'][1]+c1*A+c0*B
# affine world -> UTM fitted on a grid of exact points (the region is small, residuals tiny)
def fit():
    P=[];Q=[]
    for X in np.linspace(-30000,30000,7):
        for Z in np.linspace(-40000,15000,7):
            lat,lon=ilcc(*w2sp(X,Z)); E,N=ll2utm(lat,lon); P.append([X,Z,X*X,Z*Z,X*Z,1]); Q.append([E,N])
    P=np.array(P);Q=np.array(Q); co,res,_,_=np.linalg.lstsq(P,Q,rcond=None); err=np.abs(P@co-Q).max(); return co,err
CO,ERR=fit()
def w2utm(X,Z):
    X=np.asarray(X,float); Z=np.asarray(Z,float); B=np.stack([X,Z,X*X,Z*Z,X*Z,np.ones_like(X)],-1); U=B@CO; return U[...,0],U[...,1]
