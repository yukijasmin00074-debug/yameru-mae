(function(){
  var d=document.documentElement,BASE=375;
  function fit(){ d.style.zoom=''; var w=d.clientWidth||window.innerWidth;
    d.style.zoom=w>BASE*1.1?String(w/BASE):''; }
  fit(); addEventListener('resize',fit);
  addEventListener('beforeprint',function(){d.style.zoom=''});
  addEventListener('afterprint',fit);

  /* ホーム画面に追加したとき、オフラインでも開けるように（https か localhost のときだけ） */
  try{
    if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')&&window.self===window.top){
      addEventListener('load',function(){
        var had=!!navigator.serviceWorker.controller;
        navigator.serviceWorker.register('sw.js').then(function(reg){
          /* 新しい版が届いたら、小さく知らせる（はじめて開いたときは出さない） */
          reg.addEventListener('updatefound',function(){
            var w=reg.installing;if(!w)return;
            w.addEventListener('statechange',function(){if(w.state==='activated'&&had)toast()});
          });
          reg.update().catch(function(){});
        }).catch(function(){});
      });
    }
  }catch(e){}

  /* 新しい版のお知らせ */
  function toast(){
    if(document.querySelector('.upd-toast'))return;
    var el=document.createElement('div');el.className='upd-toast';el.setAttribute('role','status');
    el.innerHTML='<p>新しい版が届きました。</p><button type="button" class="go">切り替える</button><button type="button" class="x" aria-label="閉じる">×</button>';
    el.querySelector('.go').addEventListener('click',function(){location.reload()});
    el.querySelector('.x').addEventListener('click',function(){el.remove()});
    document.body.appendChild(el);
  }

  /* 記録を消されにくくする：記録があるときだけ、ブラウザに保存の継続をお願いする */
  try{
    var has=false;for(var i=0;i<localStorage.length;i++){if((localStorage.key(i)||'').indexOf('madobe-')===0){has=true;break}}
    if(has&&navigator.storage&&navigator.storage.persist){navigator.storage.persisted().then(function(p){if(!p)navigator.storage.persist()}).catch(function(){})}
  }catch(e){}

  /* スクロールしたときの、控えめなフェードイン */
  if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  d.classList.add('fx');
  function start(){
    var els=document.querySelectorAll('main .band, main .blk, main .q3>li, main .fgrid, main .vs>li, main .jc, main .pc');
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
    els.forEach(function(el){io.observe(el)});
    setTimeout(function(){els.forEach(function(el){el.classList.add('in')})},4000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();