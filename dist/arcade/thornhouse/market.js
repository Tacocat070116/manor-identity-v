'use strict';
const ThornMarket=(()=>{
  const {points:healthPoints}=typeof module==='undefined'?ThornHealth:require('./health-display.js');
  const {W,H,seeded,shuffled}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const foods=[
    ['들딸기 타르트',`장착 중 최대 체력 +${healthPoints(0.5)} HP. 장착 시 현재 체력은 회복되지 않습니다.`,6],
    ['약초 수프',`전투 방을 2곳 클리어할 때마다 한 개당 ${healthPoints(0.25)} HP를 회복합니다.`,7],
    ['꿀 비스킷','적에게 맞은 뒤 무적 시간이 한 개당 0.12초 늘어납니다.',5],
    ['신맛 별사탕','공격력이 한 개당 5% 증가합니다.',6],
    ['버섯 파이','체력 40% 이하인 적에게 주는 피해가 한 개당 9% 증가합니다.',6],
    ['박하차','일반 공격 속도가 한 개당 6% 증가합니다.',6],
    ['생강빵','이동 속도가 한 개당 5% 증가합니다.',5],
    ['소금 자두','기술 재사용 속도가 한 개당 5% 증가합니다.',6],
    ['배 젤리','체력이 절반 이하이면 공격력이 한 개당 8% 증가합니다.',5],
    ['밤 푸딩','보스급 적에게 주는 피해가 한 개당 8% 증가합니다.',6]
  ];
  const pendants=[
    ['말굽 자석','전투 방 클리어 시 1코인을 얻고, 일반 공격 속도가 항상 4% 증가합니다.',12],
    ['열쇠구멍 장식','체력 80% 이상인 적에게 주는 피해 +15%, 40% 이하인 적에게 +8%.',11],
    ['장미 로켓',`전투 방을 3곳 클리어할 때마다 ${healthPoints(0.5)} HP를 회복합니다.`,12],
    ['은빛 방울','일반 적의 이동 속도를 10% 낮추고 보스급 적에게 주는 피해를 4% 높입니다.',12],
    ['놋쇠 방패',`각 전투 방에서 첫 유효 피격의 피해를 최대 ${healthPoints(0.5)} HP 줄입니다.`,14],
    ['달리는 토끼','기술 사용 후 4초 동안 이동 속도 +16%, 일반 공격 속도 +8%.',11],
    ['초승달 목걸이','기술 재사용 속도 +6%. 전투 방 클리어 시 남은 대기시간이 1초 줄어듭니다.',12],
    ['별나침반','장착 중인 음식 한 개당 공격력과 이동 속도가 각각 2% 증가합니다(각 최대 6%).',10],
    ['백조 날개','적 피격 후 무적 시간 +0.22초. 체력이 절반 이하이면 이동 속도 +8%.',11],
    ['호박 회중시계','보스급 적에게 주는 피해 +12%. 보스급 적을 처치하면 경험치 +5.',12]
  ];
  const catalog={},limits={food:3,pendant:1};
  for(const [kind,rows] of [['food',foods],['pendant',pendants]]){
    rows.forEach(([name,description,price],i)=>catalog[kind+String(i+1).padStart(2,'0')]={name,description,price,kind});
  }
  function init(g){g.coins=0;g.foods={};g.pendants={};g.marketClears={};g.coinRoll=seeded(g.seed^0x548de2)}
  function bag(g,kind){return kind==='food'?g.foods:g.pendants}
  function count(g,kind){return Object.values(bag(g,kind)).reduce((a,n)=>a+n,0)}
  function furnish(room){
    if(room.type!=='store'||room.jar)return;
    const rng=seeded(room.seed^0x69de40),ids=Object.keys(catalog);
    const stock=['food','pendant'].flatMap(kind=>shuffled(ids.filter(id=>catalog[id].kind===kind),rng).slice(0,2));
    room.jar={x:rng()<.5?43:W-43,y:rng()<.5?H/2-58:H/2+58,stock};
  }
  function near(g){const j=g.room.jar;return !!j&&g.room.clear&&Math.hypot(j.x-g.player.x,j.y-g.player.y)<=34}
  const price=(_g,id)=>catalog[id].price;
  // Loaded after the item catalogs in the browser; resolve only when a trade is inspected.
  function blocked(g,id){
    const Haste=typeof module==='undefined'?ThornHaste:require('./attack-speed.js');
    return Haste.blocked(g,id);
  }
  function replacements(g,id){
    const kind=catalog[id].kind;
    if(count(g,kind)<limits[kind])return [];
    return Object.keys(bag(g,kind)).filter(other=>other!==id&&bag(g,kind)[other]>0);
  }
  function available(g,id){
    const item=catalog[id];
    return !!item&&!blocked(g,id)&&!!g.room.jar?.stock.includes(id)&&(count(g,item.kind)<limits[item.kind]||replacements(g,id).length>0);
  }
  function change(g,id){
    const kind=catalog[id].kind,n=count(g,kind);
    return n<limits[kind]?'장착 '+n+' → '+(n+1)+'개':'기존 '+(kind==='food'?'음식':'팬던트')+' 1개 → '+catalog[id].name;
  }
  function purchase(g,id,replace=null){
    if(g.phase!=='shop'||!near(g)||!available(g,id)||g.coins<price(g,id))return false;
    const kind=catalog[id].kind,held=bag(g,kind),full=count(g,kind)>=limits[kind];
    if(full?!replacements(g,id).includes(replace):replace!==null)return false;
    const before=g.cooldownFactor;
    g.coins-=price(g,id);
    if(replace){
      held[replace]--;
      if(!held[replace]){delete held[replace];delete g.marketClears[replace]}
    }
    held[id]=(held[id]||0)+1;
    const capacity=.5*(Number(id==='food01')-Number(replace==='food01'));
    g.player.max+=capacity;g.player.hp=Math.min(g.player.hp,g.player.max);
    g.adjustKnightCooldown(before);
    g.phase='play';g.event('purchase',{id,replace});return true;
  }
  function cleared(g){
    for(const [id,n,period,hearts] of [['food02',g.foods.food02,2,.25],['pendant03',g.pendants.pendant03,3,.5]]){
      if(!n)continue;
      g.marketClears[id]=((g.marketClears[id]||0)+1)%period;
      if(!g.marketClears[id]&&g.player.hp>0)g.player.hp=Math.min(g.player.max,g.player.hp+n*hearts);
    }
    if(g.pendants.pendant01)g.coins++;
    if(g.pendants.pendant07)g.player.dashCD=Math.max(0,g.player.dashCD-1);
  }
  function collectCoin(g){g.coins++;g.event('coin')}
  function breakLoot(g,x,y){if(g.coinRoll()<.22)g.room.drops.push({kind:'coin',x,y})}
  function kill(g,e){
    if(g.coinRoll()<.32)g.room.drops.push({kind:'coin',x:e.x,y:e.y});
    return g.pendants.pendant10&&champion(e)?5:0;
  }
  function champion(e){return ['mini','mid','boss'].includes(e.type)}
  return {catalog,limits,count,init,furnish,near,price,available,blocked,replacements,change,purchase,cleared,collectCoin,breakLoot,kill,champion};
})();
if(typeof module!=='undefined')module.exports=ThornMarket;
