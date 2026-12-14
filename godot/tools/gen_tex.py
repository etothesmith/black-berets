import numpy as np, cv2
rng=np.random.default_rng(7); S=512
def noise(s, oct=5, seed=0):
    r=np.random.default_rng(seed); acc=np.zeros((s,s)); amp=1; tot=0
    for o in range(oct):
        n=2**(o+2); g=r.random((n,n)); g=np.tile(g,(2,2))
        up=cv2.resize(g,(s*2,s*2),interpolation=cv2.INTER_CUBIC)[:s,:s]
        acc+=up*amp; tot+=amp; amp*=.5
    return acc/tot
def save(name,img): cv2.imwrite('assets/tex/'+name, np.clip(img,0,255).astype(np.uint8)[...,::-1])
# brick: running bond, 8 rows x 4 bricks per 512
img=np.zeros((S,S,3)); n=noise(S,6,1); n2=noise(S,4,2)
bh=S//8; bw=S//4; mortar=6
for row in range(8):
    off=(bw//2)*(row%2)
    for c in range(-1,5):
        x0=c*bw+off; y0=row*bh
        col=np.array([118,54,42])*(0.75+0.35*rng.random())+rng.normal(0,6,3)
        xs=slice(max(0,x0+mortar//2),min(S,x0+bw-mortar//2)); ys=slice(y0+mortar//2,y0+bh-mortar//2)
        img[ys,xs]=col
mask=(img.sum(2)==0); img[mask]=[118,112,104]
img*= (0.75+0.5*n)[...,None]; img+= (n2[...,None]-.5)*30
save('brick.png',img)
# plaster interior (painted, slightly dirty), two tints
for nm,base in [('plaster_green.png',[118,140,120]),('plaster_cream.png',[196,184,156]),('plaster_grey.png',[140,140,136])]:
    n=noise(S,6,3); n2=noise(S,3,4)
    img=np.array(base)[None,None,:]*(0.88+0.2*n[...,None]) - np.clip((n2[...,None]-0.55)*40,0,8)
    # wainscot stripe at the bottom 1/3 handled by the game; add faint vertical streaks
    img+= (noise(S,2,5)[...,None]-.5)*14
    save(nm,img)
# wood floor planks
img=np.zeros((S,S,3)); n=noise(S,6,6)
pw=S//6
for i in range(6):
    for seg in range(3):
        L=S//3; y0=((seg*L)+ (i*97)%L)%S
        col=np.array([120,78,46])*(0.75+0.4*rng.random())
        xs=slice(i*pw+2,(i+1)*pw-2)
        for k in range(L-4):
            yy=(y0+k)%S; img[yy,xs]=col
grain=noise(S,6,8); grain=cv2.resize(grain,(S,S*4))[:S]
img*= (0.7+0.5*grain)[...,None]; img*=(0.85+0.3*n)[...,None]
save('wood.png',img)
# linoleum checker
img=np.zeros((S,S,3)); t=S//8
for y in range(8):
    for x in range(8):
        img[y*t:(y+1)*t,x*t:(x+1)*t]=[176,170,156] if (x+y)%2==0 else [60,72,70]
img*= (0.85+0.25*noise(S,5,9))[...,None]
save('lino.png',img)
# dark painted metal for doors
img=np.array([62,70,64])[None,None,:]*(0.8+0.35*noise(S,6,10)[...,None]); save('doormetal.png',img)
print('ok')
