#!/usr/bin/env python3
"""Make the full-cast audio for a dev page from dev/audio/script-<id>.json and dev/audio/voices.json.
Run on your own computer (needs ffmpeg and a free or paid ElevenLabs key):
    export ELEVENLABS_API_KEY=...            (Windows: set ELEVENLABS_API_KEY=...)
    python3 tools/audio/make_audio.py draft13 --dry-run      # only counts characters (= credits), spends nothing
    python3 tools/audio/make_audio.py draft13                # generates dev/audio/draft13/s0.mp3, s1.mp3 ... + index.json
    python3 tools/audio/make_audio.py draft13 --scenes 0-3   # a few scenes first, to try the voices
    python3 tools/audio/make_audio.py draft13 --mock         # no key: pitch-coded tones, to test the player
Lines already generated are cached in tools/audio/cache, so re-running costs nothing for unchanged text."""
import sys,os,json,hashlib,subprocess,argparse,urllib.request,urllib.error,shutil,math
ap=argparse.ArgumentParser();ap.add_argument('id');ap.add_argument('--dry-run',action='store_true');ap.add_argument('--mock',action='store_true');ap.add_argument('--scenes')
a=ap.parse_args()
root=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
V=json.load(open(os.path.join(root,'dev/audio/voices.json'),encoding='utf-8'));S=json.load(open(os.path.join(root,'dev/audio/script-%s.json'%a.id),encoding='utf-8'))
cache=os.path.join(root,'tools/audio/cache');os.makedirs(cache,exist_ok=True)
out=os.path.join(root,'dev/audio',a.id);
key=os.environ.get('ELEVENLABS_API_KEY','')
scenes=S['scenes']
if a.scenes:
    lo,_,hi=a.scenes.partition('-');lo=int(lo);hi=int(hi or lo);scenes=[s for s in scenes if lo<=s['s']<=hi]
def vid(sp):
    v=V['voices'].get(sp,{}).get('voice_id') or V['voices']['narrator'].get('voice_id')
    return v
chars={}
for sc in scenes:
    for u in sc['units']:
        for g in u['seg']: chars[g['sp']]=chars.get(g['sp'],0)+len(g['t'])
import re,html
def page_title():
    f=os.path.join(root,'dev',a.id+'.html')
    if not os.path.exists(f): return ''
    t=open(f,encoding='utf-8').read();m=re.search(r'<main[^>]*>.*?<h1[^>]*>(.*?)</h1>',t,re.S) or re.search(r'<h1[^>]*>(.*?)</h1>',t,re.S)
    if m: x=m.group(1)
    else:
        m=re.search(r'<title>(.*?)</title>',t,re.S);x=m.group(1).split(' | ')[0] if m else ''
    return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',x))).strip()
TITLE=page_title()
if TITLE: chars['narrator']=chars.get('narrator',0)+len(TITLE)
tot=sum(chars.values())
print('%s: %d characters to speak (about %d credits on most plans)'%(a.id,tot,tot))
for k,v in sorted(chars.items(),key=lambda x:-x[1]): print('   %-11s %6d %s'%(k,v,'' if V['voices'].get(k,{}).get('voice_id') else '(no voice_id: uses the narrator voice)' ))
if a.dry_run: sys.exit(0)
if not a.mock and not key: sys.exit('Set ELEVENLABS_API_KEY first (or use --mock to test without a key).')
if not a.mock and not vid('narrator'): sys.exit('Put at least a narrator voice_id in dev/audio/voices.json.')
def tts(sp,text,prev,nxt):
    v=vid(sp);m=V.get('model','eleven_multilingual_v2')
    h=hashlib.sha256(json.dumps([v,m,V['settings'],text,a.mock,sp if a.mock else ''],ensure_ascii=False).encode()).hexdigest()[:24]
    f=os.path.join(cache,h+'.mp3')
    if os.path.exists(f): return f
    if a.mock: # tone whose pitch depends on the speaker; length follows the text
        names=list(V['voices']);hz=180+28*names.index(sp) if sp in names else 200;d=max(.35,len(text)/16.0)
        subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','sine=frequency=%d:duration=%.2f'%(hz,d),'-af','volume=0.08','-ac','1','-ar','44100',f],check=True);return f
    body={'text':text,'model_id':m,'voice_settings':V['settings']}
    if prev: body['previous_text']=prev[-300:]
    if nxt: body['next_text']=nxt[:300]
    r=urllib.request.Request('https://api.elevenlabs.io/v1/text-to-speech/%s?output_format=mp3_44100_64'%v,data=json.dumps(body).encode(),headers={'xi-api-key':key,'Content-Type':'application/json','Accept':'audio/mpeg'})
    try: data=urllib.request.urlopen(r,timeout=120).read()
    except urllib.error.HTTPError as e: sys.exit('ElevenLabs said %s: %s'%(e.code,e.read()[:300]))
    open(f,'wb').write(data);return f
def dur(f): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]).strip())
os.makedirs(out,exist_ok=True)
sil=os.path.join(cache,'sil.mp3')
def silence(sec):
    f=os.path.join(cache,'sil%d.mp3'%int(sec*1000))
    if not os.path.exists(f): subprocess.run(['ffmpeg','-v','error','-y','-f','lavfi','-i','anullsrc=r=44100:cl=mono','-t',str(sec),'-ar','44100','-ac','1',f],check=True)
    return f
idx={'id':a.id,'mock':a.mock,'scenes':[]}
old_idx=os.path.join(out,'index.json')
if a.scenes and os.path.exists(old_idx): # a partial run keeps the scenes made earlier
    try:
        o=json.load(open(old_idx,encoding='utf-8'));done={x['s'] for x in scenes};idx['scenes']=[x for x in o.get('scenes',[]) if x['s'] not in done]
    except Exception: pass
for sc in scenes:
    parts=[];t=0.0;marks=[];lens=[]
    allsegs=[(u,g) for u in sc['units'] for g in u['seg']]
    for ui,u in enumerate(sc['units']):
        start=t
        for gi,g in enumerate(u['seg']):
            k=allsegs.index((u,g));prev=allsegs[k-1][1]['t'] if k else '';nxt=allsegs[k+1][1]['t'] if k+1<len(allsegs) else ''
            f=tts(g['sp'],g['t'],prev,nxt);parts.append(f);t+=dur(f)
            if gi<len(u['seg'])-1: parts.append(silence(.08));t+=.08
        marks.append([round(start,3),round(t,3)]);lens.append(len(u['t']))
        parts.append(silence(.3));t+=.3
    lst=os.path.join(cache,'list.txt');open(lst,'w',encoding='utf-8').write(''.join("file '%s'\n"%p.replace("'","'\\''") for p in parts))
    dst=os.path.join(out,'s%d.mp3'%sc['s'])
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',lst,'-ac','1','-ar','44100','-b:a','56k',dst],check=True)
    # use the real length of the joined file to keep marks honest
    real=dur(dst);scale=real/t if t else 1
    marks=[[round(x*scale,3),round(y*scale,3)] for x,y in marks]
    idx['scenes'].append({'s':sc['s'],'file':'s%d.mp3'%sc['s'],'u':marks,'L':lens})
    print('scene %d: %d lines, %.0fs'%(sc['s'],len(marks),real))
idx['scenes'].sort(key=lambda x:x['s'])
if TITLE: # the book title, read by the narrator before the story starts
    f=tts('narrator',TITLE,'','');dst=os.path.join(out,'title.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-ac','1','-ar','44100','-b:a','56k',dst],check=True)
    idx['title']={'file':'title.mp3','text':TITLE};print('title: %s (%.1fs)'%(TITLE,dur(dst)))
json.dump(idx,open(os.path.join(out,'index.json'),'w',encoding='utf-8'))
print('done ->',out)
