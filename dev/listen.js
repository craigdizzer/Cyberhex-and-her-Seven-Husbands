/* Dev only: read-aloud for the draft pages, using the browser's built-in voices.
   Loads before the reader so it can capture each section's text first. Nothing is sent anywhere. */
(function(){
'use strict';
var D=document,W=window,S=W.speechSynthesis;
if(!S||!W.SpeechSynthesisUtterance)return;
var mainEl=D.querySelector('main');if(!mainEl)return;
var secs=[].slice.call(mainEl.querySelectorAll(':scope > article.scene')).map(function(a,i){
  var c=a.cloneNode(true);[].slice.call(c.querySelectorAll('figure,script,style')).forEach(function(n){n.remove()});
  return{el:a,b:[].indexOf.call(mainEl.children,a),n:a.getAttribute('data-section')||String(i+1),t:(c.textContent||'').replace(/\s+/g,' ').trim()};
}).filter(function(s){return s.t});
if(!secs.length)return;
var title=(D.querySelector('main h1')||{}).textContent||'';

var st={rate:1,voice:'',sec:0,follow:true},mem={};
try{var r=JSON.parse(localStorage.getItem('cx-listen')||'null');if(r){st.rate=+r.rate||1;st.voice=r.voice||'';if(r.follow===false)st.follow=false}}catch(e){}
function save(){try{localStorage.setItem('cx-listen',JSON.stringify({rate:st.rate,voice:st.voice,follow:st.follow}))}catch(e){}}

var lastKey='',touched=0,playing=false,paused=false,queue=[],qi=0,token=0;
function chunks(t){var out=[],parts=t.match(/[^.!?…]+[.!?…]+["”’')\]]*\s*|[^.!?…]+$/g)||[t],cur='';
  parts.forEach(function(p){if((cur+p).length>220&&cur){out.push(cur);cur=p}else cur+=p});if(cur)out.push(cur);return out}
function voices(){return S.getVoices().filter(function(v){return /^en/i.test(v.lang)})}
function pick(){var vs=voices();for(var i=0;i<vs.length;i++)if(vs[i].voiceURI===st.voice)return vs[i];
  return vs.filter(function(v){return /en[-_]GB/i.test(v.lang)})[0]||vs[0]||null}

function scrollPos(){ // {k,f} of the section at the top of the screen, in scrolling mode
  for(var i=0;i<secs.length;i++){var r=secs[i].el.getBoundingClientRect();
    if(r.bottom>12){return{k:i,f:Math.max(0,Math.min(1,(12-r.top)/Math.max(1,r.height)))}}}
  return{k:secs.length-1,f:0}}
function isScroll(){try{return W.CCReader.state().mode==='scroll'}catch(e){return false}}
function here(){ // section the reader is showing right now
  if(isScroll()){var sp=scrollPos();hereF=sp.f;return sp.k}
  var b=-1,pid=location.pathname.split('/').pop().replace(/\.html?$/,'');
  try{var s0=W.CCReader&&W.CCReader.state&&W.CCReader.state();if(s0&&s0.anchor&&typeof s0.anchor.b==='number')b=s0.anchor.b}catch(e){}
  if(b<0)try{var p=JSON.parse(localStorage.getItem('cx-pos')||'null');if(p&&p.ch===pid&&typeof p.b==='number')b=p.b}catch(e){}
  if(b<0){hereF=0;return 0}var k=0;secs.forEach(function(x,i){if(x.b<=b)k=i});
  hereF=(b===secs[k].b&&s0&&s0.anchor)?(s0.anchor.f||0):0;if(b>secs[k].b)hereF=0;return k}
var hereF=0;
function key(){try{var s=W.CCReader.state();if(s.mode==='paged')return 'p'+s.page;var q=scrollPos();return 's'+q.k+':'+Math.round(q.f*10)}catch(e){return ''}}
function follow(f){if(!st.follow)return;try{if(W.CCReader&&W.CCReader.jumpTo)W.CCReader.jumpTo({b:secs[st.sec].b,f:Math.max(0,Math.min(.98,f||0))});lastKey=key()}catch(e){}}
function speakNext(tk){
  if(tk!==token)return;
  if(qi>=queue.length){ // next section
    if(st.sec+1<secs.length){st.sec++;load();speakNext(tk);return}
    stop();info.textContent='Finished';return}
  if(playing&&!paused)follow(offs[qi]);var u=new SpeechSynthesisUtterance(queue[qi++]);var v=pick();if(v){u.voice=v;u.lang=v.lang}else u.lang='en-GB';
  u.rate=st.rate;u.onend=function(){speakNext(tk)};u.onerror=function(e){if(e.error==='canceled'||e.error==='interrupted')return;speakNext(tk)};
  S.speak(u);
}
var offs=[];
function load(){queue=chunks(secs[st.sec].t);qi=0;var tot=0,acc=0;queue.forEach(function(c){tot+=c.length});offs=queue.map(function(c){var o=tot?acc/tot:0;acc+=c.length;return o});
  info.textContent='Reading section '+secs[st.sec].n+' of '+secs.length}
function play(from,frac){token++;S.cancel();hereF=0;st.sec=(typeof from==='number')?from:(sel.value==='-1'?here():+sel.value);
  var f=(typeof from==='number')?(frac||0):(sel.value==='-1'?hereF:0);
  playing=true;paused=false;load();if(f>0){var q=0;offs.forEach(function(o,i){if(o<=f+0.001)q=i});qi=q}
  lastKey=key();ui();speakNext(token)}
function stop(){token++;S.cancel();playing=false;paused=false;ui()}
function pause(){if(!playing)return;if(paused){S.resume();paused=false}else{S.pause();paused=true}ui()}
function jump(d){if(!playing)return;var n=st.sec+d;if(n<0||n>=secs.length)return;play(n)}

/* ---------- interface ---------- */
var css=D.createElement('style');css.textContent=
'#lsn{position:fixed;right:12px;top:calc(60px + env(safe-area-inset-top,0px));z-index:60;display:flex;flex-direction:column;align-items:flex-end;font:14px/1.3 system-ui,sans-serif;color:#f1dfe6}'+
'#lsn button,#lsn select{font:inherit;color:inherit;background:#1a1019;border:1px solid #5a2a38;border-radius:8px;padding:.45em .7em;min-height:38px}'+
'#lsn button:hover,#lsn button:focus-visible{border-color:#ff5c7a;outline:none}'+
'#lsn .tog{border-radius:999px;background:#2a1220;box-shadow:0 2px 10px #0008}'+
'#lsn .pn{display:none;margin-top:8px;padding:10px;background:#0c080e;border:1px solid #5a2a38;border-radius:12px;width:min(300px,calc(100vw - 24px));box-shadow:0 4px 18px #000a}'+
'#lsn.open .pn{display:block}#lsn .row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0}'+
'#lsn label{display:flex;flex-direction:column;gap:2px;font-size:12px;opacity:.85;flex:1;min-width:110px}#lsn .inf{font-size:12px;opacity:.8}'+
'@media print{#lsn{display:none}}';
D.head.appendChild(css);
var root=D.createElement('div');root.id='lsn';
root.innerHTML='<button type="button" class="tog" aria-expanded="false">🎧 Listen</button>'+
'<div class="pn" role="group" aria-label="Read aloud">'+
'<div class="row"><button type="button" data-a="play" aria-label="Play">▶ Play</button><button type="button" data-a="pause" aria-label="Pause">Pause</button><button type="button" data-a="stop" aria-label="Stop">Stop</button>'+
'<button type="button" data-a="prev" aria-label="Previous section">◀ Prev</button><button type="button" data-a="next" aria-label="Next section">Next ▶</button></div>'+
'<div class="row"><label>Start at<select id="lsn-s"><option value="-1">Where I am now</option></select></label><label>Speed<select id="lsn-r"></select></label></div>'+
'<div class="row"><label>Voice<select id="lsn-v"></select></label></div>'+
'<div class="row"><label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" id="lsn-f"> Turn pages as it reads</label></div>'+
'<div class="inf" id="lsn-i" aria-live="polite">Uses your device voices</div></div>';
var sel,info,vsel,rsel,tog;
function ui(){var b=root.querySelector('[data-a=play]');b.textContent=playing?'↻ Restart':'▶ Play';
  root.querySelector('[data-a=pause]').textContent=paused?'Resume':'Pause';tog.textContent=(playing&&!paused?'🔊 ':'🎧 ')+'Listen'}
function fillVoices(){var vs=voices();var keep=vsel.value;vsel.innerHTML='';vs.forEach(function(v){var o=D.createElement('option');o.value=v.voiceURI;o.textContent=v.name+' ('+v.lang+')';vsel.appendChild(o)});
  var o0=D.createElement('option');o0.value='';o0.textContent='Device default';vsel.insertBefore(o0,vsel.firstChild);
  var c=pick();vsel.value=(st.voice&&c)?c.voiceURI:(c?c.voiceURI:'');
  if(!playing)info.textContent=vs.length?'Uses your device voices':'Using your device\'s default voice'}
function build(){
  D.body.appendChild(root);sel=root.querySelector('#lsn-s');info=root.querySelector('#lsn-i');vsel=root.querySelector('#lsn-v');rsel=root.querySelector('#lsn-r');tog=root.querySelector('.tog');
  secs.forEach(function(s,i){var o=D.createElement('option');o.value=i;o.textContent='Section '+s.n;sel.appendChild(o)});
  [0.8,0.9,1,1.1,1.25,1.5,1.75].forEach(function(r){var o=D.createElement('option');o.value=r;o.textContent=r+'×';rsel.appendChild(o)});rsel.value=st.rate;
  var fb=root.querySelector('#lsn-f');fb.checked=st.follow;fb.onchange=function(){st.follow=fb.checked;save()};
  setTimeout(fillVoices,600);setTimeout(fillVoices,2000);
  fillVoices();if(S.onvoiceschanged!==undefined)S.onvoiceschanged=fillVoices;
  sel.onchange=function(){if(playing)play()};
  rsel.onchange=function(){st.rate=+rsel.value;save();if(playing)play(st.sec)};
  vsel.onchange=function(){st.voice=vsel.value;save();if(playing)play(st.sec)};
  tog.onclick=function(){var o=root.classList.toggle('open');tog.setAttribute('aria-expanded',o)};
  root.addEventListener('click',function(e){var a=e.target.getAttribute&&e.target.getAttribute('data-a');
    if(a==='play')play();else if(a==='pause')pause();else if(a==='stop')stop();else if(a==='prev')jump(-1);else if(a==='next')jump(1)});
  D.addEventListener('keydown',function(e){if(e.key==='Escape'&&playing)stop()});
  W.addEventListener('pagehide',function(){S.cancel()});
  ['pointerdown','touchstart','wheel','keydown'].forEach(function(ev){D.addEventListener(ev,function(e){if(!root.contains(e.target))touched=Date.now()},true)});
  setInterval(function(){
    if(!playing||paused)return;var k=key();if(!k||k===lastKey)return;
    if(Date.now()-touched<3000){ // you moved: carry on reading from here
      var sc=here();play(sc,hereF)}
    else lastKey=k;
  },400);
  ui();
}
if(D.readyState==='loading')D.addEventListener('DOMContentLoaded',build);else build();
})();
