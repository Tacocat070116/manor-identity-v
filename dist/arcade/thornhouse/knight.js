'use strict';
const ThornKnight=(()=>{
  const duration=7,cooldown=20,beats=6,fraction=.03,attackRatio=1.4;
  const capacity=2;
  const sections=[
    ['명예의 검','데하가 승부로 변경됩니다. 풍요의 전당을 펼쳐 공격과 방어에 함께 사용하는 명예로운 심장을 얻습니다.'],
    ['승부','현재 방에 7초 동안 풍요의 전당을 펼치고, 실제 체력과 별개인 명예로운 심장 2개를 얻습니다. 전당이 유지되는 동안 승부가 대결투로 변경됩니다. 전당이 끝나면 기록한 피해를 정산하고 쿨타임 20초가 시작됩니다.'],
    ['대결투','명예로운 심장 1개를 소비해 방 안에서 최대 체력이 가장 높은 공격 가능한 적에게 자동으로 6회 연속 공격합니다. 각 타격은 적의 현재 체력에서 이미 예약한 피해를 뺀 값(최소 0)의 3% + 기사 공격력의 140%를 피해로 기록합니다. 기록한 피해는 풍요의 전당이 끝날 때 한꺼번에 적용됩니다. 대결투 상대는 전당이 끝날 때까지 일반 공격 대상에서 제외되며, 다른 피해를 받아도 처치되지 않습니다. 실제 체력은 소비하지 않으며 연격 중에도 이동하거나 다른 적을 일반 공격할 수 있습니다.'],
    ['명예로운 심장','대결투에 사용하거나 방어를 위해 남겨둘 수 있습니다. 전당 안에서 실제 체력 피해를 받을 때 자동으로 1개를 소비해 한 번의 피해를 최대 1칸 막습니다. 다른 방어 효과로 피해를 모두 막으면 심장은 그대로 남습니다. 전당 중에는 처치, 체력 회복, 최대 체력 증가로도 충전되지 않으며, 전당이 끝나면 남은 심장은 사라집니다.']
  ];
  function activeHere(g){
    return !!g.hall&&g.hall.room===g.room&&g.clock<g.hall.end;
  }
  function guard(g,loss){
    if(loss<=0||!activeHere(g)||g.hall.hearts<=0)return 0;
    const slot=--g.hall.hearts;
    g.hall.guardAt=g.clock;
    g.event('hallGuard',{slot});
    return Math.min(loss,1);
  }
  function target(g){
    let best=null;
    for(const e of g.enemies)if(e.hp>0&&!e.shield&&(!best||e.max>best.max))best=e;
    return best;
  }
  function use(g){
    const h=g.hall,p=g.player;
    if(p.hp<=0)return false;
    if(!h){
      if(g.clock+1e-8<(g.duelReadyAt||0)||p.dashCD>0)return false;
      g.hall={room:g.room,start:g.clock,end:g.clock+duration,origin:{x:p.x,y:p.y},records:new Map(),series:[],hearts:capacity,pledges:[],guardAt:-Infinity,nextChord:g.clock+1.3};
      g.hallAfter=null;g.event('hallOpen');return true;
    }
    if(!activeHere(g))return false;
    if(!h.hearts){g.event('hallDenied');return false}
    const enemy=target(g);
    if(!enemy)return false;
    let row=h.records.get(enemy);
    if(!row){row={enemy,duels:0,damage:0,roses:0,hitAt:-Infinity,stage:-1};h.records.set(enemy,row)}
    if(g.attackTarget===enemy)g.attackTarget=null;
    const slot=--h.hearts,origin={x:p.x,y:p.y};
    row.duels++;h.pledges.push({at:g.clock,origin});
    // Fit even a last-instant press inside the same seven-second hall.
    const spacing=Math.min(.115,(h.end-g.clock)/beats);
    h.series.push({row,start:g.clock,spacing,next:0,hits:[],origin});
    g.event('hallPledge',{slot});return true;
  }
  function finish(g,h){
    if(g.hall!==h)return;
    const settlement={xp:0},marks=[];
    const eligible=new Set(g.room===h.room?g.enemies.filter(e=>e.hp>0&&!e.shield):[]);
    for(const row of h.records.values()){
      const enemy=row.enemy;
      if(row.damage<=0||!eligible.has(enemy)||enemy.shield||enemy.hp<=0)continue;
      const dealt=g.applyEnemyDamage(enemy,row.damage,false,0,'honorDuel',settlement);
      if(dealt>0)marks.push({x:enemy.x,y:enemy.y,r:enemy.r,damage:dealt});
    }
    g.duelReadyAt=h.end+cooldown;
    g.player.dashCD=Math.max(0,g.duelReadyAt-g.clock);
    g.hallAfter={room:h.room,start:h.end,pledges:h.pledges,origin:h.origin,marks,unused:h.hearts};
    g.hall=null;g.gainXP(settlement.xp);g.event('hallClose',{hit:marks.length>0});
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
        series.hits.push(stage);row.damage+=Math.max(0,e.hp-row.damage)*fraction+g.attackPower*attackRatio;row.stage=stage;row.hitAt=start+(stage+1)*spacing;
        if(stage===beats-1)row.roses++;
        g.event('duelStrike',{stage});
      }
    }
    h.series=h.series.filter(s=>s.next<beats||g.clock<s.start+s.spacing*beats+.44);
    if(g.clock+1e-8>=h.end)finish(g,h);
  }
  return {duration,cooldown,capacity,sections,activeHere,target,use,guard,tick};
})();
if(typeof module!=='undefined')module.exports=ThornKnight;
