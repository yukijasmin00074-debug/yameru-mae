/* あなたの記録まわりの共通部品（すべて端末の中だけで動く）
   ・準備のチェックリストと、辞めたあとの手続き
   ・カレンダーに入れる（Googleカレンダーのリンク、.ics ファイル）
   ・記録の控え（書き出しと、戻す） */
(function(){
  var Y={};
  Y.get=function(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
  Y.set=function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  Y.esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  Y.parse=function(s){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
  Y.add=function(d,n){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+n)};
  var wd='日月火水木金土';
  Y.fmt=function(d){return (d.getMonth()+1)+'月'+d.getDate()+'日（'+wd[d.getDay()]+'）'};
  Y.today=function(){var t=new Date();t.setHours(0,0,0,0);return t};

  /* 会社にいるうちにやること */
  Y.BEFORE=[
    ['yuukyu','有給休暇の残りを確かめる','給料明細や勤怠のシステムで確かめられます。残っていれば、退職日までに使うことを会社に相談できます。'],
    ['rishoku','離職票を出してもらうよう頼む','失業保険の手続きに必要です。次の仕事が決まっていないなら、「離職票をお願いします」と伝えておきます。'],
    ['riyu','辞める理由の書かれ方を確かめる','離職票の理由が「自己都合」か「会社都合」かで、失業保険を受け取り始める時期や日数が変わります。体調や家族の事情、長時間の残業などが理由なら、ハローワークで事情を話せます。'],
    ['shobyo','体調を崩しているなら、在職中に受診する','辞めたあとも傷病手当金を受け取るには、在職中から働けない状態で、退職日に出勤していないことなどが条件です。あいさつのためだけに出勤すると、受け取れなくなることがあります。'],
    ['byoin','通院の予定は、なるべく在職中に','辞めた翌日からは、会社の健康保険が使えません。新しい保険の手続きが済むまでの通院は、窓口で相談します。'],
    ['shorui','会社から受け取る書類を確かめる','離職票、源泉徴収票、雇用保険被保険者証、健康保険の資格喪失証明書。いつ、どうやって届くかを聞いておくと安心です。'],
    ['kaesu','会社から借りているものを返す','社員証、健康保険の資格確認書、パソコンや制服など。返すものの一覧をもらえると確実です。'],
    ['ninni','任意継続にするか、考えておく','会社の健康保険を最長2年続けられる制度です。辞めた翌日から20日以内に申し込むので、保険料を事前に健康保険に聞いておくと選びやすくなります。']
  ];

  /* 辞めたあとにやること（辞めた日から何日後が期限か） */
  Y.AFTER=[
    {id:'hoken',off:14,t:'健康保険を切り替える',s:'国民健康保険（市区町村の窓口）か、家族の扶養に入ります。任意継続にする人は、辞めてから20日以内の申し込みで済みます。'},
    {id:'nenkin',off:14,t:'国民年金に切り替える',s:'市区町村の窓口で。家族の扶養に入る場合は、家族の会社で手続きします。'},
    {id:'ninni',off:20,t:'任意継続にするなら、申し込む',s:'1日でも過ぎると申し込めません。しない人は「済んだ」を押して大丈夫です。',opt:true},
    {id:'hw',off:14,about:true,t:'離職票が届いたら、ハローワークへ',s:'届くのは辞めてから10日〜2週間ほど。届かなければ会社に聞きます。'}
  ];

  /* カレンダー */
  function ymd(d){return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')}
  Y.gcal=function(ev){
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(ev.t)+
      '&dates='+ymd(ev.d)+'/'+ymd(Y.add(ev.d,1))+'&details='+encodeURIComponent((ev.s?ev.s+'\n':'')+'仕事を辞めたいときに見るサイトから');
  };
  function icsText(s){return String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n')}
  function fold(line){var out='',n=0,cur='';for(var i=0;i<line.length;i++){var ch=line[i],b=new Blob([ch]).size;if(n+b>73){out+=cur+'\r\n ';cur='';n=0}cur+=ch;n+=b}return out+cur}
  Y.ics=function(evs){
    var stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
    var L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//yameru-mae//JA','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
    evs.forEach(function(ev,i){
      L.push('BEGIN:VEVENT','UID:'+ymd(ev.d)+'-'+i+'-'+Math.random().toString(36).slice(2)+'@yameru-mae','DTSTAMP:'+stamp,
        'DTSTART;VALUE=DATE:'+ymd(ev.d),'DTEND;VALUE=DATE:'+ymd(Y.add(ev.d,1)),'SUMMARY:'+icsText(ev.t));
      if(ev.s)L.push('DESCRIPTION:'+icsText(ev.s));
      L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+icsText(ev.t),'TRIGGER:-P3D','END:VALARM','END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n')+'\r\n';
  };
  Y.saveFile=function(name,text,type){
    var a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type:type}));
    a.href=u;a.download=name;document.body.appendChild(a);a.click();
    setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1000);
  };
  /* 期限の一覧を、カレンダーに入れる部品にする */
  Y.calBlock=function(evs){
    if(!evs.length)return '';
    evs=evs.slice().sort(function(a,b){return a.d-b.d});
    return '<div class="cal"><p class="calh">期限をカレンダーに入れる</p><p class="cals">予定の名前と日付だけが、あなたのカレンダーに入ります。3日前に知らせが出るようにしています（.ics の場合）。</p>'+
      '<ul class="calls">'+evs.map(function(ev){return '<li><span><b>'+Y.esc(Y.fmt(ev.d))+'</b>'+Y.esc(ev.t)+'</span><a href="'+Y.esc(Y.gcal(ev))+'" target="_blank" rel="noopener" aria-label="'+Y.esc(ev.t)+'をGoogleカレンダーに追加">Google<br>カレンダーに追加</a></li>'}).join('')+'</ul>'+
      '<button type="button" class="btn ghost calall">まとめてカレンダーに入れる（.ics）</button>'+
      '<p class="cals">.ics は、多くのカレンダーアプリで開けるファイルです。Googleカレンダーには、上の「追加」がいちばん確実です。</p></div>';
  };
  Y.bindCal=function(root,getEvs){
    root.addEventListener('click',function(e){
      if(!e.target.closest||!e.target.closest('.calall'))return;
      Y.saveFile('yameru-kigen.ics',Y.ics(getEvs()),'text/calendar;charset=utf-8');
    });
  };

  /* 記録の控え */
  Y.backup=function(){
    var data={};
    for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('madobe-')===0)data[k]=localStorage.getItem(k)}
    return {app:'yameru-mae',ver:1,saved:new Date().toISOString(),data:data};
  };
  Y.restore=function(obj){
    if(!obj||obj.app!=='yameru-mae'||typeof obj.data!=='object')throw new Error('このサイトの控えではないようです。');
    var n=0;
    Object.keys(obj.data).forEach(function(k){
      var v=obj.data[k];
      if(k.indexOf('madobe-')!==0||typeof v!=='string')return;
      JSON.parse(v);localStorage.setItem(k,v);n++;
    });
    return n;
  };

  /* ホーム画面に追加の案内：条件がそろったときに、一度だけ */
  Y.installNudge=function(msg){
    try{
      if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone)return;
      if((Y.get('madobe-inst')||{}).done)return;
    }catch(e){return}
    var ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
    function show(kind){
      if(document.querySelector('.inst')||document.querySelector('.upd-toast'))return;
      Y.set('madobe-inst',{done:true});
      var el=document.createElement('div');el.className='inst';el.setAttribute('role','dialog');el.setAttribute('aria-label','ホーム画面に追加');
      el.innerHTML='<p><b>'+Y.esc(msg||'アプリのように開けます')+'</b>'+(kind==='ios'?'<span>画面の下の共有ボタン（四角から矢印）から「ホーム画面に追加」を選んでください。</span>':'<span>ホーム画面から、すぐに開けるようになります。</span>')+'</p>'+
        (kind==='ios'?'':'<button type="button" class="btn go">ホーム画面に追加</button>')+'<button type="button" class="x" aria-label="閉じる">×</button>';
      el.addEventListener('click',function(e){
        if(e.target.closest('.go')&&window.__bip){var p=window.__bip;window.__bip=null;p.prompt();(p.userChoice||Promise.resolve()).then(function(){el.remove()})}
        if(e.target.closest('.x'))el.remove();
      });
      document.body.appendChild(el);
    }
    setTimeout(function(){
      if(window.__bip)show('android');
      else if(ios)show('ios');
      else document.addEventListener('yameru-bip',function(){show('android')},{once:true});
    },1500);
  };

  /* 例で見る：条件ごとの計算の例（実在の人の記録ではない） */
  Y.CASE_DAY='2027-03-31';
  Y.CASES=[
    {t:'貯金40万円で、自分の都合で辞めて転職活動をする',age:26,inc:280,per:1,sav:40,liv:11,why:'self',path:'job'},
    {t:'貯金60万円で、自分の都合で辞めて転職活動をする',age:29,inc:300,per:1,sav:60,liv:12,why:'self',path:'job'},
    {t:'貯金90万円で、自分の都合で辞めて転職活動をする',age:28,inc:320,per:1,sav:90,liv:12,why:'self',path:'job'},
    {t:'辞める前に教育訓練の講座を終えてから、自分の都合で辞める',age:30,inc:350,per:1,sav:120,liv:13,why:'self',path:'job',pre:true},
    {t:'自分の都合で辞めて、職業訓練を受ける',age:33,inc:450,per:2,sav:200,liv:15,why:'self',path:'train'},
    {t:'体調で辞めて、傷病手当金を受けながら休む',age:35,inc:400,per:2,sav:150,liv:13,why:'health',path:'rest',sick:true},
    {t:'会社の都合で辞めて、転職活動をする',age:31,inc:500,per:2,sav:180,liv:15,why:'company',path:'job'}
  ];

  window.Yameru=Y;
})();
