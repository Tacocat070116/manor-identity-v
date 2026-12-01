'use strict';
const ThornMarket=(()=>{
  const {seeded,shuffled}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const foods=[
    ['들딸기 타르트','최대 체력이 1칸 늘고, 늘어난 1칸을 채웁니다.',3],
    ['약초 수프','하트와 달빛 샘으로 회복하는 체력이 ½칸 늘어납니다.',4],
    ['꿀 비스킷','피격 후 무적 시간이 0.15초 늘어납니다.',4],
    ['신맛 별사탕','공격력이 10% 증가합니다.',3],
    ['버섯 파이','공구로 장애물을 부술 때 피해가 1 증가합니다.',4],
    ['박하차','기본 공격 속도가 8% 증가합니다.',2],
    ['생강빵','이동 속도가 6% 증가합니다.',3],
    ['소금 자두','장애물을 부수는 공구의 재사용 시간이 12% 짧아집니다.',3],
    ['배 젤리','아이템을 줍는 거리가 12px 늘어납니다.',2],
    ['밤 푸딩','적을 처치할 때마다 경험치를 1 더 얻습니다.',4]
  ];
  const pendants=[
    ['말굽 자석','150px 안의 코인을 끌어당깁니다. 착용 후 코인을 6개 주울 때마다 체력을 ¼칸 회복합니다.',7],
    ['열쇠구멍 장식','방마다 처음 두 번 부순 장애물에서 코인이 2개씩 더 나옵니다. 공구의 장애물 피해가 2 증가합니다.',7],
    ['장미 로켓','착용할 때와 다음 층에 내려갈 때마다 체력을 2칸 회복합니다.',7],
    ['은빛 방울','새로 등장한 적의 첫 공격 준비를 1.1초 늦춥니다.',8],
    ['놋쇠 방패','방마다 처음 받는 피해를 1칸까지 막습니다.',8],
    ['달리는 토끼','캐릭터 기술을 사용하면 2.5초 동안 이동 속도가 25% 증가합니다.',6],
    ['초승달 목걸이','방을 클리어하면 진행 중인 기술 대기시간이 2.5초 줄어듭니다.',7],
    ['별나침반','음식 가격이 2코인 내려갑니다(최소 1코인). 먹은 음식 하나당 공격력이 4% 증가합니다.',6],
    ['백조 날개','피격 후 무적 시간이 0.65초 늘어납니다.',8],
    ['호박 회중시계','미니보스·중간보스·수문장에게 주는 피해가 15% 증가하고, 처치하면 경험치를 12 더 얻습니다.',6]
  ];
  const catalog={},limits={food:3,pendant:1};
  for(const [kind,rows] of [['food',foods],['pendant',pendants]]){
    rows.forEach(([name,description,price],i)=>catalog[kind+String(i+1).padStart(2,'0')]={name,description,price,kind});
  }
  function init(g){g.coins=0;g.foods={};g.pendants={};g.magnetCoins=0;g.hareUntil=0;g.coinRoll=seeded(g.seed^0x548de2)}
  function count(g,kind){return Object.values(kind==='food'?g.foods:g.pendants).reduce((total,n)=>total+n,0)}
  function furnish(room){
    if(room.type!=='store'||room.jar)return;
    const rng=seeded(room.seed^0x69de40),ids=Object.keys(catalog);
    const stock=['food','pendant'].flatMap(kind=>shuffled(ids.filter(id=>catalog[id].kind===kind),rng).slice(0,2));
    room.jar={x:rng()<.5?43:437,y:rng()<.5?92:208,stock};
  }
  function near(g){const j=g.room.jar;return !!j&&g.room.clear&&Math.hypot(j.x-g.player.x,j.y-g.player.y)<=34}
  function price(g,id){return Math.max(1,catalog[id].price-(g.pendants.pendant08&&catalog[id].kind==='food'?2:0))}
  function available(g,id){
    const item=catalog[id];
    return !!item&&!!g.room.jar?.stock.includes(id)&&count(g,item.kind)<limits[item.kind];
  }
  function change(g,id){
    const owned=g.foods[id]||0;
    const foodStats={
      food01:['최대 체력',1,'칸'],food02:['추가 회복량',.5,'칸'],food03:['추가 무적 시간',.15,'초'],
      food04:['공격력 보너스',10,'%'],food05:['공구 추가 피해',1,''],food06:['공격 속도 보너스',8,'%'],
      food07:['이동 속도 보너스',6,'%'],food08:['공구 쿨타임 감소',12,'%'],food09:['추가 획득 거리',12,'px'],food10:['처치 추가 경험치',1,'']
    };
    if(!foodStats[id]){
      const changes={
        pendant01:'코인 흡인 거리 0 → 150px',pendant02:'첫 두 장애물의 추가 코인 0 → 2개',
        pendant03:'층 이동 회복 0 → 2칸',pendant04:'첫 공격 지연 0 → 1.1초',
        pendant05:'첫 피격 방어 0 → 1칸',pendant06:'기술 사용 후 이동 속도 +0% → +25%',
        pendant07:'방 클리어 시 쿨타임 단축 0 → 2.5초',pendant08:'음식 할인 0 → 2코인',
        pendant09:'피격 후 추가 무적 0 → 0.65초',pendant10:'보스 추가 피해 +0% → +15%'
      };
      return changes[id];
    }
    const [label,step,unit]=foodStats[id],before=id==='food01'?g.player.max:owned*step;
    return label+' '+Number(before.toFixed(2))+unit+' → '+Number((before+step).toFixed(2))+unit;
  }
  function purchase(g,id){
    if(g.phase!=='shop'||!near(g)||!available(g,id)||g.coins<price(g,id))return false;
    const cost=price(g,id),item=catalog[id],p=g.player;
    g.coins-=cost;g.room.jar.stock.splice(g.room.jar.stock.indexOf(id),1);
    const bag=item.kind==='food'?g.foods:g.pendants;
    bag[id]=(bag[id]||0)+1;
    if(id==='food01'){p.max++;p.hp=Math.min(p.max,p.hp+1)}
    if(id==='pendant03')p.hp=Math.min(p.max,p.hp+2);
    g.phase='play';g.event('purchase',{id});return true;
  }
  function update(g,dt){
    if(!g.pendants.pendant01)return;
    for(const c of g.room.drops){
      if(c.kind!=='coin')continue;
      const dx=g.player.x-c.x,dy=g.player.y-c.y,d=Math.hypot(dx,dy);
      if(d>1&&d<=150){const t=Math.min(1,dt*240/d);c.x+=dx*t;c.y+=dy*t}
    }
  }
  function collectCoin(g){
    g.coins++;g.event('coin');
    if(g.pendants.pendant01&&++g.magnetCoins%6===0)g.player.hp=Math.min(g.player.max,g.player.hp+.25);
  }
  function ability(g){if(g.pendants.pendant06)g.hareUntil=g.clock+2.5}
  function breakLoot(g,x,y){
    if(g.coinRoll()<.22)g.room.drops.push({kind:'coin',x,y});
    if(g.pendants.pendant02&&(g.room.keyholeBreaks||0)<2){
      g.room.keyholeBreaks=(g.room.keyholeBreaks||0)+1;
      g.room.drops.push({kind:'coin',x,y},{kind:'coin',x,y});
    }
  }
  function kill(g,e){
    if(g.coinRoll()<.32)g.room.drops.push({kind:'coin',x:e.x,y:e.y});
    return (g.foods.food10||0)+(g.pendants.pendant10&&champion(e)?12:0);
  }
  function champion(e){return ['mini','mid','boss'].includes(e.type)}
  return {catalog,limits,count,init,furnish,near,price,available,change,purchase,update,collectCoin,ability,breakLoot,kill,champion};
})();
if(typeof module!=='undefined')module.exports=ThornMarket;
