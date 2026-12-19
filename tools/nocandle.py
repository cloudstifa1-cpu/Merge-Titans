import cv2, numpy as np
def remove_candle(img, box, glow):
    """Paint out a candle + sconce (box) and calm its orange glow (glow = centre x,y)."""
    H,W=img.shape[:2]; m=np.zeros((H,W),np.uint8); x0,y0,x1,y1=box; m[y0:y1,x0:x1]=255
    out=cv2.inpaint(img,m,9,cv2.INPAINT_TELEA)
    rng=np.random.default_rng(7); n=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),1.1)*5
    out=np.clip(out.astype(np.float32)+(n*(cv2.GaussianBlur(m,(15,15),0)/255))[...,None],0,255).astype(np.uint8)
    yy,xx=np.mgrid[0:H,0:W]; w=np.exp(-(((xx-glow[0])/45)**2+((yy-glow[1])/55)**2))
    hsv=cv2.cvtColor(out,cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[...,1]*=1-.55*w; hsv[...,2]*=1-.35*w
    return cv2.cvtColor(np.clip(hsv,0,255).astype(np.uint8),cv2.COLOR_HSV2BGR)
