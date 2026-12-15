import sys; sys.path.insert(0,"/home/user/topo")
import topo, numpy as np
E,N=topo.lcc(42.06,-72.44); b=(E-2000,E+2000,N-2000,N+2000); r=2.546
W=int(4000/r)
A=np.zeros((W,W,3),np.uint8); topo.ma_into(A,b,r)
B=np.zeros((W,W,3),np.uint8); topo.ct_into(B,b,r,["/home/user/topo/ct2/Hampden.tif"])
a=255-A.mean(2); bb=255-B.mean(2); a-=a.mean(); bb-=bb.mean()
F=np.fft.fft2(a)*np.conj(np.fft.fft2(bb)); c=np.fft.ifft2(F/np.abs(F+1e-9)).real
k=np.unravel_index(np.argmax(c),c.shape); dy,dx=[(v if v<W//2 else v-W) for v in k]
print("shift px (A relative to B) dy,dx", dy,dx, "m:", dy*r, dx*r, "peak", c.max())
