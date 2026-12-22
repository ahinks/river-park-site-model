import struct,random,math,sys
# a fake room: floor, 4 walls, a table; y-down like typical 3DGS output
pts=[]
C0=0.28209479177387814
def col(r,g,b): return [(r-0.5)/C0,(g-0.5)/C0,(b-0.5)/C0]
for i in range(60000):
    t=random.random(); x=random.uniform(-2,2); z=random.uniform(-1.5,1.5); y=random.uniform(0,2.4)
    if t<0.3: y=0; c=col(0.55,0.4,0.25)
    elif t<0.45: x=-2; c=col(0.8,0.8,0.7)
    elif t<0.6: x=2; c=col(0.7,0.75,0.8)
    elif t<0.75: z=-1.5; c=col(0.6,0.7,0.6)
    elif t<0.85: z=1.5; c=col(0.85,0.7,0.6)
    else: x=random.uniform(-0.6,0.6); z=random.uniform(-0.4,0.4); y=0.75; c=col(0.9,0.2,0.2)
    pts.append((x,-y,z,c))
props=['x','y','z','f_dc_0','f_dc_1','f_dc_2','opacity','scale_0','scale_1','scale_2','rot_0','rot_1','rot_2','rot_3']
h='ply\nformat binary_little_endian 1.0\nelement vertex %d\n'%len(pts)+''.join('property float %s\n'%p for p in props)+'end_header\n'
with open(sys.argv[1],'wb') as f:
    f.write(h.encode())
    for x,y,z,c in pts:
        f.write(struct.pack('<14f',x,y,z,*c,3.0,math.log(0.03),math.log(0.03),math.log(0.03),1,0,0,0))
