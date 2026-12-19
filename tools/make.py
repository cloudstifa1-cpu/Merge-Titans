import sys; sys.path.insert(0,'/tmp/rt')
import cv2, numpy as np
import render as R
from blood2 import tint, art_mask, streaks
from nocandle import remove_candle
TW,TH=90,132
im=R.im
art=[(remove_candle(im[366:666,42:247].copy(),(14,86,52,184),(32,115)),(93,54,178,229)),
     (remove_candle(im[366:666,367:566].copy(),(24,90,64,186),(42,118)),(83,54,193,229)),
     (im[366:666,794:993].copy(),(14,58,140,238))]
tiles=[];masks=[]
for i,(t,box) in enumerate(art):   # Raven's plates (with their small letters); number painted out and redone in the same raised style
    sx=205/t.shape[1]; t=cv2.resize(t,(205,300)); box=(int(box[0]*sx),box[1],int(box[2]*sx),box[3])
    x0,y0,x1,y1=box; mb=np.zeros(t.shape[:2],np.uint8); mb[y0-8:y1+12,x0-8:x1+14]=255
    clean=cv2.inpaint(t,mb,9,cv2.INPAINT_TELEA)
    cx=(x0+x1)//2; r,m=R.render(i+1,True,cx=cx,plate=clean); masks.append(m); tiles.append(streaks(tint(r,m),m,100+i))
for n in range(4,31):
    t,m=R.render(n,True); tiles.append(streaks(tint(t,m),m,n))
sheet=np.hstack([cv2.resize(t,(TW,TH),interpolation=cv2.INTER_AREA) for t in tiles])
cv2.imwrite('/tmp/rt/sheet.jpg',sheet,[cv2.IMWRITE_JPEG_QUALITY,84])
cv2.imwrite('/tmp/rt/prev.png',np.hstack([cv2.resize(t,(103,150),interpolation=cv2.INTER_AREA) for t in tiles[:10]]))
cv2.imwrite('/tmp/rt/masks.png',np.hstack([(m*255).astype(np.uint8) for m in masks]))
cv2.imwrite('/tmp/rt/big.png',np.hstack([tiles[0],tiles[1],tiles[2],tiles[6]]))
