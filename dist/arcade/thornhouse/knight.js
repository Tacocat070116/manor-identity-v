'use strict';
const ThornKnight=(()=>{
  const duration=7,cooldown=20,beats=6,fraction=.03,attackRatio=1.4;
  const sections=[
    ['명예의 검','데하가 승부로 변경됩니다. 풍요의 전당을 펼쳐 자신의 심장을 걸고 화려한 대결투를 진행합니다. 대결투로 기록한 피해는 전당이 끝날 때 한꺼번에 적용되며, 처치한 적에게 바친 심장은 되돌아옵니다.'],
    ['승부','방을 7초간 풍요의 전당으로 바꿉니다. 전당이 유지되는 동안 기사의 체력이 장미빛으로 빛나는 명예로운 심장으로 변하고, 승부가 대결투로 변경됩니다. 체력 변환 시 현재 남은 체력은 그대로 유지됩니다. 대결투 종료 정산 후 쿨타임은 20초입니다.'],
    ['대결투','명예로운 심장 1칸을 소모하여, 방 안에서 최대 체력이 가장 높은 적에게 빠르고 화려한 검술로 6회 연속 공격합니다. 각 타격은 적중 시점의 적 현재 체력의 3% + 기사 공격력의 140%에 해당하는 피해를 기록합니다. 기록한 피해는 풍요의 전당이 종료될 때 해당 적에게 한꺼번에 적용됩니다. 6연격은 자동으로 진행되며, 공격 중에도 자유롭게 이동할 수 있습니다. 사용 후 체력이 0 이하가 되는 경우에는 사용할 수 없습니다.'],
    ['명예로운 심장','풍요의 전당에서 기사가 사용하는 특수한 체력입니다. 대결투를 사용할 때마다 1칸을 소모합니다. 전당이 유지되는 동안 또는 전당 종료 시 적용되는 피해로 적이 처치되면, 해당 적에게 대결투로 사용한 심장만큼 돌려받습니다. 피격으로 잃은 체력은 반환되지 않습니다. 전당이 끝나면 남은 체력은 일반 체력으로 돌아옵니다.']
  ];
  function target(g){
    let best=null;
    for(const e of g.enemies)if(e.hp>0&&!e.shield&&(!best||e.max>best.max))best=e;
    return best;
  }
  function use(g){
    const h=g.hall,p=g.player;
    if(!h){
      if(g.clock+1e-8<(g.duelReadyAt||0)||p.dashCD>0)return false;
      g.hall={room:g.room,start:g.clock,end:g.clock+duration,origin:{x:p.x,y:p.y},records:new Map(),series:[],spent:0,nextChord:g.clock+1.3,lastPledge:-Infinity};
      g.hallAfter=null;g.event('hallOpen');return true;
    }
    if(p.hp<=1){g.event('hallDenied');return false}
    if(h.room!==g.room||g.clock>=h.end)return false;
    const enemy=target(g);
    if(!enemy)return false;
    let row=h.records.get(enemy);
    if(!row){row={enemy,hearts:0,damage:0,roses:0,hitAt:-Infinity,stage:-1};h.records.set(enemy,row)}
    p.hp-=1;row.hearts++;h.spent++;h.lastPledge=g.clock;h.spentSlot=Math.ceil(p.hp);
    // Fit even a last-instant press inside the same seven-second hall.
    const spacing=Math.min(.115,(h.end-g.clock)/beats);
    h.series.push({row,start:g.clock,spacing,next:0,hits:[],origin:{x:p.x,y:p.y}});
    g.event('hallPledge');return true;
  }
  function finish(g,h){
    if(g.hall!==h)return;
    const settlement={xp:0},marks=[];
    const eligible=new Set(g.room===h.room?g.enemies.filter(e=>e.hp>0&&!e.shield):[]);
    for(const row of h.records.values()){
      if(row.damage>0&&eligible.has(row.enemy))g.applyEnemyDamage(row.enemy,row.damage,false,0,'honorDuel',settlement);
    }
    let refund=0;
    for(const row of h.records.values()){
      const {enemy,hearts,damage}=row,won=enemy.hp<=0;
      if(won)refund+=hearts;
      marks.push({x:enemy.x,y:enemy.y,r:enemy.r,hearts,damage,won});
    }
    const beforeReturn=g.player.hp;
    g.player.hp=Math.min(g.player.max,g.player.hp+refund);
    g.duelReadyAt=h.end+cooldown;
    g.player.dashCD=Math.max(0,g.duelReadyAt-g.clock);
    g.hallAfter={room:h.room,start:h.end,spent:h.spent,origin:h.origin,marks,refund,beforeReturn,afterReturn:g.player.hp};
    g.hall=null;g.gainXP(settlement.xp);g.event('hallClose',{refund,hit:marks.some(m=>m.damage>0)});
  }
  function tick(g){
    if(g.hallAfter&&g.clock-g.hallAfter.start>1)g.hallAfter=null;
    const h=g.hall;if(!h)return;
    if(g.clock>=h.nextChord&&g.clock<h.end){h.nextChord+=1.65;g.event('hallChord')}
    for(const series of h.series){
      const {row,start,spacing}=series,e=row.enemy;
      if(e.hp<=0||h.room!==g.room||!g.enemies.includes(e)){series.next=beats;continue}
      while(series.next<beats&&start+(series.next+1)*spacing<=Math.min(g.clock,h.end)+1e-8){
        const stage=series.next++;
        if(e.shield)continue;
        series.hits.push(stage);row.damage+=e.hp*fraction+g.attackPower*attackRatio;row.stage=stage;row.hitAt=start+(stage+1)*spacing;
        if(stage===beats-1)row.roses++;
        g.event('duelStrike',{stage});
      }
    }
    h.series=h.series.filter(s=>s.next<beats||g.clock<s.start+s.spacing*beats+.44);
    if(g.clock+1e-8>=h.end)finish(g,h);
  }
  return {duration,cooldown,sections,target,use,tick};
})();
if(typeof module!=='undefined')module.exports=ThornKnight;
