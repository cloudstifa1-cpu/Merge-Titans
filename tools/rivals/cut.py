import cv2, numpy as np
A=cv2.imread('/tmp/gr/sheetA.png');B=cv2.imread('/tmp/gr/sheetB.png')
TW,TH=90,132
SETS={ # name: (sheet, y0, y1, [x ranges]), number box as fractions, crop top/bottom fractions
 'velvet':(B,487,586,[(329,382),(386,440),(444,497),(502,555),(559,612)],(.12,.38,.88,.86),(.02,.06)),
 'brine': (B,487,590,[(642,697),(701,754),(758,812),(816,870),(874,927)],(.12,.38,.88,.85),(.02,.06)),
 'pixie': (B,489,591,[(957,1010),(1015,1067),(1072,1125),(1130,1182),(1187,1240)],(.12,.38,.88,.85),(.02,.06)),
 'helix': (B,1059,1175,[(15,70),(74,129),(131,186),(189,244),(246,301)],(.12,.38,.88,.84),(.02,.06)),
 'marrow':(B,1059,1175,[(330,385),(387,442),(445,500),(502,557),(560,614)],(.12,.38,.88,.84),(.02,.06)),
 'grim':  (B,1059,1175,[(644,697),(702,756),(760,813),(817,871),(875,930)],(.12,.38,.88,.84),(.02,.06)),
 'crowne':(A,417,562,[(952,1047),(1051,1145),(1150,1242)],(.17,.27,.83,.80),(0,0)),
}
rng=np.random.default_rng(1)
rows=[]
for name,(im,y0,y1,xs,nb,(ct,cb)) in SETS.items():
    row=[]
    for x0,x1 in xs:
        t=im[y0:y1,x0:x1].copy(); h,w=t.shape[:2]
        m=np.zeros((h,w),np.uint8); m[int(h*nb[1]):int(h*nb[3]),int(w*nb[0]):int(w*nb[2])]=255
        c=cv2.inpaint(t,m,5,cv2.INPAINT_TELEA)
        if name=='crowne':  # fill with the plate's own deep purple instead of smearing the gold
            hsv=cv2.cvtColor(t,cv2.COLOR_BGR2HSV); sel=(m==0)&(hsv[...,0]>125)&(hsv[...,0]<170)&(hsv[...,2]<120)
            base=np.median(t[sel],0) if sel.sum()>20 else np.array([60,20,50])
            yy,xx=np.mgrid[0:h,0:w]; vig=1-.35*(((xx-w/2)/(w/2))**2+((yy-h*.53)/(h/2))**2)
            fill=base[None,None,:]*np.clip(vig,.5,1.15)[...,None]
            spk=(rng.random((h,w))>.985)[...,None]*np.array([120,80,140])
            fm=cv2.GaussianBlur(m,(0,0),2)[...,None]/255.
            c=np.clip(t*(1-fm)+(fill+spk)*fm,0,255).astype(np.uint8)
        n=cv2.GaussianBlur(rng.normal(0,1,(h,w)).astype(np.float32),(0,0),.8)*6
        c=np.clip(c.astype(np.float32)+(n*(m/255))[...,None],0,255).astype(np.uint8)
        c=c[int(h*ct):h-int(h*cb)]
        up=cv2.resize(c,(TW,TH),interpolation=cv2.INTER_CUBIC)
        up=cv2.addWeighted(up,1.35,cv2.GaussianBlur(up,(0,0),1.2),-.35,0)  # light sharpen after upscaling
        row.append(up)
    while len(row)<5: row.append(row[len(row)%len(xs)])
    rows.append(np.hstack(row))
sheet=np.vstack(rows)
cv2.imwrite('/tmp/gr/plates.jpg',sheet,[cv2.IMWRITE_JPEG_QUALITY,86])
cv2.imwrite('/tmp/gr/plates_view.png',cv2.resize(sheet,None,fx=1,fy=1))
print(sheet.shape, list(SETS))
