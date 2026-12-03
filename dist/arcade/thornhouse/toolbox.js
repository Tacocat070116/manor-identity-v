'use strict';
const ThornToolbox = (() => {
  const Paths=typeof module==='undefined'?ThornPaths:require('./attack-paths.js');
  const Ranges=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const Temper=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const Attack = typeof module === 'undefined' ? ThornAttacks : require('./attacks.js');
  const {formatMeters}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const compassReach=6,teethReach=44;
  function compassDescription(factor,hasPrism){
    if(hasPrism)return '이동 속도 +5%. 처음 맞힌 적 주위 '+formatMeters(teethReach*factor)+' 안에서 공구함의 휘두르기에 닿는 다른 적을 최대 셋까지 수정 이빨로 칩니다.';
    return '이동 속도 +5%. 공구함 사거리가 '+formatMeters(compassReach*factor)+' 늘어납니다. 가까운 적 쪽으로 최대 '+Number((.6*factor).toFixed(3))+'라디안까지 조준을 보정합니다.';
  }
  const descriptions = {
    seed:'가까운 적을 향해 공구함을 휘두릅니다. 방향키로 휘두를 방향을 정할 수 있습니다.',
    compass:compassDescription(1,false),
    split:'유물 하나당 타격 피해가 34% 증가합니다.',
    ember:'한 번 휘둘러 처음 맞힌 적 한 기를 3초간 불태웁니다. 기본 화상 피해는 공격력의 120%이며 1.5초마다 20%씩 강해집니다(최대 60%). 다시 맞히면 시간이 갱신되고, 둘 이상이 타면 화상 피해가 25% 줄어듭니다.',
    prism:'명중 지점 옆에 수정 이빨이 돋아 손이 닿는 다른 적 셋까지 긁습니다.',
    mirror:'벽이나 장애물을 치면 정면으로 공구함을 한 번 되받아칩니다.',
    coil:'첫 타격에서 손잡이의 전류가 근접 범위 안의 다른 적 한 기로 튑니다.',
    crescent:'첫 타격 뒤 공구함을 되감아 같은 범위를 72%의 위력으로 한 번 더 칩니다.',
    moon:'휘두를 때 정원사 바로 곁의 적을 정면에서 한 번 더 타격합니다.',
    lens:'세 번째 휘두르기는 사거리가 길어지고 피해가 35% 증가합니다.',
    bloom:'휘두르기의 사거리가 늘고 한 번에 맞힐 수 있는 적이 하나 늘어납니다.',
    echo:'네 번째 휘두르기가 명중하면 근접 범위 안의 주변 적 셋까지 55%의 충격 피해를 받습니다.',
    thorn:'공구함의 기본 공격력이 1 증가합니다.',
    feather:'공구함을 휘두르는 간격이 15% 짧아집니다.',
    amber:'한 개당 긴급 수리의 기본 대기시간이 9%씩 곱연산으로 줄고, 발동 후 4초간 한 개당 이동 속도 +3%를 얻습니다.',
    shears:'긴급 수리 적중 후 3초간 일반 공격 속도 +10%. 강화 단계당 긴급 수리 한 타에 고정 피해 0.25를 더합니다.',
    vial:'최대 체력과 현재 체력 +½칸. 전투 방 클리어 시 체력이 절반 이하면 ¼칸을 한 번 회복합니다.'
  };
  const pairDescriptions = {
    'compass:prism':'처음 맞힌 적에게서 수정 이빨 세 개가 갈라져, 각각 근접 범위 안의 다른 적 한 기를 찾아갑니다.',
    'split:crescent':'공구함을 비스듬히 휘두른 뒤 반대쪽에서 되감아, 앞의 두 궤적이 서로 교차합니다.',
    'mirror:coil':'공구함이 처음 부딪힌 벽이나 장애물에서 전류가 흐릅니다. 시전자 정면 70°에서 반사면과 시전자 모두에게 보이는 적을 찾습니다. 전류의 최대 사거리는 현재 휘두르기 사거리의 1 / 1.12 / 1.24 / 1.36배입니다(거울잎 미강화부터 3단계).'
  };
  const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const angleTo = (a,b) => Math.atan2(b.y-a.y,b.x-a.x);
  const angleDiff = (a,b) => Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
  function nearby(game, reach) {
    const p=game.player;
    return game.autoCandidates(p,{ideal:reach,max:reach}).filter(e=>game.reaches(e));
  }
  function visual(game, angle, reach, arc, fx, kind, motion) {
    game.swings.push({x:game.player.x,y:game.player.y,angle,reach,arc,fx,kind,motion,life:.19,duration:.19});
  }
  function spark(game, source, targets, power, attack) {
    const target=targets.find(e=>e!==source && game.canBasicAttack(e) && !attack.arcs.has(e.id) && game.hasTargetSight(source,e));
    if (!target) return;
    attack.arcs.add(target.id);
    game.traces.push({x:source.x,y:source.y,tx:target.x,ty:target.y,fx:'coil',life:.16});
    Attack.hit(game,target,power,attack,'coil');
  }
  function teeth(game, source, targets, power, attack) {
    const tracking=game.inventory.compass;
    const victims=targets.filter(e=>e!==source && dist(e,source)<(tracking?teethReach*Temper.value(game,'compass')/100:30) && game.hasTargetSight(source,e));
    if(tracking)victims.sort((a,b)=>dist(source,a)-dist(source,b));
    for(const e of victims.slice(0,3)){
      game.traces.push({x:source.x,y:source.y,tx:e.x,ty:e.y,fx:'prism',life:.13});
      Attack.hit(game,e,power*Temper.value(game,'prism')/100,attack,'prism');
    }
  }

  function sweep(game, move, kind='swing') {
    const {angle,reach,arc,power,attack}=move,bag=game.inventory,p=game.player;
    attack.bookHeading=angle;
    attack.origin??={x:p.x,y:p.y};
    const targets=nearby(game,reach).filter(e=>Paths.inSwing(p,angle,e,reach)&&Ranges.inRange(attack.origin,e,reach));
    const hits=targets.slice(0,2+p.pierce+Temper.rank(game,'bloom'));
    visual(game,angle,reach,arc,move.fx,kind,move.motion);
    const primary=hits[0];
    for(const e of hits)Attack.hit(game,e,power,attack,kind==='rebound'?'mirror':kind);
    if(kind==='return')return;
    if(primary && bag.prism)teeth(game,primary,targets,power,attack);
    if(primary && bag.coil && !bag.mirror)spark(game,primary,targets,power*Temper.value(game,'coil')/100,attack);
    if(primary && move.burst){
      const radius=30;
      for(const e of targets.filter(e=>e!==primary&&dist(e,primary)<radius&&game.hasTargetSight(primary,e)).slice(0,3)){
        game.traces.push({x:primary.x,y:primary.y,tx:e.x,ty:e.y,fx:'echo',life:.15});
        Attack.hit(game,e,power*Temper.value(game,'echo')/100,attack,'echo');
      }
    }
    if(kind!=='swing')return;
    if(bag.moon){
      visual(game,angle,24,arc,'moon','orbit');
      for(const e of targets)if(dist(p,e)<24+e.r)Attack.hit(game,e,power*Temper.value(game,'moon')/100,attack,'moon');
    }
    // Probe solid cover on the actual swing arc. Breakables are struck once per swing.
    let contact=null;
    for(const prop of [...game.beds]){
      const point={x:Math.max(prop.x,Math.min(p.x,prop.x+prop.w)),y:Math.max(prop.y,Math.min(p.y,prop.y+prop.h))};
      if(dist(p,point)>reach||angleDiff(angle,angleTo(p,point))>arc/2 || !game.reaches(point,prop))continue;
      if(!contact||dist(p,point)<dist(p,contact))contact=point;
      game.breakProp(prop,power);
    }
    if(!contact)for(const dir of [angle,angle-arc/2,angle+arc/2]){
      const x=p.x+Math.cos(dir)*reach,y=p.y+Math.sin(dir)*reach;
      if(x<15||x>465||y<22||y>283){contact={x:Math.max(15,Math.min(x,465)),y:Math.max(22,Math.min(y,283))};break}
    }
    if(contact && bag.mirror){
      if(bag.coil){
        // Start the arc on the exposed side of the struck surface.
        const gap=dist(p,contact)||1;
        contact={x:contact.x+(p.x-contact.x)*.01/gap,y:contact.y+(p.y-contact.y)*.01/gap};
        const arcReach=reach*Temper.value(game,'mirror')/100;
        const visible=nearby(game,arcReach).filter(e=>Paths.inSwing(p,angle,e,arcReach)&&game.clearPath(contact,e,1)).sort((a,b)=>dist(contact,a)-dist(contact,b));
        spark(game,contact,visible,power*Temper.value(game,'coil')/100,attack);
      }else{
        game.followSwings.push({...move,angle,power:power*Temper.value(game,'mirror')/100,wait:.11,kind:'rebound',fx:'mirror'});
      }
    }
    if(bag.crescent){
      const returningAngle=angle;
      game.followSwings.push({...move,angle:returningAngle,power:power*Temper.value(game,'crescent')/100,wait:.19,kind:'return',fx:'crescent'});
    }
  }
  function reachFor(bag,ranks,sequence,pierce=bag.bloom||0){
    const stats={inventory:bag,smithRanks:ranks};
    return 39+(bag.compass&&!bag.prism?compassReach*Temper.value(stats,'compass')/100:0)+(pierce+Temper.rank(stats,'bloom'))*4+(bag.lens&&sequence%3===0?12:0);
  }
  function plan(game, aim,sequence=game.player.volley+1) {
    const bag=game.inventory,p=game.player;
    const lance=!!bag.lens && sequence%3===0,burst=!!bag.echo && sequence%4===0;
    const motion=bag.split&&bag.crescent?'cross':null;
    const reach=reachFor(bag,game.smithRanks,sequence,p.pierce),profile=game.attackRange(game.basicRangeKey(sequence),reach);
    const arc=Paths.toolboxArc;
    const manual=aim.x||aim.y;
    const targets=game.autoCandidates(p,manual?{ideal:profile.max,max:profile.max}:profile,game.attackTarget);
    if(!manual && !targets.length)return {target:null,reach:profile.max,arc,lance,burst,motion,sequence};
    let angle=manual?Math.atan2(aim.y,aim.x):angleTo(p,targets[0]);
    if(manual && bag.compass && !bag.prism){
      const guided=targets.find(e=>angleDiff(angle,angleTo(p,e))<.6*Temper.value(game,'compass')/100);
      if(guided)angle=angleTo(p,guided);
    }

    const target=targets.find(e=>Paths.inSwing(p,angle,e,profile.max))||null;
    return {target,angle,reach:profile.max,arc,lance,burst,motion,sequence};
  }
  function fire(game,aim,prepared=plan(game,aim)){
    const {angle,reach,arc,lance,burst,motion}=prepared,p=game.player;
    if(angle===undefined)return;
    if(Math.abs(Math.cos(angle))>.05)p.face=Math.sign(Math.cos(angle));
    p.volley++;p.shoot=game.attackInterval;
    const power=game.attackPower*(1+Temper.value(game,'split')/100*(p.shots-1))*(lance?1+Temper.value(game,'lens')/100:1);
    const attack=Attack.volley(true,prepared.sequence,reach);
    attack.range=game.attackRange(game.basicRangeKey(prepared.sequence),reach);
    sweep(game,{angle,reach,arc,power,burst,motion,fx:Attack.style(game.inventory,{lance,burst}),attack});
    game.event('swing');
  }
  function update(game,dt,paused) {
    game.swings=game.swings.filter(s=>(s.life-=dt)>0);
    if(paused)return;
    const due=game.followSwings.filter(s=>(s.wait-=dt)<=1e-8);
    game.followSwings=game.followSwings.filter(s=>s.wait>1e-8);
    for(const move of due)sweep(game,move,move.kind);
  }
  return {descriptions,compassDescription,pairDescriptions,reachFor,plan,fire,update};
})();
if(typeof module!=='undefined')module.exports=ThornToolbox;
