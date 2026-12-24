/* お金の目安の計算（手続きナビとお金の目安ページで共通）
   2026年度（令和8年度）の制度をもとにした概算。根拠と要確認の一覧は money.html#about と docs/制度の確認一覧.md。 */
window.MadobeCalc=(()=>{
  const KEY='madobe-calc';
  const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){return {}}};
  const store=c=>{try{localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}};

  const yen=x=>'約'+(Math.round(x/100)*100).toLocaleString('ja-JP')+'円';
  const man=x=>'約'+(Math.round(x/10000*10)/10).toLocaleString('ja-JP')+'万円';
  /* 給与所得控除 */
  const kojo=y=>y<=1900000?650000:y<=3600000?y*.3+80000:y<=6600000?y*.2+440000:y<=8500000?y*.1+1100000:1950000;

  /* 失業保険の1日あたりの額（2026年8月1日改定の賃金日額の上下限と給付率の境目）
     賃金日額 = 辞める前6か月の給料（賞与を除く）÷180。ここでは月給÷30で近似。
     60〜64歳は境目が12,120円で、もう1つの式（賃金日額×5%＋境目×40%）と比べて低いほう。
     式の出典：https://www.mhlw.go.jp/content/11607000/001729233.pdf */
  function daily(monthly,age){
    const cap=age<30?14900:age<45?16540:age<60?18220:17400;
    const w=Math.min(Math.max(monthly/30,3203),cap),senior=age>=60,lo=5480,hi=senior?12120:13490,fl=senior?.45:.5;
    let y=w<lo?.8*w:w<=hi?.8*w-(.8-fl)*((w-lo)/(hi-lo))*w:fl*w;
    if(senior&&w>=lo&&w<=hi)y=Math.min(y,.05*w+hi*.4);
    return Math.floor(y);
  }
  const daysTbl={
    self:[0,90,90,120,150],
    health:[90,90,90,120,150],
    company:age=>age<30?[90,90,120,180,180]:age<35?[90,120,180,210,240]:age<45?[90,150,180,240,270]:age<60?[90,180,240,270,330]:[90,150,180,210,240]
  };

  /* c = {age, inc(万円), bonus(万円), per(0-4), why} → 結果。足りなければ null */
  function compute(c){
    const age=+c.age,inc=+c.inc*10000,bonus=+c.bonus*10000||0,per=+(c.per??1),why=c.why||'self';
    if(!age||age<15||age>64||!inc)return null;
    const monthly=Math.max(0,(inc-bonus)/12);
    const care=age>=40&&age<65;
    const dd=daily(monthly,age);
    const days=why==='company'?daysTbl.company(age)[per]:daysTbl[why][per];
    const total=dd*days;
    const nin=Math.min(monthly,320000)*(.099+.0023+(care?.0162:0));
    const keigen=why!=='self';
    let G=Math.max(0,inc-kojo(inc));
    if(keigen)G*=.3;
    const base=Math.max(0,G-430000);
    const kok=(Math.min(base*.075+45000,670000)+Math.min(base*.025+15000,260000)+(care?Math.min(base*.02+16000,170000):0)+Math.min(base*.003+1500,30000))/12;
    const canFuyou=dd<(age>=60?5000:age>=19&&age<23?4167:3612);
    const pen=17920;
    const G0=Math.max(0,inc-kojo(inc));
    const jb=G0-inc*.15-430000;
    const jumin=G0>450000&&jb>0?Math.floor(jb*.1/100)*100+5000:0;
    const health=Math.min(nin,kok);
    const out=health+pen+jumin/12;
    const inn=days?dd*28:0;
    const wait=why==='self'?'手続きからおよそ2か月後（辞めてからおよそ2か月半後）':'手続きからおよそ1か月後（辞めてからおよそ1か月半後）';
    return {age,per,why,dd,days,total,nin,kok,keigen,care,canFuyou,pen,jumin,health,out,inn,wait};
  }

  /* 手続きナビの各項目に出す一行 */
  function lines(r){
    return {
      kenpo:`あなたの目安：任意継続 ${yen(r.nin)}／月、国民健康保険 ${yen(r.kok)}／月`,
      nenkin:`あなたの目安：${r.pen.toLocaleString('ja-JP')}円／月（免除の申請もできます）`,
      hw:r.days?`あなたの目安：1日 ${yen(r.dd)}、${r.days}日分で ${yen(r.total)}`:'あなたの場合：加入期間の条件を、ハローワークで確かめましょう',
      jumin:r.jumin?`あなたの目安：1年で ${man(r.jumin)}`:'あなたの目安：かからない見込みです'
    };
  }
  /* 辞めた日からの12か月の見通し（お金の見通しと、例で見るで共通） */
  const parseD=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
  const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
  /* 傷病手当金の1日あたり：標準報酬月額の平均÷30（10円未満四捨五入）×2/3（1円未満四捨五入）。賞与を除いた月給で近似 */
  const sickDaily=v=>Math.round(Math.round(Math.max(0,+v.inc-(+v.bonus||0))*10000/12/30/10)*10*2/3);
  /* v.bonus：年収のうち賞与（万円）。v.rep：過去5年に自己都合の受給資格決定が2回以上。v.menjo：国民年金の全額免除が認められた場合 */
  function simulate(v){
    const d=parseD(v.day),r=compute({age:v.age,inc:v.inc,bonus:v.bonus,per:v.per,why:v.why});
    if(!d||!r||v.sav===''||v.liv==='')return {d,r,ok:false};
    const eom=d.getDate()===new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
    const months=[...Array(12)].map((_,i)=>{const m=new Date(d.getFullYear(),d.getMonth()+1+i,1);return {m,inn:0,out:0,ins:0,pen:0,jum:0,liv:0}});
    const idx=day=>{const t=addD(d,day);return (t.getFullYear()-d.getFullYear())*12+t.getMonth()-d.getMonth()-1};
    /* 失業保険の振り込みの時期
       ・離職票が届いてハローワークで手続き（受給資格の決定）：辞めてから約14日後（D）
       ・待期7日。自分の都合で辞めた場合は、さらに給付制限1か月（2025年4月以降の退職）。
         過去5年に自己都合の受給資格決定が2回以上ある人は3か月
         辞める前1年以内に教育訓練を受けた人、辞めたあと教育訓練を受ける人は、その間の給付制限がなくなる
       ・D から28日ごとの認定日に、それまでの日数分が認定され、約1週間後に振り込まれる
       ・職業訓練は始まるまで1〜2か月かかるので、開始を D+45日と仮定。給付制限は訓練開始からなくなる。
         訓練中に給付日数が終わっても、訓練の終わり（6か月コースと仮定）まで延長されることがある（訓練延長給付） */
    const D=14;
    const restrict=v.why==='self'&&!v.pre?(v.rep?90:30):0;
    let start=D+7+restrict,payDays=r.days,ext=0;
    if(v.path==='train'&&r.days){
      const tS=D+45,tE=tS+180;
      if(restrict&&tS<start)start=tS;
      if(start+payDays<tE){ext=tE-(start+payDays);payDays+=ext}
    }
    const E=start;
    let firstPay=null,lastPay=null,paid=0;
    if(v.path!=='rest'&&r.days){
      const end=start+payDays;
      for(let k=1;D+28*(k-1)<end;k++){
        const from=Math.max(start,D+28*(k-1)),to=Math.min(D+28*k,end);
        if(to<=from)continue;
        const pay=D+28*k+7,i=idx(pay),n=to-from;
        if(firstPay===null)firstPay=pay;lastPay=pay;paid+=n;
        if(i>=0&&i<12)months[i].inn+=r.dd*n;
      }
    }
    /* 傷病手当金（退職後の継続給付）：働けない状態が続く間、受け始めてから通算1年6か月まで。
       待期3日は在職中に済んでいると仮定。1か月ごとに申請し、その月の分が翌月に振り込まれると仮定 */
    let sick=null;
    if(v.path==='rest'&&v.sick&&+v.per>=1){
      const sd=sickDaily(v),lim=548,qEnd=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
      let used=0,firstIdx=null;
      for(let k=-1;k<11;k++){
        const n=k<0?qEnd-d.getDate():new Date(d.getFullYear(),d.getMonth()+2+k,0).getDate();
        const take=Math.max(0,Math.min(n,lim-used));used+=take;
        if(take&&months[k+1]){months[k+1].inn+=sd*take;if(firstIdx===null)firstIdx=k+1}
      }
      sick={sd,firstIdx};
    }
    months.forEach((x,i)=>{
      x.ins=r.health+(i===0&&!eom?r.health:0);
      x.pen=v.menjo?0:r.pen+(i===0&&!eom?r.pen:0);
      x.jum=r.jumin/12;x.liv=+v.liv*10000;
      x.out=x.ins+x.pen+x.jum+x.liv;
    });
    let bal=+v.sav*10000,last=null;
    months.forEach((x,i)=>{bal+=x.inn-x.out;x.bal=bal;if(bal<0&&last===null)last=i});
    return {d,r,ok:true,eom,months,last,E,firstPay,lastPay,restrict,paid,ext,sick};
  }
  return {KEY,load,store,compute,lines,yen,man,simulate,sickDaily};
})();
