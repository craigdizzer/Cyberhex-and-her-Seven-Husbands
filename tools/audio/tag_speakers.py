#!/usr/bin/env python3
"""Split a dev draft page into sentence units (same rules as dev/listen.js) and tag who speaks each part.
Usage: python3 tools/audio/tag_speakers.py dev/draft13.html [more pages]  ->  dev/audio/script-<id>.json
Speakers: narrator, cyberhex, the husbands, the allies, the family, and 'extra' when it cannot tell.
Check the report it prints, and fix any wrong tag by editing the JSON ("sp") - the generator uses it as is."""
import re,sys,os,json,html
from html.parser import HTMLParser
SLOT={'Cyberhex':'cyberhex','Corey':'corey','Ivan':'ivan','Ryan':'ryan','Chris':'chris','Justin':'justin','Ricky':'ricky','Ricky Horror':'ricky','Vinny':'vinny',
 'Craig':'craig','Wandlewolf':'wandlewolf','Englio':'englio','Yulia':'yulia','Coma':'coma','Henrik':'henrik','Kirsten':'kirsten','Anders':'anders',
 'Lorna':'lorna','Tita Lorna':'lorna','Isabella':'isabella','Maribel':'maribel','Michael':'michael','Ernesto':'ernesto'}
BLOCK=re.compile(r'^(p|div|li|h[1-6]|blockquote)$')
class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True); s.scenes=[]; s.cur=None; s.blk=None; s.skip=0; s.span=None
    def handle_starttag(s,t,a):
        a=dict(a)
        if t=='article' and 'scene' in (a.get('class') or '').split() and s.cur is None: s.cur=[]; return
        if s.cur is None: return
        if t in('figure','script','style'): s.skip+=1
        if BLOCK.match(t) and not s.skip: s.blk={'text':'','names':[]}
        if t=='span' and s.blk is not None and re.match(r'n[chgf]\b',a.get('class') or ''): s.span=(len(s.blk['text']),)
    def handle_endtag(s,t):
        if s.cur is None: return
        if t in('figure','script','style'): s.skip=max(0,s.skip-1)
        if t=='span' and s.span and s.blk is not None:
            st=s.span[0];nm=s.blk['text'][st:]; sl=SLOT.get(nm.strip())
            if sl: s.blk['names'].append((st,len(s.blk['text']),sl))
            s.span=None
        if BLOCK.match(t) and s.blk is not None:
            if s.blk['text'].strip(): s.cur.append(s.blk)
            s.blk=None
        if t=='article': s.scenes.append(s.cur); s.cur=None
    def handle_data(s,d):
        if s.cur is not None and s.blk is not None and not s.skip: s.blk['text']+=d
VERBS=r'said|says|asked|asks|replied|replies|whispered|muttered|called|announced|shouted|added|answered|groaned|sighed|suggested|declared|snapped|offered|noted|continued|protested|admitted|demanded|warned|mumbled|murmured|laughed|grinned|yelled|cried|exclaimed|observed|remarked|explained|insisted|began|interrupted|agreed|nodded|whined|growled|hissed|chuckled|stated|proposed|corrected|confirmed|reminded|wondered|pointed out|said quietly|deadpanned|countered|offered'
PREP=('to','at','with','toward','towards','for','of','from','told','asked','by','beside','behind','near','than','and')
OPEN='“"';CLOSE='”"'
def quote_mask(t):
    m=[False]*len(t);inq=False
    for i,c in enumerate(t):
        if c=='“': inq=True;m[i]=True;continue
        if c=='”': m[i]=True;inq=False;continue
        if c=='"': inq=not inq;m[i]=True;continue
        m[i]=inq
    return m
def split_units(t):  # port of dev/listen.js, returns [(start,end)]
    out=[];i=0;L=len(t)
    while i<L:
        while i<L and t[i].isspace(): i+=1
        if i>=L: break
        j=i
        while j<L:
            c=t[j]
            if c=='\n': break
            if c in '.!?…':
                k=j+1
                while k<L and t[k] in '"”’\')]*': k+=1
                if k>=L or t[k].isspace(): j=k;break
                j=k-1
            j+=1
        end=min(j,L)
        if re.search(r'[A-Za-z0-9]',t[i:end]): out.append((i,end))
        i=end
    return out
def narr_speaker(b,mask,last=False):
    """name that does something/says something in the non-quoted part of a block"""
    t=b['text'];names=[n for n in b['names'] if not mask[n[0]]]
    if not names: return None,None
    for (s,e,sl) in names: # name + speech verb / speech verb + name
        after=t[e:e+30];before=t[max(0,s-25):s]
        if re.match(r'\s*(?:\w+ly\s+)?(?:%s)\b'%VERBS,after,re.I) or re.search(r'\b(?:%s)\s+(?:\w+\s+)?$'%VERBS,before,re.I): return sl,'tag'
    for (s,e,sl) in (reversed(names) if last else names): # subject: starts the narration or follows a closing quote, and not an object
        pre=t[:s].rstrip()
        if not pre or pre[-1] in '”".!?\n' or (pre[-1]==',' and mask[max(0,len(pre)-2)]) :
            return sl,'beat'
    return None,None
def tag(scenes):
    rep={'tag':0,'beat':0,'alt':0,'unk':0}
    res=[]
    for sc in scenes:
        units=[];hist=[];prevbeat=None;recent=[]
        lines=[]
        for b in sc:
            mask=quote_mask(b['text']);hasq=any(mask)
            only=hasq and not re.search(r'[A-Za-z]',''.join(c for c,m in zip(b['text'],mask) if not m))
            sp=None;conf=None
            if hasq:
                sp,conf=narr_speaker(b,mask)
                if not sp and prevbeat: sp,conf=prevbeat,'beat'
                if not sp and len(hist)>=2 and hist[-2]!=hist[-1]: sp,conf=hist[-2],'alt'
                if not sp:
                    cand=[r for r in recent if not hist or r!=hist[-1]]
                    if cand: sp,conf=cand[0],'alt'
                if not sp: sp,conf='extra','unk'
                rep[conf]+=1
                if not hist or hist[-1]!=sp or True: hist.append(sp)
                prevbeat=None
            else:
                s2,c2=narr_speaker(b,mask,True); prevbeat=s2 if s2 and len(b['text'])<160 else None
                if not s2 : prevbeat=None
            for (ns,ne,nsl) in sorted([n for n in b['names'] if not mask[n[0]]]):
                if nsl in recent: recent.remove(nsl)
                recent.insert(0,nsl)
            lines.append((b,mask,sp,conf))
        # build scene string with \n between blocks and a per-char speaker map
        full='';cmap=[]
        for k,(b,mask,sp,conf) in enumerate(lines):
            if k: full+='\n';cmap.append(('narrator',None))
            for c,m in zip(b['text'],mask): cmap.append((sp if m else 'narrator',conf if m else None))
            full+=b['text']
        us=[]
        for (a,e) in split_units(full):
            segs=[];
            for ch,(who,cf) in zip(full[a:e],cmap[a:e]):
                if ch in '“”"' : continue
                if segs and segs[-1]['sp']==who: segs[-1]['t']+=ch
                else: segs.append({'sp':who,'t':ch})
            segs=[{'sp':g['sp'],'t':re.sub(r'\s+',' ',g['t']).strip()} for g in segs if re.search(r'[A-Za-z0-9]',g['t'])]
            cf=[c for ch,(w,c) in zip(full[a:e],cmap[a:e]) if c]
            us.append({'t':re.sub(r'\s+',' ',full[a:e]).strip(),'seg':segs,**({'conf':min(cf,key=lambda x:['tag','beat','alt','unk'].index(x),default=None)} if cf else {})})
        res.append(us)
    return res,rep
def main(files):
    os.makedirs('dev/audio',exist_ok=True)
    for f in files:
        p=P();p.feed(open(f,encoding='utf-8').read())
        sc,rep=tag(p.scenes);pid=os.path.basename(f)[:-5]
        out={'id':pid,'scenes':[{'s':i,'units':u} for i,u in enumerate(sc)]}
        json.dump(out,open('dev/audio/script-%s.json'%pid,'w',encoding='utf-8'),ensure_ascii=False,indent=0)
        n=sum(len(u) for u in sc);ch=sum(len(g['t']) for u in sc for x in u for g in x['seg'])
        sp={};
        for u in sc:
            for x in u:
                for g in x['seg']: sp[g['sp']]=sp.get(g['sp'],0)+len(g['t'])
        print(pid,'scenes',len(sc),'units',n,'chars',ch,'dialogue tags',rep,'unknown%%: %.0f'%(100*rep['unk']/max(1,sum(rep.values()))))
        print('   ',', '.join('%s %d'%(k,v) for k,v in sorted(sp.items(),key=lambda x:-x[1])))
if __name__=='__main__': main(sys.argv[1:])
