import cv2, numpy as np, sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFont
im=cv2.imread('/tmp/rt/ref.png')
from nocandle import remove_candle
P1=remove_candle(im[366:666,42:247].copy(),(14,86,52,184),(32,115)); H,W=P1.shape[:2]
# numeral face colour from the art "1"
reg=P1[54:229,93:178].reshape(-1,3).astype(float); lum=reg.mean(1)
face=np.median(reg[lum>np.percentile(lum,70)],0); print('face',face)
# blank plate: clear the big 1 and the small letters
m=np.zeros((H,W),np.uint8)
for x0,y0,x1,y1 in [(86,46,198,248),(100,0,152,52),(104,228,152,280)]: m[y0:y1,x0:x1]=255
blank=cv2.inpaint(P1,m,9,cv2.INPAINT_TELEA)
rng=np.random.default_rng(5)
tex=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),1.2)
blank=np.clip(blank.astype(np.float32)+(tex*5)[...,None]*(cv2.GaussianBlur(m,(21,21),0)[...,None]/255),0,255)
font=ImageFont.truetype('/tmp/fnt/gelasio-bold.ttf',200)
FSCALE=1.0  # number size (square tiles use a smaller number)
CX2=114     # centre of two-digit numbers
def render(n,want_mask=False,cx=132,cy=152,plate=None):
    s=str(n); size=int((235 if len(s)==1 else 165)*FSCALE)
    f=ImageFont.truetype('/tmp/fnt/gelasio-bold.ttf',size)
    pim=Image.new('L',(W*4,H*4),0);d=ImageDraw.Draw(pim)
    bb=d.textbbox((0,0),s,font=ImageFont.truetype('/tmp/fnt/gelasio-bold.ttf',size*4))
    tw,th=bb[2]-bb[0],bb[3]-bb[1]
    maxw=int((150 if len(s)==1 else 138)*FSCALE*4)
    sc=min(1,maxw/tw); fs=int(size*4*sc)
    F=ImageFont.truetype('/tmp/fnt/gelasio-bold.ttf',fs);bb=d.textbbox((0,0),s,font=F);tw,th=bb[2]-bb[0],bb[3]-bb[1]
    ccx=cx if len(s)==1 else CX2
    d.text((ccx*4-tw/2-bb[0],cy*4-th/2-bb[1]),s,fill=255,font=F)
    a=np.array(pim.resize((W,H),Image.LANCZOS)).astype(np.float32)/255
    a=cv2.dilate(a,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)));a=cv2.GaussianBlur(a,(0,0),.8);mb=(a>.5).astype(np.uint8)
    dist=cv2.distanceTransform(mb,cv2.DIST_L2,5)
    h=np.clip(dist/13,0,1); h=h*h*(3-2*h); h=cv2.GaussianBlur(h,(0,0),1.0)
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)*4.0; gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)*4.0
    nx,ny,nz=-gx,-gy,np.ones_like(h); ln=np.sqrt(nx*nx+ny*ny+nz*nz); nx/=ln;ny/=ln;nz/=ln
    L=np.array([-.55,-.6,.58]);L/=np.linalg.norm(L)
    dif=np.clip(nx*L[0]+ny*L[1]+nz*L[2],0,1)
    Hh=L+np.array([0,0,1]);Hh/=np.linalg.norm(Hh)
    spec=np.clip(nx*Hh[0]+ny*Hh[1]+nz*Hh[2],0,1)**28
    # candle warm light from the left (the plate's candle)
    yy,xx=np.mgrid[0:H,0:W]; warm=np.zeros((H,W),np.float32)  # torches removed (Raven)
    grime=1+tex*.22
    col=face[None,None,:]*(0.45+0.85*dif)[...,None]*grime[...,None]
    col+=spec[...,None]*np.array([190,185,225])+ (warm*dif*25)[...,None]*np.array([.3,.55,1.0])
    sh=cv2.GaussianBlur(a,(0,0),4); sh=np.roll(np.roll(sh,6,0),4,1)
    base=(blank if plate is None else plate.astype(np.float32))*(1-.6*sh[...,None])
    ao=cv2.GaussianBlur(a,(0,0),2)
    base=base*(1-.25*(ao*(1-a))[...,None])
    out=base*(1-a[...,None])+col*a[...,None]
    out=np.clip(out,0,255).astype(np.uint8)
    return (out,a) if want_mask else out
if __name__=='__main__':
    t=render(1); cv2.imwrite('/tmp/rt/cmp.png',cv2.resize(np.hstack([P1,t,render(7),render(12)]),None,fx=1.4,fy=1.4))
