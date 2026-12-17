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
     60〜64歳は本来別の式（上限側が45%）。ここでは境目を同じにした近似で、要確認。 */
  function daily(monthly,age){
    const cap=age<30?14900:age<45?16540:age<60?18220:17400;
    const w=Math.min(Math.max(monthly/30,3203),cap),lo=5480,hi=13490,fl=age>=60?.45:.5;
    const y=w<lo?.8*w:w<=hi?.8*w-(.8-fl)*((w-lo)/(hi-lo))*w:fl*w;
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
  return {KEY,load,store,compute,lines,yen,man};
})();
