#!/usr/bin/env python3
"""Render the three version 3.0.6 documentation diagrams as accessible SVGs.

Only documented release facts and generic product labels are included. The SVGs
are editable, and the legacy raster workflow filename is a derived export.
"""
from pathlib import Path
import math
import re
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[2]
A = ROOT / 'assets'
BG='#14131e'; PANEL='#201d2d'; CARD='#28243a'; EDGE='#504567'; TEXT='#faf8ff'; MUTED='#d0c7e0'; PURPLE='#c7b0f9'; TEAL='#a6e7d9'; TD='#213332'; TE='#59968e'; AMBER='#f4c58c'; AD='#382e24'; AE='#a77848'
class Figure:
    def __init__(self, filename, title, subtitle, width, height, desc, tag):
        self.filename=filename;self.w=width;self.h=height
        self.e=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-labelledby="title desc">',f'<title id="title">{escape(title)}</title>',f'<desc id="desc">{escape(desc)}</desc>','<defs><marker id="arrow" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0 0L8 4.5L0 9" fill="#bca8ed"/></marker><marker id="arrow-teal" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0 0L8 4.5L0 9" fill="#92d7c7"/></marker></defs>','<g font-family="Arial, Helvetica, sans-serif">']
        self.rect(2,2,width-4,height-4,BG,'#39334b',24)
        self.rect(20,20,width-40,height-40,'none','#39334b',16)
        self.text(43,69,title,35,bold=True)
        self.text(width-43,61,tag,15,color=PURPLE,bold=True,anchor='end')
        self.text(43,105,subtitle,21,color=MUTED)
    def rect(self,x,y,w,h,fill=CARD,stroke=EDGE,rx=11):
        self.e.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>')
    def text(self,x,y,t,size=18,color=TEXT,bold=False,anchor='start'):
        self.e.append(f'<text font-family="Helvetica, Arial, sans-serif" x="{x}" y="{y}" font-size="{size}" fill="{color}" font-weight="{700 if bold else 400}" text-anchor="{anchor}">{escape(t)}</text>')
    def lines(self,x,y,values,size=17,step=25,color=MUTED,anchor='start'):
        for i,t in enumerate(values):self.text(x,y+i*step,t,size,color,anchor=anchor)
    def path(self,d,color='#bca8ed',arrow=True,dash=False):
        self.e.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"'+(' stroke-dasharray="6 5"' if dash else '')+'/>')
        # Explicit vector arrowheads also render in PDF/SVG rasterizers that do not support SVG markers.
        if arrow:
            coords=[float(v) for v in re.findall(r'-?\d+(?:\.\d+)?',d)]
            x,y=coords[0],coords[1]; points=[(x,y)]; k=2
            for cmd in re.findall('[HV]',d):
                if cmd=='H':x=coords[k]
                else:y=coords[k]
                points.append((x,y));k+=1
            px,py=points[-2]; dx,dy=x-px,y-py; length=math.hypot(dx,dy)
            if length:
                ux,uy=dx/length,dy/length; bx,by=x-8*ux,y-8*uy
                self.e.append(f'<polygon points="{x},{y} {bx-4*uy},{by+4*ux} {bx+4*uy},{by-4*ux}" fill="{color}"/>')
    def box(self,x,y,w,h,title,lines=(),kind='purple',center=False,size=21):
        fill,stroke,label=(TD,TE,TEAL) if kind=='teal' else ((AD,AE,AMBER) if kind=='amber' else(CARD,EDGE,PURPLE))
        self.rect(x,y,w,h,fill,stroke); a=x+w/2 if center else x+17; anchor='middle' if center else 'start'
        self.text(a,y+29,title,size,label,bold=True,anchor=anchor)
        self.lines(a,y+54,lines,16,21,TEXT,anchor)
    def section(self,x,y,w,h,number,title,kind='purple'):
        fill,stroke=(TD,TE) if kind=='teal' else(PANEL,EDGE)
        self.rect(x,y,w,h,fill,stroke,13); self.text(x+18,y+29,number,15,PURPLE,True); self.text(x+60,y+31,title,23,TEXT,True)
    def save(self):
        self.e.extend(['</g>','</svg>']);(A/self.filename).write_text('\n'.join(self.e)+'\n',encoding='utf-8')

# 1. Human creative workflow (actual app sections, not backend architecture).
f=Figure('plotpickle-creative-workflow.svg','PlotPickle Studio 3.0.6','A conversational learning and storytelling workspace inside ChatGPT',1200,765,'Elara collaborates; Learn, Develop, Make, Edit, and Pitch are an iterative human-controlled process.','YOUR STORY. YOUR DECISIONS. YOUR CUT.')
f.rect(43,135,1114,103,CARD,EDGE,12)
f.text(65,173,'You lead. Elara collaborates.',25,bold=True)
f.text(65,206,'Critique and coaching are read-only. You choose proposals and explicitly authorize saved changes.',17,MUTED)
xs=[43,269,495,721,947]; w=210
info=[('01','Learn',['116 lessons · 17 topics','Coaching and craft']),('02','Develop',['Story, structure, Bible','Treatment, screenplay']),('03','Make',['Characters, wardrobe, world','Boards, motion, posters']),('04','Edit',['Picture, voices','Foley and music']),('05','Pitch',['Share your vision','Review and export'])]
for i,(no,t,l) in enumerate(info):
    x=xs[i];kind='teal' if i==4 else 'purple';fill,stroke=(TD,TE) if i==4 else(CARD,EDGE)
    f.rect(x,283,w,153,fill,stroke,12);f.text(x+15,311,no,14,PURPLE,True);f.text(x+15,350,t,29,TEAL if i==4 else TEXT,True);f.lines(x+15,382,l,15,25,MUTED)
    if i<4:f.path(f'M{x+w+2} 359H{xs[i+1]-4}')
f.path('M826 440V474H148V440',dash=True);f.text(487,505,'Try again · Compare choices · Learn from results',19,PURPLE,True,'middle')
f.text(43,552,'One creative process. Many formats.',25,bold=True)
for i,t in enumerate(['Book','Graphic novel','Short story','Feature film','Episodic series']):
    x=43+i*226;f.rect(x,577,210,57,PANEL,EDGE,8);f.text(x+105,613,t,18,anchor='middle',bold=True)
f.text(43,686,'51 skills · One native workspace · Optional media tools · No separate PlotPickle subscription',18,MUTED)
f.text(1157,721,'The human remains the author.',19,TEAL,True,'end');f.save()

# 2. Build/release + actual single user path. Explicitly distinguish preview distribution.
f=Figure('plotpickle-studio-architecture-workflow.svg','PlotPickle Studio','Architecture & workflow · version 3.0.6',1280,1000,'Build and release through Elara, Codex, GitHub, Plugin Creator and Sites. Storytellers use one native ChatGPT app, with account-scoped data and an experimental clean install path.','3.0.6 · DECEMBER 2026')
f.section(43,132,1194,165,'01','Build and review')
for x,t,l in [(66,'Creator / contributor',['Goal and approval']),(300,'Elara (Dot)',['Plan, review, coordinate']),(534,'Codex / Work',['Implement and test']),(768,'GitHub',['Source, PR and CI']),(1002,'Verified release',['Tested changes only'])]:f.box(x,191,210,82,t,l,center=True,size=20)
for x in [276,510,744,978]:f.path(f'M{x+2} 232H{x+19}')
f.section(43,315,1194,166,'02','Coordinated release')
for x,t,l in [(66,'Sites',['Private hosted runtime + MCP','Per-Site storage']),(456,'Plugin Creator',['Canonical private app','51 skills and app binding']),(846,'GitHub release',['ZIP + SHA-256 + README','Cloud setup preview'])]:f.box(x,374,367,87,t,l,center=True,size=22)
f.section(43,499,1194,293,'03','Use PlotPickle in ChatGPT','teal')
f.box(66,562,226,78,'Storyteller',['Your authorized account'],center=True,kind='teal',size=20)
f.path('M293 601H324',color='#92d7c7');f.rect(328,551,550,105,PANEL,TE)
f.text(603,581,'ONE NATIVE STUDIO 3.0.6',22,TEAL,True,'middle')
for x,t,l in [(341,'Navigation','Six Home choices'),(519,'Workspace','16 story surfaces'),(697,'Conversation','Elara in ChatGPT')]:
    f.rect(x,596,166,45,CARD,EDGE,7);f.text(x+83,614,t,15,TEXT,True,'middle');f.text(x+83,631,l,13,MUTED,anchor='middle')
f.path('M879 601H910',color='#92d7c7');f.box(914,562,298,78,'Hosted MCP / Sites',['Private Studio data + media'],kind='teal',center=True,size=20)
f.box(66,678,549,90,'Authorized existing installation',['Open the ChatGPT sidebar app.','Website link requires existing authorization.'],kind='teal',size=18)
f.box(631,678,581,90,'Independent cloud setup · preview',['Provision your own private Site and app.','New-account cloud acceptance is still pending.'],kind='amber',size=18)
f.section(43,810,1194,112,'04','Optional plugins and services')
for i,t in enumerate(['Sound','Creative Production','Fal','GitHub','Modem','Slack']):
    x=66+i*193;f.rect(x,865,180,39,CARD,EDGE,6);f.text(x+90,890,t,16,anchor='middle',bold=True)
f.text(43,954,'Legacy browser workspace is retained as a fallback, not a second primary product. Optional services require authorization.',17,MUTED)
f.save()

# 3. Technical layers and both feedback loops.
f=Figure('plotpickle-developer-architecture.svg','PlotPickle Studio 3.0.6','Developer architecture · one human-led creative system',1200,1060,'Human control and two distinct feedback loops. Native ChatGPT workspace and account-owned private backend, with optional integrations.','DEVELOPER ARCHITECTURE')
f.rect(43,134,1114,78,CARD,EDGE,12);f.text(65,167,'THE CREATOR',22,bold=True);f.text(65,193,'Story, creative decisions, ownership and explicit consent',18,MUTED)
f.path('M397 213V231')
f.rect(43,235,748,247,PANEL,EDGE,13);f.text(63,269,'CREATIVE CORE',23,PURPLE,True)
for i,(t,l) in enumerate([('Learn','116 lessons · 17 topics'),('Elara','51 packaged skills'),('REEL / ONCE','Fiction and life stories'),('24 Blocks','Structure and pacing'),('PPF','Source and revision truth'),('Pitch','Share your creative vision')]):
    x=63+(i%3)*240;y=288+(i//3)*70;f.box(x,y,226,62,t,[l],size=19)
f.text(417,449,'Learn → Develop → Make → Edit → Pitch',20,PURPLE,True,'middle');f.text(417,470,'Iterate, compare and decide. Never rewrite or save without authorization.',14,MUTED,anchor='middle')
f.rect(813,235,344,247,TD,TE,13);f.text(833,270,'SYSTEM EVOLUTION',21,TEAL,True)
f.lines(833,307,['Craft and education research','OSS Radar and AI developments','Opt-in feedback and experiments','Evaluate → test → review → approve','Versioned releases only'],16,28,TEXT)
f.text(833,462,'No automatic self-modification.',15,TEAL,True);f.path('M793 335H810',color='#92d7c7',dash=True);f.path('M810 417H794',color='#92d7c7',dash=True)
f.path('M600 483V505')
f.rect(43,508,1114,142,PANEL,EDGE,13);f.text(63,540,'CHATGPT NATIVE INTERFACE',23,PURPLE,True)
for x,t,l in [(63,'Navigation','Six Home choices'),(428,'Selected creative surface','Develop · Make · Edit · Share'),(793,'Native conversation','Scoped source context')]:
    f.box(x,562,344,69,t,[l],size=20)
f.path('M600 651V674')
f.rect(43,678,1114,167,TD,TE,13);f.text(63,710,'PRIVATE SITE / HOSTED MCP ENGINE',23,TEAL,True)
for x,t,l in [(63,'Account identity',['Host authentication','Account-scoped authorization']),(428,'Private Studio storage',['PPF, original media, revisions','Save / Lock truth and readback']),(793,'Scoped tools',['Source-linked review and edit','Verified detached playback'])]:
    f.box(x,727,344,99,t,l,kind='teal',size=20)
f.path('M600 846V867')
f.rect(43,870,1114,117,PANEL,EDGE,13);f.text(63,903,'OPTIONAL AUTHORIZED CAPABILITIES',22,PURPLE,True)
for i,t in enumerate(['Images','Motion','Voices','Sound / music','Editing','Community']):
    x=63+i*181;f.rect(x,924,169,43,CARD,EDGE,7);f.text(x+84,951,t,16,anchor='middle',bold=True)
f.text(43,1021,'Two feedback loops, one human purpose. Independent cloud setup preview; other AI hosts untested.',17,MUTED)
f.save()


# Optional compatibility export for existing links to the former WebP diagram.
if '--raster' in __import__('sys').argv:
    import fitz
    from PIL import Image
    name = 'plotpickle-studio-architecture-workflow'
    doc = fitz.open(str(A / (name + '.svg')))
    pdf = fitz.open('pdf', doc.convert_to_pdf())
    pix = pdf[0].get_pixmap(matrix=fitz.Matrix(1.4, 1.4), alpha=False)
    Image.frombytes('RGB', (pix.width, pix.height), pix.samples).save(A / (name + '.webp'), quality=94, method=6)
