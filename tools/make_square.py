# Square tiles (Raven, 2026-12-19): every tile set is square now.
#  - Rival plates: keep the top (symbol + upper frame) and the bottom frame of Raven's 400x600 art, cut the middle of the stone.
#  - Red Tide: same cut on her plate, then the raised red numbers and blood streaks are rendered again at the square size.
# Needs Raven's Red Tide picture at /tmp/rt/ref.png and Gelasio Bold at /tmp/fnt/gelasio-bold.ttf (see NOTES.md).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cv2, numpy as np
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
def square(im,top,bot,blend):
    H,W=im.shape[:2]; im=im.astype(np.float32); t=im[:top]; b=im[H-bot-blend:]
    out=np.zeros((top+bot,W,3),np.float32); out[:top]=t; out[top:]=b[blend:]
    a=np.linspace(0,1,blend)[:,None,None]; out[top-blend:top]=t[top-blend:top]*(1-a)+b[:blend]*a
    return np.clip(out,0,255).astype(np.uint8)
# --- rival plates ---
A=os.path.join(ROOT,'art/arena/tiles/'); PS=150
sets={'velvet':['spade','fleur','diamond','heart','rose'],'brine':['crossed-axes','axe','shield','spear','trident'],'pixie':['lotus','strawberry','star','heart','butterfly'],'helix':['flask','radiation','dna','atom','atom2'],'marrow':['skull','window','sunburst','hands','cross'],'grim':['hourglass','skull','crescent','feather','raven'],'crowne':['knight','orb','crown','fleur','lion']}
rows=[np.hstack([cv2.resize(square(cv2.imread(A+f'{k}-{n}.png'),240,160,40),(PS,PS),interpolation=cv2.INTER_AREA) for n in ns]) for k,ns in sets.items()]
cv2.imwrite(os.path.join(ROOT,'art/arena/rival-plates.jpg'),np.vstack(rows),[cv2.IMWRITE_JPEG_QUALITY,80])
# --- Red Tide ---
import render as R
from blood2 import tint, streaks
from nocandle import remove_candle
SQ=205; TOP,BOT,BL=125,80,30
R.blank=square(np.clip(R.blank,0,255).astype(np.uint8),TOP,BOT,BL).astype(np.float32); R.tex=R.tex[:SQ,:SQ]; R.W=R.H=SQ; R.FSCALE=.7; R.CX2=104
im=R.im; tiles=[]
art=[(remove_candle(im[366:666,42:247].copy(),(14,86,52,184),(32,115)),(93,54,178,229)),
     (remove_candle(im[366:666,367:566].copy(),(24,90,64,186),(42,118)),(83,54,193,229)),
     (im[366:666,794:993].copy(),(14,58,140,238))]
for i,(t,box) in enumerate(art):  # her plates with their small letters; number cleared and redone
    sx=205/t.shape[1]; t=cv2.resize(t,(205,300)); x0,y0,x1,y1=int(box[0]*sx),box[1],int(box[2]*sx),box[3]
    mb=np.zeros(t.shape[:2],np.uint8); mb[y0-8:y1+12,x0-8:x1+14]=255
    clean=square(cv2.inpaint(t,mb,9,cv2.INPAINT_TELEA),TOP,BOT,BL)
    r,m=R.render(i+1,True,cx=(x0+x1)//2-6,cy=106,plate=clean); tiles.append(streaks(tint(r,m),m,100+i))
for n in range(4,31):
    t,m=R.render(n,True,cx=118,cy=106); tiles.append(streaks(tint(t,m),m,n))
TS=120
cv2.imwrite(os.path.join(ROOT,'art/arena/red-tide-tiles-sheet.jpg'),np.hstack([cv2.resize(t,(TS,TS),interpolation=cv2.INTER_AREA) for t in tiles]),[cv2.IMWRITE_JPEG_QUALITY,84])
cv2.imwrite('/tmp/sq/tide-prev.png',np.hstack([cv2.resize(t,(130,130)) for t in tiles[:8]]))
print('ok')
