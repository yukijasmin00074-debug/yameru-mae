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
      addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
    }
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