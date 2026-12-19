import sys; sys.path.insert(0,'/tmp/rt')
import cv2, numpy as np
import render as R
from blood import blood
from nocandle import remove_candle
TW,TH=90,132
im=R.im
art=[(remove_candle(im[366:666,42:247].copy(),(14,86,52,184),(32,115)),(93,54,178,229)),(remove_candle(im[366:666,367:566].copy(),(24,90,64,186),(42,118)),(83,54,193,229)),(im[366:666,794:993],(30,60,150,235))]
tiles=[]
for i,(t,box) in enumerate(art):
    H,W=t.shape[:2]; yy,xx=np.mgrid[0:H,0:W]; cx,cy=(box[0]+box[2])/2,(box[1]+box[3])/2
    wgt=np.clip(1-(((xx-cx)/((box[2]-box[0])*.6))**2+((yy-cy)/((box[3]-box[1])*.6))**2),0,1).astype(np.float32)
    tiles.append(blood(t,wgt,100+i,box))
for n in range(4,31):
    t,mask=R.render(n,True)
    ys,xs=np.where(mask>.5); box=(xs.min(),ys.min(),xs.max(),ys.max())
    wgt=cv2.GaussianBlur(cv2.dilate(mask,np.ones((9,9),np.uint8)),(0,0),3)
    tiles.append(blood(t,np.clip(wgt,0,1).astype(np.float32),n,box))
sheet=np.hstack([cv2.resize(t,(TW,TH),interpolation=cv2.INTER_AREA) for t in tiles])
cv2.imwrite('/tmp/rt/sheet.jpg',sheet,[cv2.IMWRITE_JPEG_QUALITY,84])
cv2.imwrite('/tmp/rt/prev.png',np.hstack([cv2.resize(t,(103,150),interpolation=cv2.INTER_AREA) for t in tiles[:10]]))
cv2.imwrite('/tmp/rt/big.png',np.hstack([tiles[0],tiles[6],tiles[11]]))
print(sheet.shape)
