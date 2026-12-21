# Character voice clips (Raven approved these voices, 2026-12-19).
# Made with Kokoro (open voice model, Apache-2.0 licence, free for games that are sold):
#   pip install kokoro-onnx soundfile; model files from github.com/thewh1teagle/kokoro-onnx releases (model-files-v1.0)
# Run: python3 tools/voices/make_voices.py /path/to/kokoro-v1.0.onnx /path/to/voices-v1.0.bin
import sys, os, subprocess, soundfile as sf
from kokoro_onnx import Kokoro
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); OUT=os.path.join(ROOT,'audio','voices')
# voice, speed (slower on 2026-12-21: Raven couldn't follow the fast ones), pitch (1 = unchanged), echo filter
CHARS={
 'tide':  ('am_onyx',  .8, .84,'aecho=0.8:0.6:60|120:0.35|0.2,lowshelf=g=5:f=150'),
 'brine': ('am_fenrir',.82,.88,'aecho=0.8:0.5:50:0.25,lowshelf=g=4:f=160'),
 'pixie': ('af_nicole',.88,1.07,'aecho=0.8:0.5:40:0.2'),
 'velvet':('bf_emma',  .8,.94,'aecho=0.8:0.7:90|180:0.3|0.18'),
 'helix': ('bm_george',.85,.97,'aecho=0.8:0.5:30:0.2,highpass=f=120'),
 'marrow':('bf_alice', .8,.96,'aecho=0.8:0.75:140|280|420:0.35|0.22|0.12'),
 'grim':  ('bm_lewis', .75, .86,'aecho=0.8:0.6:80|160:0.25|0.15,lowpass=f=5200'),
 'crowne':('bm_fable', .8, .92,'aecho=0.8:0.6:70:0.25'),
 'you':   ('am_michael',.88,1.0,'aecho=0.8:0.4:40:0.15')}
LINES={
 'tide':  ['Crush it!','Drown in it.','The tide rises.','Nothing stands against the tide!','Crushed. As promised.','Feel the tide!'],
 'brine': ['Smash it!','Ha! Break!','Again!','Iron and bone!','Too soft!','Ha! Try this!'],
 'pixie': ['Ooh, pretty!','Wheee!','Lucky me!','Sparkle storm!','That was fun! Again?','Surprise!'],
 'velvet':['Exquisite.','Caught you.','How delicate.','Shatter, darling.','You never stood a chance, sweetheart.','Hold still, darling.'],
 'helix': ['Calculated.','Fascinating.','As predicted.','Chain reaction confirmed!','The experiment is complete.','Variable altered.'],
 'marrow':['Judgment.','Repent.','Kneel.','Let the bells toll!','Your sins are counted.','By divine right.'],
 'grim':  ['Silence.','Too slow.','From the shadows.','You never saw me.','Rest now.','Unseen.'],
 'crowne':['Bow.','How common.','Mine, naturally.','Long live the crown!','Checkmate, peasant.','As I decree.'],
 'you':   ['Keep it coming!','Nice!','There we go!','Unstoppable!','Victory! The arena is mine!','My turn!']}
KINDS=['sig','alt1','alt2','climax','win','special']
k=Kokoro(sys.argv[1],sys.argv[2]); os.makedirs(OUT,exist_ok=True)
for key,(voice,speed,pitch,fx) in CHARS.items():
    for kind,text in zip(KINDS,LINES[key]):
        a,sr=k.create(text,voice=voice,speed=speed,lang='en-us'); raw=f'/tmp/v-{key}-{kind}.wav'; sf.write(raw,a,sr)
        af=f'asetrate={sr}*{pitch},aresample={sr},atempo={1/pitch:.4f},{fx},silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-18:TP=-3:LRA=11,afade=t=in:d=0.02,areverse,afade=t=in:d=0.08,areverse,adelay=60'  # slower speech (Raven: some were too fast); soft start/end so nothing clicks
        subprocess.run(['ffmpeg','-loglevel','error','-y','-i',raw,'-af',af,'-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','56k',os.path.join(OUT,f'{key}-{kind}.mp3')],check=True)
print('done', len(os.listdir(OUT)))
