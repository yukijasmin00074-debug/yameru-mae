(function(){
  var d=document.documentElement,BASE=375;
  /* 幅600pxを超える画面（パソコン・タブレット）では引き伸ばさず、スマホの幅のまま中央に出す */
  function fit(){ d.style.zoom=''; var w=d.clientWidth||window.innerWidth,wide=w>600;
    d.classList.toggle('wide',wide);
    d.style.zoom=wide?'1.1':w>BASE*1.1?String(w/BASE):''; }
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

  /* ホーム画面に追加（Android）：ブラウザの案内は止めて、こちらの1回だけの案内で使う */
  addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__bip=e;try{document.dispatchEvent(new Event('yameru-bip'))}catch(x){}});
  addEventListener('appinstalled',function(){window.__bip=null;try{localStorage.setItem('madobe-inst','{"done":true}')}catch(x){}});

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

})();
