import sys; sys.path.insert(0,'/tmp/rt')
import cv2, numpy as np
from render import render, im
TW,TH=90,132
tiles=[im[366:666,42:247], im[366:666,367:566], im[366:666,794:993]]  # Raven's 1, 2, 3 exactly
tiles+= [render(n) for n in range(4,31)]
sheet=np.hstack([cv2.resize(t,(TW,TH),interpolation=cv2.INTER_AREA) for t in tiles])
cv2.imwrite('/tmp/rt/sheet.jpg',sheet,[cv2.IMWRITE_JPEG_QUALITY,84])
prev=np.hstack([cv2.resize(t,(103,150),interpolation=cv2.INTER_AREA) for t in tiles[:10]])
cv2.imwrite('/tmp/rt/prev.png',prev)
print(sheet.shape)
