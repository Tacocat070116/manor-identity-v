'use strict';
const ThornMercenary=(()=>{
  const {points:healthPoints}=typeof module==='undefined'?ThornHealth:require('./health-display.js');
  const {W,H,formatMeters}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Passives=typeof module==='undefined'?ThornPassives:require('./combat-passives.js');
  const Engravings=typeof module==='undefined'?ThornEngravings:require('./engravings.js');
  const blastRatio=1.2,burnDuration=5,burnInterval=.5,selfDamage=.5;
  const standard={recovery:4.5,bombardment:7,count:27,precision:9,burnPercent:6};
  const lead=.7,radius=22,afterglow=1.4,epsilon=1e-8;
  function profile(g){return Engravings.active(g,'hood')??standard}
  const summary=`녹색 두건을 얻으면 최대 체력이 ${healthPoints(2)} HP 늘고 ${healthPoints(2)} HP를 회복합니다. 체력이 초록색 굳은 의지로 표시되며, 데하가 지원 요청으로 변경됩니다.`;
  function burnStats(g,rules){
    const duration=Passives.burnDuration(g,burnDuration),percent=Number(Passives.burnDamage(g,rules.burnPercent).toFixed(3));
    return {duration,percent,total:Number((percent*duration/burnInterval).toFixed(3))};
  }
  function sections(cd=20,rules=standard,g){
    const burn=burnStats(g,rules);
    return [
    ['굳은 의지',`살아 있는 적이 남은 방에서 ${rules.recovery}초 동안 체력 피해를 받지 않으면 ${healthPoints(0.25)} HP를 회복하며, 이후에도 ${rules.recovery}초마다 반복합니다. 적의 공격이나 자신의 폭격으로 실제 체력이 줄면 처음부터 다시 셉니다. 완전히 막은 피해는 시간을 초기화하지 않습니다. 체력이 가득 차면 회복을 저장하지 않으며, 방을 이동하거나 전투가 끝나면 대기시간이 초기화됩니다.`],
    ['지원 요청 — 쿨타임 '+cd+'초','신호총을 쏘는 0.7초 동안 이동과 일반 공격이 멈춥니다. 발사 동작이 끝나면 다시 움직이며 공격할 수 있습니다. 폭격기는 신호탄 높이에서 방의 오른쪽 끝부터 왼쪽 끝까지 가로지릅니다. 포격 구역은 방의 가로 전체와 신호탄 위아래 '+formatMeters(60)+'입니다. 첫 폭탄이 떨어진 뒤 마지막 착탄까지 '+rules.bombardment+'초에 걸쳐 총 '+rules.count+'회 폭격합니다. 처음 '+rules.precision+'회는 구역 안에서 직전 표적을 제외한 적을 무작위로 겨냥합니다. 다른 표적이 없으면 그 한 발은 무작위 지점에 떨어집니다. 이후 '+(rules.count-rules.precision)+'회도 무작위 지점을 포격합니다. 착탄 0.7초 전에 표시된 위치는 고정됩니다. 쿨타임은 공습 종료부터 시작됩니다. 방을 떠나면 남은 공습이 취소됩니다.'],
    ['폭발과 화상','각 폭탄은 반경 '+formatMeters(radius)+' 안의 적에게 공격력의 120% 피해를 줍니다. 실제 피해를 입은 적은 '+burn.duration+'초 동안 0.5초마다 공격력의 '+burn.percent+'%씩, 총 '+burn.total+'%의 화상 피해를 받습니다. 다시 맞으면 다음 화상 피해 시각은 그대로 유지되고 지속시간이 '+burn.duration+'초로 갱신됩니다.'],
    ['아군 오폭 주의',`자신의 폭발 안에서는 ${healthPoints(selfDamage)} HP의 고정 기본 피해를 받습니다. 자기 폭격으로는 화상을 입지 않습니다. 오폭은 최소 0.6초 간격으로 적용되며 적의 공격에 대한 피격 무적을 주지 않습니다.`]
  ]}
  function init(g){g.airRaid=null;g.airBurns=new Map();g.airFlashes=[];g.selfBlastReady=0;g.combatHealAt=null}
  function signalRemaining(g,at=g.clock){
    const left=g.airRaid?g.airRaid.start+lead-at:0;
    return left>epsilon?left:0;
  }
  function finish(g,at){
    if(!g.airRaid)return;
    g.airRaid=null;g.player.dashCD=Math.max(0,g.skillCooldown-(g.clock-at));
  }
  function clear(g){finish(g,g.clock);g.airBurns.clear();g.airFlashes=[];g.selfBlastReady=0;g.combatHealAt=null}
  function warn(g,raid){
    const index=raid.warned++,at=raid.start+index*raid.interval;
    const {left,right,top,bottom}=raid;
    const candidates=index<raid.rules.precision?g.enemies.filter(e=>e.id!==raid.lastTargetId&&e.hp>0&&!e.shield&&e.x>=left&&e.x<=right&&e.y>=top&&e.y<=bottom):[];
    const target=candidates.length?candidates[Math.floor(g.rng()*candidates.length)]:null;
    raid.lastTargetId=target?.id??null;
    const x=target?target.x:left+g.rng()*(right-left),y=target?target.y:top+g.rng()*(bottom-top);
    raid.bombs.push({index,x,y,warnAt:at,at:at+lead,aimed:!!target});
  }
  function start(g){
    const {x,y}=g.player,rules=profile(g),duration=lead+rules.bombardment;
    const raid={rules,duration,interval:rules.bombardment/(rules.count-1),x,y,face:g.player.face,start:g.clock,end:g.clock+duration,left:19,right:W-19,lastTargetId:null,
      top:Math.max(26,y-60),bottom:Math.min(H-22,y+60),warned:0,landed:0,bombs:[]};
    g.airRaid=raid;warn(g,raid);g.event('supportCall');
  }
  function impact(g,bomb,burnPercent){
    const power=g.attackPower;
    for(const e of [...g.enemies]){
      if(e.hp<=0||e.shield||Math.hypot(e.x-bomb.x,e.y-bomb.y)>radius+e.r)continue;
      if(g.damage(e,power*blastRatio,false,0,'airBlast')>0&&e.hp>0){
        const burn=g.airBurns.get(e)??{next:bomb.at+burnInterval};
        burn.percent=burnPercent;burn.end=bomb.at+Passives.burnDuration(g,burnDuration);g.airBurns.set(e,burn);
      }
    }
    g.airFlashes.push(bomb);g.event('airImpact',{index:bomb.index});
    if(Math.hypot(g.player.x-bomb.x,g.player.y-bomb.y)<=radius+6)
      g.hurt('selfBlast',bomb,selfDamage);
  }
  function tick(g){
    // Merge warnings, landings and independent fire ticks in simulation-time order.
    while(g.phase==='play'){
      const raid=g.airRaid,warning=raid&&raid.warned<raid.rules.count?raid.start+raid.warned*raid.interval:Infinity;
      const bomb=raid?.bombs[raid.landed],landing=bomb?.at??Infinity;
      // A pending landing can renew a burn before it expires, even on a late frame.
      const through=Math.min(warning,landing,g.clock);
      let nextFire=Infinity,enemy;
      for(const [e,burn] of g.airBurns){
        if(e.hp<=0||!g.enemies.includes(e)||burn.end+epsilon<Math.min(through,burn.next)){g.airBurns.delete(e);continue}
        if(burn.next<=burn.end+epsilon&&burn.next<nextFire){nextFire=burn.next;enemy=e}
      }
      if(Math.min(warning,landing,nextFire)>g.clock+epsilon)break;
      if(nextFire<=warning&&nextFire<=landing){
        const burn=g.airBurns.get(enemy);burn.next+=burnInterval;
        g.damage(enemy,Passives.burnDamage(g,g.attackPower*burn.percent/100),false,0,'airBurn');
      }else if(warning<=landing)warn(g,raid);
      else{
        raid.landed++;
        impact(g,bomb,raid.rules.burnPercent);
        if(raid.landed===raid.rules.count)finish(g,raid.end);
      }
    }
    g.airFlashes=g.airFlashes.filter(b=>g.clock-b.at<afterglow);
  }
  function recover(g,dt){
    if(!g.inventory.hood||g.player.hp<=0||g.player.hp>=g.player.max||!g.enemies.some(e=>e.hp>0)){g.combatHealAt=null;return}
    const {recovery}=profile(g);
    g.combatHealAt??=g.clock-dt+recovery;
    if(g.clock+epsilon<g.combatHealAt)return;
    g.combatHealAt+=recovery;
    const p=g.player;
    if(p.hp<p.max){p.hp=Math.min(p.max,p.hp+.25);g.event('willHeal')}
  }
  return {profile,burnStats,lead,radius,afterglow,summary,sections,signalRemaining,init,clear,start,tick,recover};
})();
if(typeof module!=='undefined')module.exports=ThornMercenary;
