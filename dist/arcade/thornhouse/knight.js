'use strict';
const ThornKnight=(()=>{
  const {points:healthPoints}=typeof module==='undefined'?ThornHealth:require('./health-display.js');
  const Engravings=typeof module==='undefined'?ThornEngravings:require('./engravings.js');
  const duration=7,cooldown=20,beats=6,fraction=.03,attackRatio=1.35;
  const capacity=2;
  const hitRules='각 타격은 적의 현재 체력에서 이미 예약한 피해를 뺀 값(최소 0)의 3% + 기사 공격력의 135%를 피해로 기록합니다. 기록한 피해는 풍요의 전당이 끝날 때 한꺼번에 적용됩니다. 대결투 상대는 전당이 끝날 때까지 일반 공격 대상에서 제외되며, 다른 피해를 받아도 처치되지 않습니다. 방에 살아 있는 적이 한 기만 남고 기록한 대결투 피해로 그 적을 처치할 수 있게 되면, 1초 뒤 전당을 닫고 피해를 정산합니다. 실제 체력은 소비하지 않으며 연격 중에도 이동하거나 다른 적을 일반 공격할 수 있습니다.';
  const sections=[
    ['명예의 검','데하가 승부로 변경됩니다. 풍요의 전당을 펼쳐 공격과 방어에 함께 사용하는 명예로운 심장을 얻습니다.'],
    ['승부','현재 방에 최대 7초 동안 풍요의 전당을 펼치고, 실제 체력과 별개인 명예로운 심장 2개를 얻습니다. 전당이 유지되는 동안 승부가 대결투로 변경됩니다. 전당이 끝나면 기록한 피해를 정산하고 기본 쿨타임 20초가 시작됩니다.'],
    ['대결투','명예로운 심장 1개를 소비해 방 안에서 최대 체력이 가장 높은 공격 가능한 적에게 자동으로 6회 연속 공격합니다. '+hitRules],
    ['명예로운 심장',`대결투에 사용하거나 방어를 위해 남겨둘 수 있습니다. 전당 안에서 실제 체력 피해를 받을 때 자동으로 1개를 소비해 한 번의 피해를 최대 ${healthPoints(1)} HP 막습니다. 다른 방어 효과로 피해를 모두 막으면 심장은 그대로 남습니다. 전당 중에는 처치, 체력 회복, 최대 체력 증가로도 충전되지 않으며, 전당이 끝나면 남은 심장은 사라집니다.`]
  ];
  function details(engraving){
    if(!engraving)return sections;
    return sections.map(([name,body])=>[name,name==='대결투'?engraving.description+' '+hitRules:body]);
  }
  function record(h,enemy){
    let row=h.records.get(enemy);
    if(!row){
      row={enemy,duels:0,damage:0,roses:0,hitAt:-Infinity,stage:-1};
      h.records.set(enemy,row);
    }
    return row;
  }
  function reserve(g,row,attack){
    row.damage+=(Math.max(0,row.enemy.hp-row.damage)*fraction+attack*attackRatio)*g.targetFactor(row.enemy);
    if(row.enemy.court?.design){row.enemy.mimeInk=null;row.enemy.flash=.19}
  }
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
      if(p.dashCD>1e-8)return false;
      const engraving=Engravings.active(g,'honorSword');
      g.hall={engraving,bonusDuel:!!engraving,room:g.room,start:g.clock,end:g.clock+duration,origin:{x:p.x,y:p.y},records:new Map(),series:[],hearts:capacity,pledges:[],guardAt:-Infinity,nextChord:g.clock+1.3};
      g.hallAfter=null;g.event('hallOpen');return true;
    }
    if(!activeHere(g))return false;
    if(!h.hearts&&!h.bonusDuel){g.event('hallDenied');return false}
    const enemy=target(g);
    if(!enemy)return false;
    const row=record(h,enemy);
    if(g.attackTarget===enemy)g.attackTarget=null;
    const slot=h.bonusDuel?null:--h.hearts,origin={x:p.x,y:p.y};
    h.bonusDuel=false;
    row.duels++;h.pledges.push({at:g.clock,origin});
    // Fit even a last-instant press inside the same seven-second hall.
    const count=h.engraving?.beats??beats,spacing=Math.min(.115,(h.start+duration-g.clock)/count);
    h.series.push({row,count,start:g.clock,spacing,next:0,hits:[],origin});
    g.event('hallPledge',{slot});return true;
  }
  function refreshExecution(g,at=g.clock){
    const h=g.hall;
    if(!h||!h.records.size)return;
    let last=null;
    if(g.room===h.room){
      for(const e of g.enemies){
        if(e.hp<=0)continue;
        if(last){last=null;break}
        last=e;
      }
    }
    const lethal=last&&!last.shield&&!g.bossPhaseFloor(last)&&h.records.get(last)?.damage>=last.hp?last:null;
    if(lethal===(h.executionTarget??null))return;
    h.executionTarget=lethal;
    const naturalEnd=h.start+duration;
    h.end=lethal?Math.min(naturalEnd,at+1):naturalEnd;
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
    g.player.dashCD=Math.max(0,h.end+g.skillCooldown-g.clock);
    g.hallAfter={room:h.room,start:h.end,openedAt:h.start,pledges:h.pledges,origin:h.origin,marks,unused:h.hearts};
    g.hall=null;g.gainXP(settlement.xp);g.event('hallClose',{hit:marks.length>0});
  }
  function tick(g){
    if(g.hallAfter&&g.clock-g.hallAfter.start>1)g.hallAfter=null;
    const h=g.hall;if(!h)return;
    // Other attacks, a new wave or a room change may alter eligibility between beats.
    refreshExecution(g);
    if(g.clock>=h.nextChord&&g.clock<h.end){h.nextChord+=1.65;g.event('hallChord')}
    const due=[];
    for(const series of h.series){
      const {row,start,spacing,count}=series,e=row.enemy;
      if(e.hp<=0||h.room!==g.room||!g.enemies.includes(e)){series.next=count;continue}
      while(series.next<count){
        const at=start+(series.next+1)*spacing;
        if(at>Math.min(g.clock,h.end)+1e-8)break;
        due.push({series,at,stage:series.next++});
      }
    }
    // Overlapping duels can cross the lethal threshold between two render frames.
    for(const {series,at,stage} of due.sort((a,b)=>a.at-b.at)){
      const {row,count}=series,e=row.enemy;
      if(e.shield||at>h.end+1e-8)continue;
      series.hits.push(stage);const attack=g.attackPower;reserve(g,row,attack);row.stage=stage;row.hitAt=at;
      const final=stage===count-1;
      if(final){
        row.roses++;
        if(h.engraving){
          series.sweep={x:e.x,y:e.y};
          for(const other of g.enemies){
            if(other===e||other.hp<=0||other.shield)continue;
            if(Math.hypot(other.x-e.x,other.y-e.y)<=h.engraving.sweepRadius+other.r&&g.clearPath(e,other,1))
              reserve(g,record(h,other),attack);
          }
        }
      }
      refreshExecution(g,at);
      g.event('duelStrike',{stage,final});
    }
    h.series=h.series.filter(s=>s.next<s.count||g.clock<s.start+s.spacing*s.count+.44);
    if(g.clock+1e-8>=h.end)finish(g,h);
  }
  return {duration,cooldown,capacity,sections,details,activeHere,target,use,guard,tick,refreshExecution};
})();
if(typeof module!=='undefined')module.exports=ThornKnight;
