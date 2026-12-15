import urllib.request, io
class RangeFile(io.RawIOBase):
    def __init__(s,url,block=1<<20):
        s.url=url; s.pos=0; s.block=block; s.cache={}
        r=urllib.request.urlopen(urllib.request.Request(url,method='HEAD'),timeout=60); s.size=int(r.headers['Content-Length'])
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.pos
    def seek(s,o,w=0):
        s.pos=o if w==0 else s.pos+o if w==1 else s.size+o; return s.pos
    def _blk(s,i):
        if i not in s.cache:
            a=i*s.block; b=min(s.size,a+s.block)-1
            req=urllib.request.Request(s.url,headers={'Range':f'bytes={a}-{b}'})
            s.cache[i]=urllib.request.urlopen(req,timeout=120).read()
        return s.cache[i]
    def read(s,n=-1):
        if n<0: n=s.size-s.pos
        n=max(0,min(n,s.size-s.pos)); out=bytearray()
        while n>0:
            i=s.pos//s.block; o=s.pos-i*s.block; d=s._blk(i)[o:o+n]; out+=d; s.pos+=len(d); n-=len(d)
            if not d: break
        return bytes(out)
    def readinto(s,b):
        d=s.read(len(b)); b[:len(d)]=d; return len(d)
