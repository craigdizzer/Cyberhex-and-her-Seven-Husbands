/* Dev only: read-aloud for the draft pages. Uses the full-cast recordings (audio/<page>/) when they exist, otherwise the browser's built-in voices.
   Starts from the exact sentence at the top of the page you are on, and follows your page turns and scrolling.
   Nothing is sent anywhere except fetching the recordings from this same site. */
(function(){
'use strict';
var D=document,W=window,S=W.speechSynthesis;
if(!S||!W.SpeechSynthesisUtterance)return;
var mainEl=D.querySelector('main');if(!mainEl)return;
var secEls=[].slice.call(mainEl.querySelectorAll(':scope > article.scene'));
if(!secEls.length)return;

var st={rate:1,voice:'',follow:true,u:0,fig:1500};
try{var r0=JSON.parse(localStorage.getItem('cx-listen')||'null');if(r0){st.rate=+r0.rate||1;st.voice=r0.voice||'';if(r0.follow===false)st.follow=false;if(r0.fig!==undefined&&!isNaN(+r0.fig))st.fig=+r0.fig}}catch(e){}
function save(){try{localStorage.setItem('cx-listen',JSON.stringify({rate:st.rate,voice:st.voice,follow:st.follow,fig:st.fig}))}catch(e){}}

/* ---------- text units: one per sentence, each remembers where it sits in the page ---------- */
var units=null; // [{s:sectionIndex, t:text, node:lastTextNode, off:offsetOfLastChar}]
var secStart=[]; // first unit index of each section
function buildUnits(){
  units=[];secStart=[];
  secEls.forEach(function(el,si){
    secStart[si]=units.length;
    var segs=[],str='',lastBlock=null;
    var tw=D.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
      for(var p=n.parentNode;p&&p!==el;p=p.parentNode){var tn=p.nodeName;if(tn==='FIGURE'||tn==='SCRIPT'||tn==='STYLE')return NodeFilter.FILTER_REJECT}
      return n.nodeValue?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}});
    var n;while((n=tw.nextNode())){
      var blk=n.parentNode;while(blk&&blk!==el&&!/^(P|DIV|LI|H[1-6]|BLOCKQUOTE)$/.test(blk.nodeName))blk=blk.parentNode;
      if(lastBlock!==null&&blk!==lastBlock){segs.push({node:null,start:str.length,len:1});str+='\n'}
      lastBlock=blk;segs.push({node:n,start:str.length,len:n.nodeValue.length});str+=n.nodeValue}
    // cut into sentences
    var i=0,L=str.length;
    while(i<L){
      while(i<L&&/\s/.test(str[i]))i++;if(i>=L)break;
      var j=i;
      while(j<L){var c=str[j];
        if(c==='\n'){break}
        if(c==='.'||c==='!'||c==='?'||c==='…'){var k=j+1;while(k<L&&/["”’')\]*]/.test(str[k]))k++;
          if(k>=L||/\s/.test(str[k])){j=k;break}j=k-1}
        j++}
      var end=Math.min(j,L);var raw=str.slice(i,end);var text=raw.replace(/\s+/g,' ').trim();
      if(text&&/[A-Za-z0-9]/.test(text)){
        var e=end-1;while(e>i&&/\s/.test(str[e]))e--;
        var pos=at(segs,e),sp=at(segs,i);if(pos)units.push({s:si,t:text,node:pos.node,off:pos.off,sn:sp?sp.node:null,so:sp?sp.off:0})}
      i=end}
  });
  // a picture belongs after the last sentence that comes before it in the page
  [].forEach.call(mainEl.querySelectorAll('article.scene figure'),function(f){
    var last=-1;for(var q=0;q<units.length;q++){if(f.compareDocumentPosition(units[q].node)&2)last=q;else break}
    if(last>=0)(units[last].figs=units[last].figs||[]).push(f)});
}
function at(segs,idx){ // map a character index to a text node and offset
  for(var q=0;q<segs.length;q++){var g=segs[q];if(idx>=g.start&&idx<g.start+g.len){return g.node?{node:g.node,off:idx-g.start}:null}}return null}
function rectOf(u){ // client rect of the last character of a unit, or null if it can't be measured
  try{if(!u.node.isConnected)return null;
    var rg=D.createRange();var off=Math.min(u.off,Math.max(0,u.node.nodeValue.length-1));
    rg.setStart(u.node,off);rg.setEnd(u.node,off+1);var rs=rg.getClientRects();
    for(var i=0;i<rs.length;i++)if(rs[i].width>0||rs[i].height>0)return rs[i];
    var b=rg.getBoundingClientRect();return(b.width||b.height)?b:null}catch(e){return null}}

function startRectOf(u){ // client rect of the first character of a unit
  try{if(!u.sn||!u.sn.isConnected)return rectOf(u);
    var rg=D.createRange();var off=Math.min(u.so,Math.max(0,u.sn.nodeValue.length-1));
    rg.setStart(u.sn,off);rg.setEnd(u.sn,off+1);var rs=rg.getClientRects();
    for(var i=0;i<rs.length;i++)if(rs[i].width>0||rs[i].height>0)return rs[i];
    var b=rg.getBoundingClientRect();return(b.width||b.height)?b:rectOf(u)}catch(e){return rectOf(u)}}
function breakShare(u,bits,p0,p1){ // roughly how much of the sentence sits on its first page (0..1), by line fragments
  try{var rg=D.createRange();rg.setStart(u.sn||u.node,u.sn?u.so:0);rg.setEnd(u.node,Math.min(u.off+1,u.node.nodeValue.length));
    var rs=rg.getClientRects(),a=0,t=0;
    for(var i=0;i<rs.length;i++){if(!(rs[i].width>0))continue;t+=rs[i].width;if(pageOfRect(rs[i],bits)===p0)a+=rs[i].width}
    return t?Math.max(.1,Math.min(.9,a/t)):.5}catch(e){return .5}}

/* ---------- where the reader is ---------- */
function reader(){return W.CCReader&&W.CCReader.state?W.CCReader:null}
function isScroll(){var R=reader();try{return !R||R.state().mode==='scroll'||!D.querySelector('.pg-inner')||!D.body.classList.contains('paged')}catch(e){return true}}
function pagerBits(){var inner=D.querySelector('.pg-inner'),R=reader();if(!inner||!R)return null;
  var pages=R.state().pages||1;var step=(inner.scrollWidth+40)/pages;return{inner:inner,step:step,pages:pages}}
function pageOfRect(r,bits){var il=bits.inner.getBoundingClientRect().left;return Math.max(0,Math.min(bits.pages-1,Math.floor((r.left+r.width/2-il)/bits.step)))}
var TOP=62; // below the top bar
function unitHere(){ // first sentence that ends on the page, or the first one on screen when scrolling
  if(!units||!units.length)return 0;var R=reader();
  if(!isScroll()){var bits=pagerBits();
    if(bits){var cur=R.state().page;
      for(var i=0;i<units.length;i++){var r=startRectOf(units[i]);if(r&&pageOfRect(r,bits)===cur)return i}
      for(var i2=0;i2<units.length;i2++){var r2=rectOf(units[i2]);if(r2&&pageOfRect(r2,bits)===cur)return i2}}
    return 0}
  for(var j=0;j<units.length;j++){var q=rectOf(units[j]);if(q&&q.bottom>TOP+4&&q.top<W.innerHeight)return j}
  return 0}
function key(){var R=reader();if(!R)return '';try{return isScroll()?'y'+Math.round(W.pageYOffset/30):'p'+R.state().page}catch(e){return ''}}
var turnTimer=null;
function unitDur(i){var u=units[i];if(usingAudio&&cast&&cast.by[u.s]){var sc=cast.by[u.s],k=i-secStart[u.s];if(sc.u[k])return Math.max(.5,(sc.u[k][1]-sc.u[k][0])/(st.rate||1))}
  return Math.max(.8,u.t.length/(13*(st.rate||1)))}
function showUnit(i){ // bring the sentence being read into view: its first page now, the next page part-way through
  clearTimeout(turnTimer);
  if(Date.now()-touched<3000&&key()!==lastKey)return; // you just moved: don't fight you, the watcher will pick it up
  if(!st.follow)return;var u=units[i],R=reader();if(!u||!R)return;var r=rectOf(u);if(!r)return;
  try{
    if(!isScroll()){var bits=pagerBits();if(!bits)return;
      var sr=startRectOf(u)||r,p0=pageOfRect(sr,bits),p1=pageOfRect(r,bits);
      if(p0!==R.state().page&&R.go)R.go(p0);
      if(p1>p0&&R.go){var f=breakShare(u,bits,p0,p1),tk=token;
        turnTimer=setTimeout(function(){if(tk!==token||!playing||paused||!st.follow)return;if(Date.now()-touched<3000)return;try{R.go(p1);lastKey=key()}catch(e){}},unitDur(i)*f*1000)}}
    else if(r.top>W.innerHeight*0.7||r.top<TOP){W.scrollTo(0,W.pageYOffset+r.top-W.innerHeight*0.3)}
  }catch(e){}
  lastKey=key();
}

/* ---------- full-cast recordings (made by tools/audio/make_audio.py) ---------- */
var pageId=(W.location.pathname.split('/').pop()||'').replace(/\.html$/,''),cast=null,castBad={},A=new Audio(),curScene=-1,tick=null,castTk=0,usingAudio=false;
A.preload='auto';
function loadCast(){
  if(!pageId||!W.fetch)return;
  fetch('audio/'+pageId+'/index.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():null}).then(function(j){
    if(!j||!j.scenes||!j.scenes.length)return;
    cast={by:{},mock:!!j.mock,title:j.title||null};j.scenes.forEach(function(sc){cast.by[sc.s]=sc});
    if(root&&vsel)fillVoices()}).catch(function(){})}
function castOK(si){ // the recording must match the text on the page, line by line
  var sc=cast&&cast.by[si];if(!sc)return false;if(castBad[si]!==undefined)return !castBad[si];
  if(!units)buildUnits();
  var a=secStart[si],b=(si+1<secStart.length)?secStart[si+1]:units.length,ok=(b-a)===sc.u.length;
  for(var k=0;ok&&k<sc.u.length;k++)if(units[a+k].t.length!==sc.L[k])ok=false;
  castBad[si]=!ok;return ok}
function castMode(){return !!cast&&st.voice==='__cast'}
function castGo(si,k,tk){
  var sc=cast.by[si];castTk=tk;usingAudio=true;S.cancel();
  var kc=-1;st.u=secStart[si]+k;showUnit(st.u);info.textContent='Reading section '+(units[st.u].s+1)+' of '+secEls.length+(cast.mock?' (test tones)':'');
  function begin(){A.playbackRate=st.rate;try{A.currentTime=sc.u[k][0]}catch(e){}var p=A.play();if(p&&p.catch)p.catch(function(){})}
  if(curScene!==si){curScene=si;A.onloadedmetadata=function(){A.onloadedmetadata=null;begin()};A.src='audio/'+pageId+'/'+sc.file;A.load()}else begin();
  A.onended=function(){if(tk!==castTk||tk!==token)return;usingAudio=false;clearInterval(tick);
    function nextScene(){if(tk!==token)return;
      if(si+1>=secEls.length){stop();info.textContent='Finished';return}
      st.u=secStart[si+1];
      if(castOK(si+1))castGo(si+1,0,tk);else speakUnit(tk)}
    var li=secStart[si]+sc.u.length-1;
    if(units[li]&&units[li].figs&&st.fig&&!figDone[li])figBreak(li,tk,nextScene);else nextScene()};
  clearInterval(tick);
  tick=setInterval(function(){if(tk!==castTk||tk!==token){clearInterval(tick);return}
    var t=A.currentTime,j=0;for(var q=0;q<sc.u.length;q++){if(t+0.02>=sc.u[q][0])j=q;else break}
    if(j!==kc&&!A.paused){kc=j;var ni=secStart[si]+j;if(ni!==st.u){st.u=ni;showUnit(st.u)}}
    var cj=secStart[si]+j,cu=units[cj];
    if(!A.paused&&!figHold&&cu&&cu.figs&&st.fig&&!figDone[cj]&&t>=sc.u[j][1]-0.05){
      figHold=true;A.pause();figBreak(cj,tk,function(){figHold=false;if(tk===token&&!paused)A.play()})}},60)}

/* ---------- pictures: a short pause so you can look ---------- */
var figDone={},figT=null,figHold=false;
function showFig(f){
  if(!st.follow)return;var R=reader();if(!R)return;var el=f.querySelector('img')||f,r=el.getBoundingClientRect();if(!(r.width||r.height))return;
  try{if(!isScroll()){var bits=pagerBits();if(bits){var want=pageOfRect(r,bits);if(want!==R.state().page&&R.go)R.go(want)}}
    else if(r.top<TOP||r.bottom>W.innerHeight)W.scrollTo(0,W.pageYOffset+r.top-W.innerHeight*0.2)}catch(e){}
  lastKey=key()}
function figBreak(i,tk,cont){ // a picture follows sentence i: bring it into view, wait a moment, carry on
  var u=units[i];if(!u||!u.figs||!st.fig||figDone[i]){cont();return false}
  figDone[i]=true;showFig(u.figs[0]);clearTimeout(figT);
  figT=setTimeout(function(){if(tk!==token||!playing)return;cont()},st.fig*u.figs.length);return true}
function titleText(){var h=D.querySelector('main header.title h1')||D.querySelector('main h1')||D.querySelector('h1');return h?h.textContent.replace(/\s+/g,' ').trim():''}
function playTitle(tk,cont){ // read the book title first when starting from the very beginning
  var text=titleText();if(!text){cont();return}
  if(castMode()){
    if(!(cast.title&&cast.title.file)){cont();return}
    curScene=-1;usingAudio=true;info.textContent='Title';A.onloadedmetadata=null;A.playbackRate=st.rate;
    A.onended=function(){if(tk!==token)return;usingAudio=false;setTimeout(function(){if(tk===token&&playing)cont()},350)};
    A.src='audio/'+pageId+'/'+cast.title.file;var p=A.play();if(p&&p.catch)p.catch(function(){});return}
  usingAudio=false;info.textContent='Title';
  var ut=new SpeechSynthesisUtterance(text),v=pick();if(v){ut.voice=v;ut.lang=v.lang}else ut.lang='en-GB';ut.rate=st.rate;
  ut.onend=function(){if(tk===token&&playing)setTimeout(function(){if(tk===token&&playing)cont()},350)};
  ut.onerror=function(e){if(e.error==='canceled'||e.error==='interrupted')return;if(tk===token&&playing)cont()};S.speak(ut)}

/* ---------- speech ---------- */
var lastKey='',touched=0,playing=false,paused=false,token=0;
function voices(){return S.getVoices().filter(function(v){return /^en/i.test(v.lang)})}
function pick(){var vs=voices();for(var i=0;i<vs.length;i++)if(vs[i].voiceURI===st.voice)return vs[i];
  return vs.filter(function(v){return /en[-_]GB/i.test(v.lang)})[0]||vs[0]||null}
function speakParts(t){ // keep each utterance short so mobile browsers don't cut it off
  if(t.length<=240)return[t];var out=[],cur='';t.split(/\s+/).forEach(function(w){if((cur+' '+w).length>200&&cur){out.push(cur);cur=w}else cur=cur?cur+' '+w:w});if(cur)out.push(cur);return out}
function speakUnit(tk){
  if(tk!==token)return;
  if(st.u>=units.length){stop();info.textContent='Finished';return}
  var u=units[st.u];
  if(castMode()&&st.u===secStart[u.s]&&castOK(u.s)){castGo(u.s,0,tk);return}
  usingAudio=false;showUnit(st.u);
  info.textContent='Reading section '+(u.s+1)+' of '+secEls.length;
  var parts=speakParts(u.t),pi=0;
  (function next(){
    if(tk!==token)return;
    if(pi>=parts.length){var i0=st.u,go=function(){st.u++;speakUnit(tk)};if(units[i0].figs&&st.fig&&!figDone[i0])figBreak(i0,tk,go);else go();return}
    var ut=new SpeechSynthesisUtterance(parts[pi++]);var v=pick();if(v){ut.voice=v;ut.lang=v.lang}else ut.lang='en-GB';
    ut.rate=st.rate;ut.onend=next;ut.onerror=function(e){if(e.error==='canceled'||e.error==='interrupted')return;next()};
    S.speak(ut)})();
}
function play(from){
  token++;S.cancel();A.pause();clearInterval(tick);usingAudio=false;if(!units)buildUnits();if(!units.length)return;
  st.u=(typeof from==='number')?from:(sel.value==='-1'?unitHere():secStart[+sel.value]||0);
  playing=true;paused=false;lastKey=key();figDone={};figHold=false;clearTimeout(figT);ui();
  var tk=token;function go(){if(tk!==token)return;var cu=units[st.u];if(castMode()&&cu&&castOK(cu.s))castGo(cu.s,st.u-secStart[cu.s],tk);else speakUnit(tk)}
  if(st.u===0)playTitle(tk,go);else go()}
function stop(){token++;clearTimeout(turnTimer);clearTimeout(figT);figHold=false;S.cancel();A.pause();clearInterval(tick);usingAudio=false;playing=false;paused=false;ui()}
function pause(){if(!playing)return;if(usingAudio){if(paused){A.play();paused=false}else{A.pause();paused=true}}
  else if(paused){S.resume();paused=false}else{S.pause();paused=true}ui()}
function jump(d){if(!playing)return;var s=units[st.u].s+d;if(s<0||s>=secEls.length)return;play(secStart[s])}

/* ---------- interface ---------- */
var css=D.createElement('style');css.textContent=
'#lsn{position:fixed;right:12px;top:calc(60px + env(safe-area-inset-top,0px));z-index:60;display:flex;flex-direction:column;align-items:flex-end;font:14px/1.3 system-ui,sans-serif;color:#f1dfe6}'+
'#lsn button,#lsn select{font:inherit;color:inherit;background:#1a1019;border:1px solid #5a2a38;border-radius:8px;padding:.45em .7em;min-height:38px}'+
'#lsn button:hover,#lsn button:focus-visible{border-color:#ff5c7a;outline:none}'+
'#lsn .tog{border-radius:999px;background:#2a1220;box-shadow:0 2px 10px #0008}'+
'#lsn .pn{display:none;margin-top:8px;padding:10px;background:#0c080e;border:1px solid #5a2a38;border-radius:12px;width:min(300px,calc(100vw - 24px));box-shadow:0 4px 18px #000a}'+
'#lsn.open .pn{display:block}#lsn .row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0}'+
'#lsn label{display:flex;flex-direction:column;gap:2px;font-size:12px;opacity:.85;flex:1;min-width:110px}#lsn .inf{font-size:12px;opacity:.8}'+
'#lsn.in{position:static;display:block;color:inherit;font:inherit;margin:0}'+
'#lsn.in .tog{display:none}'+
'#lsn.in .pn{display:block;margin:0;padding:0;background:none;border:0;box-shadow:none;width:auto}'+
'#lsn.in button,#lsn.in select{background:transparent;color:inherit;border-color:var(--ui-line,#5a2a38)}'+
'#lsn.in select{max-width:100%}'+
'@media print{#lsn{display:none}}';
D.head.appendChild(css);
var root=D.createElement('div');root.id='lsn';root.style.visibility='hidden';
root.innerHTML='<button type="button" class="tog" aria-expanded="false">🎧 Listen</button>'+
'<div class="pn" role="group" aria-label="Read aloud">'+
'<div class="row"><button type="button" data-a="play" aria-label="Play">▶ Play</button><button type="button" data-a="pause" aria-label="Pause">Pause</button><button type="button" data-a="stop" aria-label="Stop">Stop</button>'+
'<button type="button" data-a="prev" aria-label="Previous section">◀ Prev</button><button type="button" data-a="next" aria-label="Next section">Next ▶</button></div>'+
'<div class="row"><label>Start at<select id="lsn-s"><option value="-1">Where I am now</option></select></label><label>Speed<select id="lsn-r"></select></label></div>'+
'<div class="row"><label>Voice<select id="lsn-v"></select></label><label>Pause at pictures<select id="lsn-p"><option value="0">Off</option><option value="1500">Short</option><option value="3000">Long</option></select></label></div>'+
'<div class="row"><label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" id="lsn-f"> Turn pages as it reads</label></div>'+
'<div class="inf" id="lsn-i" aria-live="polite">Uses your device voices</div></div>';
var sel,info,vsel,rsel,tog;
function ui(){var b=root.querySelector('[data-a=play]');b.textContent=playing?'↻ Restart':'▶ Play';
  root.querySelector('[data-a=pause]').textContent=paused?'Resume':'Pause';tog.textContent=(playing&&!paused?'🔊 ':'🎧 ')+'Listen';
  var aa=D.querySelector('button[aria-label="Reader settings"]');if(aa)aa.textContent=(playing&&!paused?'🔊 ':'')+'Aa'}
function fillVoices(){var vs=voices();vsel.innerHTML='';
  vs.forEach(function(v){var o=D.createElement('option');o.value=v.voiceURI;o.textContent=v.name+' ('+v.lang+')';vsel.appendChild(o)});
  var o0=D.createElement('option');o0.value='';o0.textContent='Device default';vsel.insertBefore(o0,vsel.firstChild);
  var c=pick();vsel.value=c?c.voiceURI:'';
  if(cast){var oc=D.createElement('option');oc.value='__cast';oc.textContent='Full cast: narrator and character voices';vsel.insertBefore(oc,vsel.firstChild);
    if(st.voice===''||st.voice==='__cast'){st.voice='__cast';vsel.value='__cast'}}
  if(!playing)info.textContent=castMode()?'Full cast recording':(vs.length?'Uses your device voices':'Using your device\'s default voice')}
function build(){
  D.body.appendChild(root);sel=root.querySelector('#lsn-s');info=root.querySelector('#lsn-i');vsel=root.querySelector('#lsn-v');rsel=root.querySelector('#lsn-r');tog=root.querySelector('.tog');
  secEls.forEach(function(a,i){var o=D.createElement('option');o.value=i;o.textContent='Section '+(a.getAttribute('data-section')||(i+1));sel.appendChild(o)});
  [0.8,0.9,1,1.1,1.25,1.5,1.75].forEach(function(r){var o=D.createElement('option');o.value=r;o.textContent=r+'×';rsel.appendChild(o)});rsel.value=st.rate;
  var psel=root.querySelector('#lsn-p');psel.value=String(st.fig);if(psel.value!==String(st.fig))psel.value='1500';psel.onchange=function(){st.fig=+psel.value;save()};
  var fb=root.querySelector('#lsn-f');fb.checked=st.follow;fb.onchange=function(){st.follow=fb.checked;save()};
  setTimeout(fillVoices,600);setTimeout(fillVoices,2000);
  fillVoices();if(S.onvoiceschanged!==undefined)S.onvoiceschanged=fillVoices;
  sel.onchange=function(){if(playing)play()};
  rsel.onchange=function(){st.rate=+rsel.value;save();A.playbackRate=st.rate;if(playing&&!usingAudio)play(st.u)};
  vsel.onchange=function(){st.voice=vsel.value;save();if(playing)play(st.u);else if(!playing)info.textContent=castMode()?'Full cast recording':'Uses your device voices'};
  tog.onclick=function(){var o=root.classList.toggle('open');tog.setAttribute('aria-expanded',o)};
  root.addEventListener('click',function(e){var a=e.target.getAttribute&&e.target.getAttribute('data-a');
    if(a==='play')play();else if(a==='pause')pause();else if(a==='stop')stop();else if(a==='prev')jump(-1);else if(a==='next')jump(1)});
  D.addEventListener('keydown',function(e){if(e.key==='Escape'&&playing)stop()});
  W.addEventListener('pagehide',function(){S.cancel()});
  ['pointerdown','touchstart','wheel','keydown'].forEach(function(ev){D.addEventListener(ev,function(e){if(!root.contains(e.target))touched=Date.now()},true)});
  setInterval(function(){ // you turned the page or scrolled: carry on from the top of where you are
    if(!playing||paused)return;var k=key();if(!k||k===lastKey)return;
    if(Date.now()-touched<3000)play(unitHere());else lastKey=k},400);
  dock(0);ui();loadCast();
}
/* put Listen inside the reader's settings panel (Aa), so nothing floats over the text; fall back to the floating button if the panel never appears */
function dock(n){var pS=D.querySelector('.pnl[aria-label="Reader settings"]');
  if(!pS){if(n<40)setTimeout(function(){dock(n+1)},100);else root.style.visibility='';return}
  var rs=pS.querySelector('[data-a=reset]'),ref=rs?rs.parentNode:null;
  var h=D.createElement('h3');h.textContent='Listen';pS.insertBefore(h,ref);pS.insertBefore(root,ref);
  root.classList.add('in','open');root.style.visibility='';
  root.addEventListener('click',function(e){var a=e.target.getAttribute&&e.target.getAttribute('data-a');
    if(a==='play'){var x=pS.querySelector('.x');if(x)x.click()}}); // start reading and get the panel out of the way
}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',build);else build();
})();
