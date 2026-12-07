"""Original PlotPickle exercise art; no input assets. Pillow and FFmpeg."""
from PIL import Image, ImageDraw
from pathlib import Path
from math import sin
import random, subprocess
OUT=Path(__file__).resolve().parent
W,H=960,540
def scene(shot,f):
 im=Image.new('RGB',(W,H)); d=ImageDraw.Draw(im)
 for y in range(H): 
  k=y/H; d.line((0,y,W,y),fill=(int(15+35*k),int(34+47*k),int(56+51*k)))
 def poly(ps,c): d.polygon(ps,fill=c)
 def person(x,y,k,scarf,face,flip=1):
  def p(u,v):return (round(x+flip*u*k),round(y+v*k))
  def shape(pts,c):poly([p(*pt) for pt in pts],c)
  def oval(a,b,c,e,color):
   x1,y1=p(a,b);x2,y2=p(c,e);d.ellipse((min(x1,x2),y1,max(x1,x2),y2),fill=color)
  shape([(-60,179),(-54,112),(-20,81),(32,79),(68,115),(77,185)],'#132b3a')
  shape([(-25,83),(29,75),(40,93),(20,111),(-36,105)],scarf)
  shape([(-25,102),(-13,104),(-4,163),(-24,169)],scarf)
  oval(-31,-5,33,83,'#1b293c')
  shape([(-21,12),(17,10),(31,26),(43,43),(32,48),(29,64),(17,78),(-1,77),(-22,57)],face)
  shape([(-30,55),(-34,17),(-19,1),(17,0),(30,12),(29,24),(12,17),(-9,22),(-11,45),(-22,57)],'#223149')
  oval(19,32,24,37,'#162a39')
  shape([(19,59),(29,56),(27,61),(20,63)],'#603e48')
  shape([(-26,60),(-11,75),(17,77),(30,63),(26,79),(14,86),(-14,82)],'#332f41')
 for j,col in enumerate(['#294761','#264050','#1a3446']):
  rng=random.Random(j+19+shot*10)
  pts=[(i*100,round((y:=270+j*56)+rng.randrange(-52,22))) for i in range(11)]
  poly(pts+[(960,540),(0,540)],col)
 mx,my=(740,222) if shot==0 else (810,196) if shot==1 else (126,202)
 d.ellipse((mx-117,my-110,mx+117,my+113),fill='#394e5d')
 d.ellipse((mx-88,my-84,mx+88,my+87),fill='#5b605e')
 poly([(mx-28,my+105),(mx-14,my-19),(mx+17,my-19),(mx+29,my+105)],'#a8a5a0')
 d.rectangle((mx-17,my-39,mx+20,my-13),fill='#ffd589' if f<155 else '#334d60')
 poly([(mx-25,my-39),(mx+3,my-60),(mx+28,my-39)],'#233645')
 d.line((0,414,960,363),fill='#718280',width=8);d.line((0,425,960,374),fill='#132b3a',width=15)
 for i in range(5): d.line((i*225,420-i*12,i*225,540),fill='#132b3a',width=12)
 if shot==0:
  person(350,336,.79,'#c6684f','#bd806d')
  person(490,350,.71,'#63a1a7','#b58d7c',-1)
 elif shot==1: person(364,111,2.78,'#c6684f','#bd806d')
 else: person(600,106,2.84,'#63a1a7','#b58d7c',-1)
 rng=random.Random(97+shot)
 for i in range(70):
  x,y=rng.randrange(W),rng.randrange(H); x=int((x+f*(.25+i%4*.16))%W); y=int((y+f*(.46+i%3*.15))%H)
  d.point((x,y),fill=('#9eafb0' if i%2 else '#c6c1ac'))
 return im
for name,cut in [('a',72),('b',96)]:
 p=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-an','-c:v','libx264','-threads','2','-crf','23','-pix_fmt','yuv420p','-g','24','-keyint_min','24','-sc_threshold','0','-movflags','+faststart',str(OUT/f'hold-or-cut-{name}.mp4')],stdin=subprocess.PIPE)
 with p.stdin as sink:
  for f in range(180): sink.write(scene(0 if f<cut else 1 if f<144 else 2,f).tobytes())
 assert p.wait()==0
