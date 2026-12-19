import cv2, numpy as np
STOPS=[(0,(38,10,12)),(.45,(150,40,42)),(.8,(200,88,84)),(1,(238,180,170))]  # RGB: deep red -> light red -> pale highlight
def ramp(t):
    out=np.zeros(t.shape+(3,),np.float32)
    for (a,ca),(b,cb) in zip(STOPS,STOPS[1:]):
        w=np.clip((t-a)/(b-a),0,1)[...,None]; sel=((t>=a)&(t<=b))[...,None]
        out=np.where(sel,np.array(ca,np.float32)*(1-w)+np.array(cb,np.float32)*w,out)
    return out[...,::-1]  # to BGR
def tint(img,mask):
    """Recolour the number (mask 0..1) into a realistic lighter red, keeping its own light and shadow."""
    L=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY).astype(np.float32); m=mask>.5
    lo,hi=np.percentile(L[m],3),np.percentile(L[m],99.5); t=np.clip((L-lo)/(hi-lo+1e-3),0,1)**.85
    col=ramp(t); a=mask[...,None]
    return np.clip(img*(1-a)+col*a,0,255).astype(np.uint8)
def art_mask(img,box):
    """Find the number in Raven's art: compare against the same plate with the number painted out."""
    x0,y0,x1,y1=box; H,W=img.shape[:2]; mb=np.zeros((H,W),np.uint8); mb[max(0,y0-6):y1+6,max(0,x0-6):x1+6]=255
    clean=cv2.inpaint(img,mb,9,cv2.INPAINT_TELEA)
    d=np.abs(img.astype(np.int16)-clean.astype(np.int16)).sum(2)
    m=((d>22)&(mb>0)).astype(np.uint8)*255
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9)))
    n,lab,st,_=cv2.connectedComponentsWithStats(m); keep=np.zeros_like(m)
    for i in range(1,n):
        if st[i,cv2.CC_STAT_AREA]>600: keep[lab==i]=255
    ff=keep.copy(); cv2.floodFill(ff,np.zeros((H+2,W+2),np.uint8),(0,0),255); keep|=cv2.bitwise_not(ff)
    keep=cv2.erode(keep,np.ones((3,3),np.uint8))
    return cv2.GaussianBlur(keep,(0,0),1).astype(np.float32)/255
def streaks(img,mask,seed):
    """A few thin deep-red streaks running down from the number toward the bottom of the tile."""
    H,W=img.shape[:2]; rng=np.random.default_rng(seed); a=np.zeros((H,W),np.float32)
    m=mask>.5; cols=np.where(m.any(0))[0]
    for _ in range(rng.integers(2,4)):
        x=int(rng.choice(cols)); ys=np.where(m[:,x])[0]; y=int(rng.choice(ys[ys>ys.min()+(ys.max()-ys.min())*.35])) if len(ys)>3 else int(ys.max())
        L=int(rng.uniform(30,95)); w0=rng.uniform(2.2,3.6); yy=y; xx=float(x)
        for k in range(L):
            w=w0*(1-.45*k/L); cv2.circle(a,(int(xx),min(H-3,yy+k)),max(1,int(round(w/2))),1,-1,cv2.LINE_AA); xx+=rng.normal(0,.12)
        cv2.circle(a,(int(xx),min(H-3,yy+L)),int(w0*.8)+1,1,-1,cv2.LINE_AA)
    a=cv2.GaussianBlur(a,(0,0),.6)
    hgt=cv2.GaussianBlur(a,(0,0),1.5); gx=cv2.Sobel(hgt,cv2.CV_32F,1,0,ksize=3); spec=np.clip(-gx*4-.35,0,1)
    col=np.array([14,10,92],np.float32)[None,None,:]*(0.6+0.5*hgt)[...,None]+spec[...,None]*np.array([90,90,160])
    return np.clip(img*(1-a[...,None]*.9)+col*a[...,None]*.9,0,255).astype(np.uint8)
