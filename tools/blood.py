import cv2, numpy as np
def blood(img, weight, seed, box):
    """Blood splashes over the number. weight: 0..1 map of where blood sticks most; box: (x0,y0,x1,y1) number area."""
    H,W=img.shape[:2]; rng=np.random.default_rng(seed); a=np.zeros((H,W),np.float32)
    x0,y0,x1,y1=box; bw,bh=x1-x0,y1-y0
    def pt(): return int(rng.uniform(x0+bw*.1,x1-bw*.1)), int(rng.uniform(y0+bh*.05,y1-bh*.35))
    for _ in range(rng.integers(2,4)):           # main splats with spikes
        cx,cy=pt(); r=rng.uniform(7,13); cv2.circle(a,(cx,cy),int(r),1,-1,cv2.LINE_AA)
        for _ in range(rng.integers(5,9)):
            t=rng.uniform(0,2*np.pi); L=r*rng.uniform(1.3,2.4); ex,ey=int(cx+np.cos(t)*L),int(cy+np.sin(t)*L)
            cv2.line(a,(cx,cy),(ex,ey),1,max(1,int(r*rng.uniform(.18,.35))),cv2.LINE_AA)
            cv2.circle(a,(ex,ey),max(1,int(r*rng.uniform(.12,.25))),1,-1,cv2.LINE_AA)
        if rng.random()<.8:                       # drip running down
            dx=cx+int(rng.uniform(-r*.5,r*.5)); L=int(rng.uniform(25,60)); wd=max(2,int(rng.uniform(2.5,4.5)))
            cv2.line(a,(dx,cy),(dx,min(H-4,cy+L)),1,wd,cv2.LINE_AA); cv2.circle(a,(dx,min(H-4,cy+L)),wd+1,1,-1,cv2.LINE_AA)
    for _ in range(rng.integers(25,45)):          # fine spray
        cx=int(rng.normal((x0+x1)/2,bw*.45)); cy=int(rng.normal((y0+y1)/2,bh*.4))
        if 2<cx<W-2 and 2<cy<H-2: cv2.circle(a,(cx,cy),int(rng.uniform(1,3.2)),1,-1,cv2.LINE_AA)
    a=cv2.GaussianBlur(a,(0,0),.7)*(.35+.65*weight)
    a=np.clip(a,0,1)
    # wet shading: darker rim, glossy top-left highlight
    hgt=cv2.GaussianBlur(a,(0,0),2.2); gx=cv2.Sobel(hgt,cv2.CV_32F,1,0,ksize=3); gy=cv2.Sobel(hgt,cv2.CV_32F,0,1,ksize=3)
    lit=np.clip(-(gx+gy)*3.5,0,1); spec=np.clip(lit-.45,0,1)**1.5*2.2
    base=np.array([22,16,150],np.float32)  # BGR deep red
    col=base[None,None,:]*(0.55+0.6*hgt)[...,None]+spec[...,None]*np.array([200,200,255])
    out=img.astype(np.float32)*(1-a[...,None]*.92)+col*(a[...,None]*.92)
    return np.clip(out,0,255).astype(np.uint8)
