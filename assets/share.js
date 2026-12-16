(function(){
  var bar=document.querySelector('header.top.bar'); if(!bar||document.getElementById('cx-share')) return;
  var st=document.createElement('style');
  st.textContent='#cx-share{margin-left:auto;background:transparent;color:inherit;font:inherit;border:1px solid currentColor;border-radius:999px;padding:.25em .8em;cursor:pointer;line-height:1.2}#cx-share:hover,#cx-share:focus-visible{background:rgba(255,92,122,.18)}';
  document.head.appendChild(st);
  var b=document.createElement('button'); b.id='cx-share'; b.type='button'; b.textContent='Share'; b.setAttribute('aria-label','Share this book');
  var url=location.href.split('#')[0], title=document.title.replace(/^DRAFT\s+/,'');
  function done(m){b.textContent=m;setTimeout(function(){b.textContent='Share'},2000)}
  function copy(){
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(url).then(function(){done('Link copied')},function(){fb()})}else fb();
  }
  function fb(){try{var t=document.createElement('textarea');t.value=url;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();document.execCommand('copy');document.body.removeChild(t);done('Link copied')}catch(e){window.prompt('Copy this link',url)}}
  b.addEventListener('click',function(){
    if(navigator.share){navigator.share({title:title,url:url}).catch(function(e){if(e&&e.name!=='AbortError')copy()})}else copy();
  });
  bar.appendChild(b);
})();
