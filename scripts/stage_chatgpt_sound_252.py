#!/usr/bin/env python3
"""Targeted #252 legacy rendering fence and read-only voice handoff, no account storage writes."""
import sys
from pathlib import Path

def patch_file(path,replacements):
 s=path.read_bytes().decode('utf-8')
 nl='\r\n' if '\r\n' in s else '\n'
 for old,new in replacements:
  a=old.replace('\n',nl); b=new.replace('\n',nl)
  if s.count(a)!=1: raise ValueError('Expected exactly one anchor: '+old[:90])
  s=s.replace(a,b,1)
 path.write_bytes(s.encode('utf-8'))

def main(runtime):
 p=runtime/'studio.mjs'
 s=p.read_bytes().decode('utf-8')
 a=s.index('Narrate my storyboard using Caden.');b=s.index('</textarea>',a)
 c=s.index('Requires a chat with cloud rendering tools;');old_requirement=s[c:s.index('</p>',c)]
 old=s[a:b]
 new='Prepare a private native ChatGPT Sound narration draft for my selected storyboard. Reverify the exact original source and show the authored spoken words, shot scope, and proposed timings for my approval. Do not generate until I approve. Use only native ChatGPT Sound on my existing plan, pin the exact stock voice before rendering, preserve WAV and continuation, and verify every spoken word. If Sound is unavailable or a word differs, stop at draft. No legacy TTS, other provider, paid API, automatic generation, editing, Save, Lock, or replacement of existing approved audio.'
 patch_file(p,[(old,new),('Hear your story with Caden','Prepare narration with ChatGPT Sound'),(old_requirement,'Requires actual Sound availability in ChatGPT. If unavailable, keep the prompt as a draft; do not switch voice engines.'),('Caden is a synthetic preset using','Historical Caden recordings used'),("import {renderSpeech} from './voice/runtime.mjs';\n",''),('render:(text,env)=>renderSpeech(env.PLOTPICKLE_WORKSPACE_VOICE_WASM,text)','render:()=>{throw Error("Legacy voice generation retired; use native ChatGPT Sound")}'),('const voice=narrationAvailable(env);','const voice=false; // Native Sound draft only, never mount legacy generation UI.')])
 # Reject old direct clip requests before reading or rendering any creator data. Existing video/plan/read paths remain available.
 patch_file(runtime/'voice/workspace-voice-http.mjs',[("if(!req.headers.get('content-type')?.startsWith('application/json'))return json(415,{status:'JSON_REQUIRED'});", "if(!req.headers.get('content-type')?.startsWith('application/json'))return json(415,{status:'JSON_REQUIRED'});\n  if(url.pathname.split('/').at(-1)==='clip')return json(410,{status:'LEGACY_VOICE_RETIRED',message:'Prepare a native ChatGPT Sound draft; no alternate speech renderer.'});")])
 patch_file(runtime/'storyboard-verticals.mjs',[("Listen to the story with Caden.","Prepare an exact native ChatGPT Sound voice draft."),("For Caden, use Narration.","For a native Sound draft, use Narration."),("Caden II · Table Read","ChatGPT Sound · Table Read"),("Hear one scene with a different synthetic voice for each character. Caden narration is unchanged.","Plan distinct stock character voices using native ChatGPT Sound only. Existing recordings are preserved."),("Copy the prompt to PlotPickle Studio in a ChatGPT Work session with cloud execution.","Copy the draft to ChatGPT with Sound selected and review before sending."),("Caden II prompt","ChatGPT Sound prompt"),("Use Caden II in PlotPickle Studio to make a private multi-voice table read of the scene I select or supply. Keep source dialogue unchanged and return a WAV.","Prepare an unsent native ChatGPT Sound table-read request for the exact scene I select. Show attributed exact words and stock voice selections for approval. No generation until explicitly approved, no legacy TTS, paid API, or fallback. Verify each original WAV and exact words; failed dialogue remains draft."),("Narrated preview is unavailable in this workspace. You can still use the Caden prompt in ChatGPT.","Native Sound generation takes place in ChatGPT after approval. This workspace prepares a draft only.")])
 patch_file(runtime/'storyboard-review-v7.mjs',[("Hear the selected mini-block or prepare a separate Caden II table read. This does not add sound to the cut.","Prepare an exact native ChatGPT Sound narration or table-read draft. This does not add sound to the cut.")])
 print('Host generation retired; original media playback routes preserved.')
if __name__=='__main__': main(Path(sys.argv[1]))
