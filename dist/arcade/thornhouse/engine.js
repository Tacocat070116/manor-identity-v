'use strict';
const ThornGame=(()=>{
  const {points:healthPoints}=typeof module==='undefined'?ThornHealth:require('./health-display.js');
  const {W,H,DIRS,FLOORS,NORMAL_ROOM_LIMIT,isBossRoom,seeded,shuffled,newFloor,finishBranch,furnish}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Court=typeof module==='undefined'?ThornCourt:require('./boss-court.js');
  const Foes=typeof module==='undefined'?ThornFoes:require('./menagerie.js');
  const Grafts=typeof module==='undefined'?ThornGrafts:require('./grafts.js');
  const Field=typeof module==='undefined'?ThornFieldRelics:require('./field-relics.js');
  const Ranges=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const Paths=typeof module==='undefined'?ThornPaths:require('./attack-paths.js');
  const Tactics=typeof module==='undefined'?ThornTactics:require('./tactics.js');
  const Market=typeof module==='undefined'?ThornMarket:require('./market.js');
  const Survivors=typeof module==='undefined'?ThornSurvivors:require('./survivors.js');
  const Passives=typeof module==='undefined'?ThornPassives:require('./combat-passives.js');
  const Utility=typeof module==='undefined'?ThornUtility:require('./utility-relics.js');
  const Survival=typeof module==='undefined'?ThornSurvival:require('./survival-relics.js');
  const Smith=typeof module==='undefined'?ThornSmith:require('./smith.js');
  const CoreTemper=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const Trinkets=typeof module==='undefined'?ThornTrinkets:require('./trinkets.js');
  const Equipment=typeof module==='undefined'?ThornEquipment:require('./equipment.js');
  const Books=typeof module==='undefined'?ThornBooks:require('./spellbooks.js');
  const STAIRS={x:W/2,y:H/2},ENTRY=[[W/2,48],[W-41,H/2],[W/2,H-48],[41,H/2]];
  const Shotgun=typeof module==='undefined'?ThornShotgun:require('./toy-shotgun.js');
  const Haste=typeof module==='undefined'?ThornHaste:require('./attack-speed.js');
  const RELICS={
    [Shotgun.id]:Shotgun.relic,
    ...Grafts.newRelics,...Field.relics,...Utility.relics,...Survival.relics,
    seed:{name:'가시 씨앗',description:'가까운 적에게 씨앗을 자동으로 발사합니다.'},
    split:{name:'쌍떡잎',description:'씨앗을 한 발 더 쏩니다. 피해가 나뉘어 모든 씨앗을 맞히면 기본 사격보다 유물 하나당 34% 더 강합니다.',limit:2},
    thorn:{name:'붉은 가시',description:'씨앗 한 발의 공격력이 1 증가합니다.',limit:3},
    feather:{name:'밤나방의 날개',description:'씨앗을 쏘는 간격이 15% 짧아집니다.',limit:3},
    vial:{name:'새벽 이슬',description:`최대 체력이 ${healthPoints(0.5)} HP 늘고, 획득 즉시 ${healthPoints(0.5)} HP를 회복합니다. 전투 방 클리어 시 체력이 절반 이하면 ${healthPoints(0.25)} HP를 회복합니다. 클리어 회복은 보유 개수와 무관하게 한 번입니다.`,limit:3},
    bloom:{name:'회귀화',description:'씨앗이 적을 한 번 더 관통합니다.',limit:2},
    amber:{name:'호박빛 꽃가루',description:'한 개당 기술 대기시간이 9%씩 곱연산으로 줄고, 기술 사용 후 4초간 한 개당 이동 속도 +3%를 얻습니다.',limit:3},
    echo:{name:'봉선화 꼬투리',description:'네 번째 사격이 적에게 맞으면 명중 지점에서 2m 안의 다른 적 최대 셋에게 명중 피해의 55%를 줍니다.',limit:1}
  };
  const relicPercent=27,bookPercent=9;
  const nonRelicChance=(100-relicPercent)/100,junkChance=(100-relicPercent-bookPercent)/100;
  const categoryLabels={attack:'공격',utility:'유틸',survival:'생존',equipment:'기본 장비'};
  for(const [id,relic] of Object.entries(RELICS)){
    if(id==='seed')relic.category='equipment';
    else if(id==='vial')relic.category='survival';
    else if(['amber','compass'].includes(id))relic.category='utility';
    else if(!relic.category)relic.category='attack';
  }
  const scaledEnemyHP=(base,level)=>base*(100+5*(Math.max(1,Math.min(level,20))-1))/100;
  const cap=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const unit=(x,y)=>{const n=Math.hypot(x,y);return n?{x:x/n,y:y/n}:{x:0,y:0}};
  const overlaps=(x,y,r,b)=>Math.hypot(x-cap(x,b.x,b.x+b.w),y-cap(y,b.y,b.y+b.h))<r;
  function incomingAngle(p,kind,source){
    if(!source)return null;
    if(kind==='projectile'&&Math.hypot(source.vx,source.vy)>0)return Math.atan2(-source.vy,-source.vx);
    const dx=source.x+(source.shape==='lane'?source.w/2:0)-p.x;
    const dy=source.y+(source.shape==='lane'?source.h/2:0)-p.y;
    return Math.hypot(dx,dy)>.5?Math.atan2(dy,dx):null;
  }
  const guardianHealth=[84,173,340].map(hp=>hp*1.75);
  const guardianMoves=[
    ['fan','charge','ring','scissors','furrow'],
    ['ring','bloom','fan','wheel','scissors','charge'],
    ['bloom','ring','charge','furrow','wheel','scissors']
  ];
  function angles(e,level){
    const angry=e.hp<=e.max*.5,ring=e.action==='ring';
    if(e.action==='scissors')return [-.68,-.50,-.32,-.14,.14,.32,.50,.68].map(v=>e.angle+v);
    if(e.action==='wheel')return Array.from({length:8+level},(_,i)=>e.angle+i*Math.PI*2/(8+level));
    const count=ring?11+level*2+(angry?2:0):7+level*2;
    return Array.from({length:count},(_,i)=>e.angle+(ring?i*Math.PI*2/count:(i-(count-1)/2)*.18));
  }
  function clearLine(a,b,props,radius){
    const dx=b.x-a.x,dy=b.y-a.y,steps=Math.ceil(Math.hypot(dx,dy)/10);
    for(let i=1;i<=steps;i++)if(props.some(p=>overlaps(a.x+dx*i/steps,a.y+dy*i/steps,radius,p)))return false;
    return true;
  }
  // Chasers share a distance field. Breaking an obstacle immediately invalidates it.
  const GRID=16,COLS=Math.ceil(W/GRID),ROWS=Math.ceil(H/GRID);
  const cell=(x,y)=>cap(Math.floor(y/GRID),0,ROWS-1)*COLS+cap(Math.floor(x/GRID),0,COLS-1);
  const center=i=>({x:(i%COLS+.5)*GRID,y:(Math.floor(i/COLS)+.5)*GRID});
  function navField(player,props){
    const costs=new Int16Array(COLS*ROWS).fill(-1);
    for(let i=0;i<costs.length;i++){
      const p=center(i);if(p.x<19||p.x>W-19||p.y<26||p.y>H-22||props.some(b=>overlaps(p.x,p.y,8,b)))costs[i]=-2;
    }
    const start=cell(player.x,player.y),queue=[start];costs[start]=0;
    for(let i=0;i<queue.length;i++)for(const d of DIRS){
      const a=queue[i],x=a%COLS+d.x,y=Math.floor(a/COLS)+d.y,b=y*COLS+x;
      if(x<0||x>=COLS||y<0||y>=ROWS||costs[b]!==-1)continue;
      costs[b]=costs[a]+1;queue.push(b);
    }
    return costs;
  }
  // Defense belongs to the target. Penetration belongs only to the current attacker.
  const baseArmor={mob:1,bud:1,mini:3,mid:5,boss:7};
  const nonnegative=n=>Number.isFinite(n)?Math.max(0,n):0;
  const Armor={
    base(type,floor){return (baseArmor[type]??0)+floor},
    resolve(armor,reduction,penetration){
      const base=nonnegative(armor),pierce=nonnegative(penetration);
      const remaining=Math.max(0,base-nonnegative(reduction));
      const ignored=Math.min(pierce,remaining),effective=remaining-ignored;
      const excess=pierce-ignored,bonus=excess*.30;
      return {base,reduction:base-remaining,remaining,ignored,effective,excess,bonus,
        multiplier:Math.max(0,(100-effective+bonus)/100)};
    }
  };
  const BASE_ATTACK=2;
  class Run{
    constructor(seed=Math.floor(Math.random()*4294967295)){
      this.seed=seed;const roll=seeded(seed);this.floorSeeds=FLOORS.map(()=>Math.floor(roll()*0xffffffff));this.rng=seeded(Math.floor(roll()*0xffffffff));
      this.bossRoster=Court.roster(seed);this.floor=0;this.visited=0;this.shards=0;this.crafted=0;this.broken=0;this.guardians=0;
      this.player={x:W/2,y:H/2,hp:4,max:4,power:BASE_ATTACK,interval:this.baseAttackInterval,shots:1,pierce:0,cooldown:5,invul:0,dashCD:0,dashTime:0,dx:0,dy:1,face:1,shoot:0,moving:false,toolCD:0,toolTime:0,volley:0};
      this.level=1;this.overflowLevel=0;this.xp=0;this.points=0;this.talents={};this.fightsWon=0;
      this.fieldSlots=[];this.bellReady=0;this.forkHasteUntil=0;this.forkHaste=0;this.inventory={seed:1};this.trinkets={};this.book=null;this.phase='title';this.clock=0;this.elapsed=0;this.kills=0;this.events=[];this.offers=[];this.enemySerial=0;
      this.character=null;
      Passives.init(this);Market.init(this);Smith.init(this);this.makeFloor();this.resetArena();
    }
    makeFloor(){
      const map=newFloor(this.floorSeeds[this.floor],this.floor);
      this.rooms=map.rooms;this.roomId=map.start;this.floorRoomCount=0;this.branchPlan=map;
      for(const r of this.rooms.filter(isBossRoom)){
        r.bossIdentity=Court.identity(r.type,this.bossRoster[this.floor][r.type],this.floor);
        if(r.type==='boss')r.name=r.bossIdentity.name;
      }
    }
    resetArena(){this.bossStage=null;this.courtImpacts=[];this.mobImpacts=[];this.courtResidue=[];this.faults=[];this.bookQueue=[];this.bookMarkTarget=null;this.waterStream=null;this.fieldMemory=new WeakMap();this.attackTarget=null;this.velocity={x:0,y:0};this.patternStrokes=[];this.patternMarks=[];this.enemies=[];this.defeatMarks=[];this.bolts=[];this.traces=[];this.hostile=[];this.particles=[];this.hazards=[];this.beds=[];this.nav=null;this.navKey='';this.wave=0;this.nextWave=0;this.waveDelay=0;this.stairArmed=false;this.nextAttackCue=0}
    get room(){return this.rooms[this.roomId]}
    get theme(){return FLOORS[this.floor]}
    get shardCost(){return 7+this.crafted*3}
    get xpGoal(){return 14+(this.level+this.overflowLevel-1)*10}
    get reloading(){return !!this.inventory.toyShotgun&&Shotgun.remaining(this)>1e-8}
    get attackPower(){
      const foodBonus=.05*(this.foods.food04||0)+(this.pendants.pendant08?.02*Market.count(this,'food'):0)
        +(this.player.hp<=this.player.max/2?.08*(this.foods.food09||0):0);
      const levelPower=.05*(this.level+this.overflowLevel-1);
      return (this.player.power+levelPower+CoreTemper.rank(this,'thorn')*.20)*Smith.factor(this,'attack')*(1+.06*(this.talents.aim||0))*(1+foodBonus)*(1+Trinkets.bonus(this,'attack'))*(1+Passives.stat(this,'attack')/100);
    }
    get bonusAttackPower(){return Math.max(0,this.attackPower-BASE_ATTACK)}
    get baseAttackInterval(){return .46}
    get attackInterval(){
      const normal=this.player.interval*CoreTemper.intervalFactor(this,'feather')/Smith.factor(this,'haste')/(1+Trinkets.bonus(this,'haste'))/(1+Grafts.talents.focus.step/100*(this.talents.focus||0)+.06*(this.foods.food06||0))
        /(1+Passives.stat(this,'haste')/100+(this.pendants.pendant01?.04:0)+(this.pendants.pendant06&&this.clock<this.passiveCastUntil?.08:0));
      return this.clock<this.forkHasteUntil?normal/(1+this.forkHaste):normal;
    }
    moveRate(enemy){return (1-.05*(enemy.forkScale||0))*(enemy.bookFrostUntil>this.clock?1-enemy.bookSlow:1)}
    enemySpeed(enemy,base){return base*1.05*this.moveRate(enemy)*(enemy.type==='mob'?1-Math.min(.30,Math.max(enemy.snaredUntil>this.clock?.30:0,Passives.stat(this,'slow')/100+(this.pendants.pendant04?.10:0))):1)}
    get cooldownFactor(){
      return this.player.cooldown/5*CoreTemper.intervalFactor(this,'amber')/(1+.07*(this.talents.breath||0))/(1+Trinkets.bonus(this,'abilityHaste')+.05*(this.foods.food08||0)+(this.pendants.pendant07?.06:0));
    }
    get skillCooldown(){return 5*this.cooldownFactor}
    gainXP(amount){
      if(!Number.isFinite(amount)||amount<=0)return;
      this.xp+=amount;
      const before=this.level,priorOverflow=this.overflowLevel;
      while(this.xp>=this.xpGoal){
        this.xp-=this.xpGoal;
        if(this.level<20){this.level++;this.points++}
        else this.overflowLevel++;
      }
      this.event('xp',{levels:this.level-before,overflow:this.overflowLevel-priorOverflow});
    }
    learn(key){
      if(this.reloading||this.phase!=='play'||this.points<=0||!Object.hasOwn(Grafts.talents,key))return false;
      if(key==='focus'&&!Haste.status(this).useful)return false;
      this.talents[key]=(this.talents[key]||0)+1;this.points--;return true;
    }
    event(type,data={}){
      if(['enter','clear','guardian'].includes(type))this.updateTrail();
      this.events.push({type,...data})}
    start(character=Survivors.defaultId){
      if(this.phase!=='title'||!Survivors.isPlayable(character))return false;
      this.character=character;this.phase='play';this.enter(this.roomId);this.draft(true);
      return true;
    }
    enter(id,from){
      for(const e of this.enemies)if(e.court)Court.retireShelves(this,e.id);
      this.resetArena();this.roomId=id;this.battleLevel=this.level;Passives.enter(this);const room=this.room,p=this.player;
      if(this.branchPlan&&this.floorRoomCount===NORMAL_ROOM_LIMIT-2&&!room.countedForGuardian&&this.branchPlan.exits[id]&&!isBossRoom(room)){
        finishBranch(this.branchPlan,room);this.branchPlan=null;
      }
      if(!room.props)room.props=furnish(room,this.floor);this.beds=room.props;Market.furnish(room);
      [p.x,p.y]=from===undefined?[W/2,H/2]:ENTRY[from];p.dashTime=0;p.invul=.66;
      const fresh=!room.visited;room.visited=true;if(fresh)this.visited++;
      if(fresh&&room.clear)this.countClearedRoom(room);
      if(!room.clear){
        if(isBossRoom(room)){
          const identity=room.bossIdentity;
          const enemy=this.spawn(room.type,W/2,H/2-(room.type==='boss'?20:14),identity.profile);
          enemy.court=identity;enemy.fire=.10;
          // Reserve the actual opener once on entry. HUD and codex reads never roll.
          if(identity.review)enemy.openingMove=Court.choose(this,enemy,identity.moves);
          // The tall regalia rises above the ground. Contact uses only the planted body's footprint.
          enemy.r=Math.round(identity.design.size*.24);
        }else{
          const early=this.floor===0&&room.depth<=2;
          this.nextWave=early?0:(room.seed%5<2+this.floor?1:0);
          this.spawnWave(false);
        }
      }
      this.event('enter',{fresh});
    }
    countClearedRoom(room){
      if(!room.visited||!room.clear||room.countedForGuardian||isBossRoom(room))return;
      room.countedForGuardian=true;this.floorRoomCount++;
    }
    updateTrail(){
      this.trailDoor=null;
      if(!this.room.clear||this.room.type==='boss')return;
      const seen=new Set([this.roomId]),queue=[];
      for(const [d,id] of Object.entries(this.room.doors)){
        // At a fresh fork the player chooses freely. Give a visual cue only
        // while retracing cleared corridors toward the next unexplored branch.
        if(!this.rooms[id].visited||!this.rooms[id].clear)return;
        seen.add(id);queue.push([id,Number(d)]);
      }
      for(let i=0;i<queue.length;i++){
        const [id,direction]=queue[i];
        for(const next of Object.values(this.rooms[id].doors)){
          if(seen.has(next))continue;
          const r=this.rooms[next];
          if(!r.visited||!r.clear){this.trailDoor=direction;return}
          seen.add(next);queue.push([next,direction]);
        }
      }
    }
    clearedRooms(){return this.rooms.filter(room=>room.visited&&room.clear)}
    travelTo(room){
      if(this.reloading||this.phase!=='play'||!this.room.clear||!room||room===this.room||
         this.rooms[room.id]!==room||!room.visited||!room.clear)return false;
      const doors=Object.keys(room.doors);
      const side=doors.find(d=>room.crossed[d])??doors[0];
      this.enter(room.id,Number(side));
      return true;
    }
    descend(){
      if(this.phase!=='stairs'||this.floor>=FLOORS.length-1)return false;
      this.floor++;this.makeFloor();this.phase='play';this.event('descend');this.enter(this.roomId);return true;
    }
    stay(){if(this.phase==='stairs'){this.phase='play';this.stairArmed=false;return true}return false}
    get armorPenetration(){
      const tenths=Math.round(Grafts.talents.penetration.step*10);
      return (this.talents.penetration||0)*tenths/10;
    }
    enemyArmor(type){return Armor.base(type,this.floor)}
    // Refresh the same source, stack distinct sources, expire on the simulation clock.
    applyArmorReduction(e,source,amount,duration=Infinity){
      if(!e||!source||!Number.isFinite(amount)||amount<0||!(duration===Infinity||Number.isFinite(duration)))return false;
      if(!amount||duration<=0)return e.armorReductions?.delete(source)??false;
      e.armorReductions??=new Map();
      e.armorReductions.set(source,{amount,until:this.clock+duration});
      return true;
    }
    armorState(e,penetration=this.armorPenetration){
      let reduction=0;
      if(e.armorReductions)for(const [key,entry] of e.armorReductions){
        if(entry.until<=this.clock)e.armorReductions.delete(key);
        else reduction+=entry.amount;
      }
      return Armor.resolve(e.armor,reduction,penetration);
    }
    spawn(type,x,y,profile=null){
      const floor=this.floor,early=floor===0&&this.room.depth<=2;
      if(type==='bud')profile=Foes.bud;
      const scale=(early?1:1.22)+floor*.55;
      const baseMax=type==='boss'?guardianHealth[floor]:type==='mob'?Math.ceil(profile.hp*scale):type==='bud'?15:profile.hp;
      const hp=scaledEnemyHP(baseMax,this.room.clear?this.level:(this.battleLevel??this.level));
      const xp=type==='boss'?[45,80,128][floor]:type==='mid'?35+floor*14:type==='mini'?23+floor*10:type==='bud'?4:3+floor*2+Number(profile.hp>=8);
      this.enemies.push({id:++this.enemySerial,type,profile,xp,x,y,hp,baseMax,armor:this.enemyArmor(type),max:hp,r:type==='boss'?21:type==='mid'?18:type==='mini'?16:7,age:0,
        fire:(early?1.45:.72)+this.rng()*(early?1.1:1.35),wind:0,charge:0,echo:0,angle:0,barHp:hp,
        side:this.rng()<.5?-1:1,action:null,flash:0,summoned:0,offset:this.rng()*6.28});
      return this.enemies.at(-1);
    }
    spawnWave(reinforcement){
      const early=this.floor===0&&this.room.depth<=2;
      const count=reinforcement?2+this.floor*2:early?(this.room.depth===1?3:4):5+this.floor*2+Number(this.room.depth>=7);
      const tier=Foes.species.slice(this.floor*20,this.floor*20+(early?6:20));
      const roster=shuffled(tier,this.rng);
      const spots=[];
      for(let y=53;y<H-40;y+=36)for(let x=48;x<W-38;x+=48){
        if(distance(this.player,{x,y})<85||this.beds.some(b=>overlaps(x,y,12,b))||this.enemies.some(e=>distance(e,{x,y})<25))continue;
        spots.push({x,y});
      }
      for(const [i,spot] of shuffled(spots,this.rng).slice(0,count).entries()){
        this.spawn('mob',spot.x,spot.y,roster[i%roster.length]);
      }
    }
    dash(){
      if(this.reloading)return false;
      const p=this.player;
      if(this.phase!=='play'||p.dashCD>0)return false;
      Passives.cast(this);
      Field.stopWater(this);p.dashCD=this.skillCooldown;p.dashTime=.20;p.invul=Math.max(p.invul,.26);p.toolTime=0;this.event('dash');return true;
    }
    move(body,dx,dy,r){
      const x=cap(body.x+dx,19,W-19),y=cap(body.y+dy,26,H-22);
      if(!this.beds.some(b=>overlaps(x,body.y,r,b))&&!(this.bossStage&&body===this.player&&FlorabyssReview.blocks(this.bossStage,body,x,body.y,r)))body.x=x;
      if(!this.beds.some(b=>overlaps(body.x,y,r,b))&&!(this.bossStage&&body===this.player&&FlorabyssReview.blocks(this.bossStage,body,body.x,y,r)))body.y=y;
    }
    moveRush(e,dx,dy){this.move(e,dx,dy,e.r)}
    attackRange(lead='seed'){return Ranges.profile(lead)}
    basicRangeKey(sequence,bag=this.inventory){
      const slots=bag===this.inventory?this.fieldSlots:Field.keys(bag);
      if(bag.toyShotgun)return Shotgun.id;
      if(slots.length)return Field.formFor({fieldSlots:slots}).lead;
      if(bag.crescent)return 'crescent';
      if(bag.lens&&sequence%3===0)return 'lens';
      // Non-lance lens volleys keep the normal seed reach.
      for(const id of ['split','moon','mirror','prism','coil','echo','ember','bloom','feather','thorn'])
        if(bag[id])return id;
      return 'seed';
    }
    hasTargetSight(origin,enemy,includeBreakables=false){
      const ray={x:origin.x,y:origin.y,tx:enemy.x,ty:enemy.y};
      return !this.beds.some(b=>(includeBreakables||!Number.isFinite(b.hp))&&Paths.box(ray,b));
    }
    autoCandidates(origin,profile,previous=null,overCover=false){
      const candidates=this.enemies.filter(e=>this.canBasicAttack(e)
        &&Ranges.inRange(origin,e,e===previous?profile.max:profile.ideal)&&(overCover||this.hasTargetSight(origin,e)));
      return candidates.sort((a,b)=>distance(origin,a)-distance(origin,b)||a.id-b.id);
    }
    clearPath(a,b,r){return clearLine(a,b,this.beds,r)}
    reaches(point,ignore=null){return clearLine(this.player,point,ignore?this.beds.filter(b=>b!==ignore):this.beds,2)}
    chase(e){
      const p=this.player;
      if(clearLine(e,p,this.beds,e.r))return unit(p.x-e.x,p.y-e.y);
      const key=cell(p.x,p.y)+'/'+this.room.revision;
      if(this.navKey!==key){this.navKey=key;this.nav=navField(p,this.beds)}
      const here=cell(e.x,e.y);let best=Infinity,step=null;
      for(const d of DIRS){
        const next=here+d.x+d.y*COLS,cost=this.nav[next],point=center(next);
        if(cost>=0&&cost<best&&clearLine(e,point,this.beds,e.r)){step=point;best=cost}
      }
      return step?unit(step.x-e.x,step.y-e.y):unit(p.x-e.x,p.y-e.y);
    }
    burst(x,y,color,n=6){
      for(let i=0;i<n;i++){
        const a=this.rng()*Math.PI*2,s=10+this.rng()*36;
        this.particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.18+this.rng()*.28,color});
      }
    }
    breakProp(prop,damage){
      if(!Number.isFinite(prop.hp)||prop.hp<=0||!this.beds.includes(prop))return;
      prop.hp-=damage;this.room.revision++;const x=prop.x+prop.w/2,y=prop.y+prop.h/2;
      this.burst(x,y,prop.kind==='root'?'#a7b691':'#d0a681',prop.hp<=0?10:3);
      if(prop.hp>0)return;
      this.beds.splice(this.beds.indexOf(prop),1);this.broken++;
      Market.breakLoot(this,x,y);
      if(prop.content)this.room.drops.push({kind:prop.content,x,y});
      this.event('break',{prop});
    }
    toolContext(){
      if(Smith.near(this))return {kind:'smith'};
      if(Market.near(this))return {kind:'shop'};
      const p=this.player;
      let best=null,min=Infinity;
      for(const prop of this.beds){
        const x=cap(p.x,prop.x,prop.x+prop.w),y=cap(p.y,prop.y,prop.y+prop.h);
        const d=Math.hypot(p.x-x,p.y-y);
        if(Number.isFinite(prop.hp)&&prop.hp>0&&d<=31&&d<min&&clearLine(p,{x,y},this.beds.filter(b=>b!==prop),1)){min=d;best=prop}
      }
      return best?{kind:'obstacle',prop:best}:null;
    }
    tool(){
      const p=this.player;if(this.phase!=='play'||this.reloading||p.dashTime>0||p.toolCD>0)return false;
      const context=this.toolContext(),kind=context?.kind;
      if(kind==='smith'||kind==='shop'){this.phase=kind;this.event(kind);return true}
      const best=context?.prop;
        p.toolCD=.32;p.toolTime=.18;p.toolAngle=best?Math.atan2(best.y+best.h/2-p.y,best.x+best.w/2-p.x):Math.atan2(p.dy,p.dx);
      if(best){this.breakProp(best,3)}else this.event('toolMiss');
      return !!best;
    }
    hazardTouches(h,p,pad=4){
      if(h.glide?.blocked)return false;
      if(h.design)return Court.touches(h.travel?FlorabyssReview.placed(h):h,p,pad);
      return h.shape==='lane'?overlaps(p.x,p.y,pad,h):distance(h,p)<h.r+pad;
    }
    hurt(kind,source,amount=1){
      const p=this.player;
      if(this.phase!=='play'||p.invul>0)return;
      const angle=incomingAngle(p,kind,source);
      let loss=amount;
      if(loss>0&&this.pendants.pendant05&&!this.room.clear&&!this.room.bucklerUsed){this.room.bucklerUsed=true;loss=Math.max(0,loss-.5)}
      if(loss>0)loss=Passives.absorb(this,loss);
      if(loss>0)loss=Passives.mitigate(this,kind,loss);
      p.invul=.85+.12*(this.foods.food03||0)+(this.pendants.pendant09?.22:0)+Passives.stat(this,'invul');
      p.hitAngle=angle;p.hurtFlash=.48;
      const taken=Math.min(p.hp,loss);
      p.hp-=taken;
      p.hitTone=taken>0?'health':'guard';
      this.burst(p.x,p.y,taken>0?'#ff625f':'#a0deff',8);
      this.event('hurt');
      if(taken>0){
        this.lastHealthLoss=this.clock;
        Passives.healthLost(this);
      }
      this.checkDefeat();
    }
    checkDefeat(){
      if(this.player.hp>0||Passives.rescue(this))return false;
      this.phase='lost';this.event('end');return true;
    }
    canBasicAttack(enemy){
      return enemy.hp>0&&!enemy.shield;
    }
    targetFactor(e,penetration){
      let bonus=0;
      if(Market.champion(e))bonus+=Trinkets.bonus(this,'bossDamage')+Passives.stat(this,'boss')/100
        +.08*(this.foods.food10||0)+(this.pendants.pendant10?.12:0)+(this.pendants.pendant04?.04:0);
      if(e.hp<=e.max*.4)bonus+=Trinkets.bonus(this,'finish')+Passives.stat(this,'finish')/100+.09*(this.foods.food05||0)+(this.pendants.pendant02?.08:0);
      if(e.hp>=e.max*.8)bonus+=Passives.stat(this,'opener')/100+(this.pendants.pendant02?.15:0);
      return (1+bonus)*this.armorState(e,penetration).multiplier;
    }
    damage(e,n,meleeHit=false,pinScale=0,source,penetration){
      if(e.hp<=0||e.shield||n<=0)return 0;
      n*=this.targetFactor(e,penetration)*(1+.10*(e.forkScale||0));
      return this.applyEnemyDamage(e,n,pinScale,source);
    }
    bossPhaseFloor(e){
      return e.type==='boss'&&this.floor===2&&e.summoned<2?Math.ceil(e.max*(2-e.summoned)/3):0;
    }
    applyEnemyDamage(e,n,pinScale,source){
      if(!(n>0))return 0;
      const before=e.hp,phaseFloor=this.bossPhaseFloor(e);
      e.hp=Math.max(0,before-n);
      if(pinScale){
        const landed=Math.max(0,before-Math.max(phaseFloor,e.hp));
        if(landed>0){
          const recordRate=Market.champion(e) ? .40 : .70;
          e.forkDamage=(e.forkDamage||0)+landed*recordRate*pinScale*Field.forkRecordScale(this,pinScale);
          e.forkScale=Math.max(e.forkScale||0,pinScale);
        }
      }
      const executed=e.hp>0&&e.hp<(e.forkDamage||0)-1e-8;
      if(executed)e.hp=0;
      if(phaseFloor&&e.hp<=phaseFloor){
        e.hp=Math.min(before,phaseFloor);e.summoned++;e.shield=true;Court.interrupt(this,e);
        const options=[];
        for(let y=54;y<=H-50;y+=42)for(let x=51;x<=W-50;x+=54){
          const spot={x,y};
          if(distance(spot,this.player)>52&&distance(spot,e)>32&&!this.beds.some(b=>overlaps(x,y,9,b)))options.push(spot);
        }
        const first=shuffled(options,this.rng)[0];
        const second=options.reduce((a,b)=>distance(a,first)>distance(b,first)?a:b);
        for(const spot of [first,second])this.spawn('bud',spot.x,spot.y);
        this.event('shield');
      }
      const dealt=before-e.hp;
      if(dealt>0&&e.bellBurr)Field.damaged(this,e,source);
      const p=this.player;
      e.flash=.19;this.burst(e.x,e.y,'#fa6b65',3);
      if(e.hp<=0){
        if(executed){
          const prev=this.attackInterval;
          this.forkHaste=this.clock<this.forkHasteUntil?Math.max(this.forkHaste,.30*e.forkScale):.30*e.forkScale;
          this.forkHasteUntil=this.clock+2;
          p.shoot=Math.max(0,p.shoot)*this.attackInterval/prev;
          this.burst(e.x,e.y,'#cae9ff',7);this.event('execute');
        }
        const markerFacing=Math.cos(e.cast?.aim??e.angle);
        const facing=e.court&&(e.cast||e.wind>0)&&Math.abs(markerFacing)>.12?Math.sign(markerFacing):e.courtFacing;
        Court.interrupt(this,e);
        // The simulation removes dead enemies this tick. Preserve just the pose
        // inputs so a fatal hit still flashes the same silhouette at its feet.
        const mob=e.type==='mob'&&Number.isInteger(e.profile?.artId)?{
          profile:e.profile,x:e.x,y:e.y,r:e.r,at:this.clock,offset:e.offset,
          stepping:e.stepping,wind:e.wind,charge:e.charge,slide:e.slide
        }:null;
        this.defeatMarks.push({x:e.x,y:e.y-4,life:e.court?.design ? .6 : .19,radius:e.r,big:e.r>9,design:e.court,courtFacing:facing,mob});
        this.kills++;Passives.award(this,'kill',e);this.event('kill',{enemy:e});
        const xp=e.xp+Market.kill(this,e);
        this.gainXP(xp);
        this.burst(e.x,e.y,'#ff535f',8);
        if(e.type==='bud'&&!this.enemies.some(other=>other.type==='bud'&&other.hp>0)){
          const boss=this.enemies.find(other=>other.type==='boss');
          if(boss){boss.shield=false;boss.fire=Math.max(boss.fire,boss.court?.index===-1?1.2:.65);this.event('unshield')}
        }
      }
      return dealt;
    }
    courtImpact(design,x,y,kind,angle){
      // A fan of shots shares one muzzle flash. Effects never consume combat RNG.
      if(this.courtImpacts.length>=32||this.courtImpacts.some(f=>f.kind===kind&&this.clock-f.at<.055&&Math.hypot(x-f.x,y-f.y)<7))return;
      this.courtImpacts.push({design,x,y,kind,angle,at:this.clock});
    }
    fire(e,turn=0){
      const speed=119+this.floor*16;
      for(const a of angles(e,this.floor))this.hostile.push({owner:e.id,x:e.x,y:e.y,vx:Math.cos(a+turn)*speed,vy:Math.sin(a+turn)*speed,life:6,curve:e.action==='wheel'?.50*e.side:0});
      this.event('enemyShot');
    }
    chooseEnemyAttack(e,moves){
      const options=e.court?.index===-1&&!e.shield?[...moves,...e.court.moves]:moves;
      const action=e.court?.design&&!e.shield?Court.choose(this,e,options):Tactics.choose(this,options);
      if(typeof action==='string')return action;
      Court.startCast(this,e,action);
      return null;
    }
    warnGuardian(e,action){
      const p=this.player,angry=e.hp<=e.max*.5;
      e.action=action;
      const target=Tactics.lead(this,e,e.action==='charge'?.20:.12);
      e.angle=Math.atan2(target.y-e.y,target.x-e.x);e.side*=-1;
      e.wind=Tactics.windup(e.action==='charge'?.62:e.action==='bloom'?.76:.53);
      if(e.action==='lattice'){
        e.wind=Tactics.windup(1.93);
        const vertical=this.rng()<.5,span=vertical?W:H,offset=10+Math.floor(this.rng()*26);
        const aim=vertical?target.x:target.y;
        for(let pass=0;pass<2;pass++){
          const lanes=[];
          for(let n=offset-48+24*pass;n<span-13;n+=48)if(n>=13)lanes.push(n);
          lanes.sort((a,b)=>Math.abs(a+7.5-aim)-Math.abs(b+7.5-aim));
          for(const n of lanes.slice(0,2)){
            const box=vertical?{x:n,y:22,w:15,h:H-37}:{x:13,y:n,w:W-26,h:15};
            Tactics.groundSpike(this,{owner:e.id,...box,shape:'lane',delay:pass*.88,wait:Tactics.windup(1.02),live:.28});
          }
        }
      }else if(e.action==='furrow'){
        const dir=e.angle+Math.PI/2;
        for(let i=-2;i<=2;i++){
          Tactics.groundSpike(this,{owner:e.id,x:cap(target.x+Math.cos(dir)*i*31,24,W-24),y:cap(target.y+Math.sin(dir)*i*31,29,H-28),r:13,delay:Math.abs(i)*.14,wait:Tactics.windup(.66),live:.31});
        }
        e.wind=Tactics.windup(.94);
      }else if(e.action==='bloom'){
        const marks=[[p.x,p.y],[p.x+p.dx*43,p.y+p.dy*43],[p.x-p.dy*42,p.y+p.dx*42]];
        if(angry)marks.push([p.x+p.dy*43,p.y-p.dx*43]);
        for(const [x,y] of marks)Tactics.groundSpike(this,{owner:e.id,x:cap(x,24,W-24),y:cap(y,30,H-28),r:19,wait:e.wind,live:.36});
      }
    }
    enemyStep(e,dt){
      const p=this.player;e.age+=dt;e.flash=Math.max(0,e.flash-dt);
      if(e.flash<.10)e.barHp=Math.max(e.hp,e.barHp-e.max*.72*dt);
      if(e.age<(e.court?.design?Court.entranceTime:.68)||e.hp<=0)return;
      if(Court.step(this,e,dt))return;
      if(e.profile){Foes.step(this,e,dt);return}
      const dist=distance(e,p),angry=e.hp<=e.max*.5;
      if(e.charge>0){
        e.charge-=dt;const x=e.x,y=e.y;
        const travel=this.enemySpeed(e,260+this.floor*16)*dt;
        e.x=cap(x+Math.cos(e.angle)*travel,e.r+7,W-e.r-7);e.y=cap(y+Math.sin(e.angle)*travel,e.r+12,H-e.r-9);
        const hit=this.beds.find(b=>overlaps(e.x,e.y,e.r,b));
        if(hit){this.breakProp(hit,10);e.x=x;e.y=y;e.charge=0}
      }else if(e.echo>0){
        e.echo-=dt;if(e.echo<=0)this.fire(e,e.echoTurn);
      }else if(e.wind>0){
        e.wind-=dt;
        if(e.wind<=0){
          if(e.action==='charge')e.charge=.74;
          else if(!['bloom','lattice','furrow'].includes(e.action)){
            this.fire(e);
            if((e.action==='ring'&&(angry||this.floor>0))||['wheel','scissors'].includes(e.action)||(angry&&e.action==='fan')){
              e.echoTurn=e.action==='scissors'?.17*e.side:e.action==='fan'?.09*e.side:Math.PI/angles(e,this.floor).length;
              e.echo=Tactics.windup(angry?.37:.45);
            }
          }
          e.fire=(angry?.32:.49)-this.floor*.045;if(this.floor===2&&e.court?.index===-1&&angry)e.fire+=.13;if(e.shield)e.fire+=.65;
        }
      }else{
        e.fire-=dt;
        if(e.attackDelay){e.fire+=e.attackDelay;e.attackDelay=0}
        if(e.fire<=0){
          const moves=guardianMoves[this.floor];
          const options=this.floor===2&&e.summoned===2&&!e.shield?[...moves,'lattice']:moves;
          const action=this.chooseEnemyAttack(e,options);
          if(action)this.warnGuardian(e,action);
        }else if(dist>60){
          const dir=this.chase(e),speed=this.enemySpeed(e,(43+this.floor*5)*(angry?1.18:1));
          this.move(e,dir.x*speed*dt,dir.y*speed*dt,e.r);
        }
      }
      if(distance(e,p)<e.r+6)this.hurt('contact',e);
    }
    collect(){
      const p=this.player,drops=this.room.drops;
      const range=14;
      for(let i=drops.length-1;i>=0;i--){
        const drop=drops[i];if(distance(drop,p)>range)continue;
        if((drop.kind==='heart'||drop.kind==='well')&&p.hp===p.max){
          continue;
        }
        drops.splice(i,1);
        if(drop.kind==='coin'){Market.collectCoin(this);continue}
        if(drop.kind==='heart'||drop.kind==='well'){p.hp=Math.min(p.max,p.hp+(drop.kind==='well'?2:1));this.event('heal')}
        else if(drop.kind==='shard'){
          this.shards++;this.event('shard');
          if(this.shards>=this.shardCost){this.shards-=this.shardCost;this.crafted++;this.draft();return}
        }else if(drop.kind==='relic'){this.draft();return}
      }
    }
    canChoose(key){
      if(typeof key!=='string'||!(Object.hasOwn(RELICS,key)||Object.hasOwn(Books.catalog,key)||Object.hasOwn(Trinkets.catalog,key)))return false;
      if(Haste.blocked(this,key))return false;
      if(Object.hasOwn(Books.catalog,key))return Books.canTake(this,key);
      if(Object.hasOwn(Trinkets.catalog,key))return (this.trinkets[key]||0)<Trinkets.catalog[key].limit;
      return key!=='seed'&&(this.inventory[key]||0)<RELICS[key].limit;
    }
    drawRelics({exclude=[],count=3}={}){
      if(count<=0)return [];
      const eligible=Object.keys(RELICS).filter(id=>!exclude.includes(id)&&this.canChoose(id));
      return shuffled(eligible,this.rng).slice(0,count);
    }
    drawRewards({exclude=[],count=3,reuseItems=false}={}){
      const bookPool=Object.keys(Books.catalog).filter(id=>this.canChoose(id)&&!exclude.includes(id));
      // A reroll can leave just one eligible book. Reserve its slot without duplicating the offer.
      const bookChance=Math.min(1,bookPercent*count/100);
      const commonJunk=junkChance/(1-bookPercent/100);
      const single=bookPool.length===1&&count>1;
      const reserved=single&&this.rng()<bookChance?Math.floor(this.rng()*count):-1;
      const slots=Array.from({length:count},(_,i)=>{
        if(i===reserved)return 'book';
        const roll=this.rng();
        if(single)return roll<commonJunk?'junk':'relic';
        if(roll<junkChance)return 'junk';
        if(roll<nonRelicChance)return bookPool.length?'book':'junk';
        return 'relic';
      });
      const relics=this.drawRelics({exclude,count:slots.filter(k=>k==='relic').length});
      const books=shuffled(bookPool,this.rng);
      const items=shuffled(Object.keys(Trinkets.catalog).filter(id=>this.canChoose(id)&&!exclude.includes(id)),this.rng);
      const previousItems=reuseItems?exclude.filter(id=>Object.hasOwn(Trinkets.catalog,id)&&this.canChoose(id)):[];
      const offers=[];
      for(const kind of slots){
        const id=(kind==='relic'?relics.pop():kind==='book'?books.pop():null)??items.pop()??previousItems.pop()??this.drawRelics({exclude:[...exclude,...offers,...relics],count:1})[0];
        if(id)offers.push(id);
      }
      return offers;
    }
    draft(opening=false){
      this.opening=opening;
      this.offers=this.drawRewards();
      if(!this.offers.length){this.player.hp=Math.min(this.player.max,this.player.hp+2);this.event('heal');return}
      this.phase='reward';this.event('reward');
    }
    choose(key,confirmation){
      if(this.phase!=='reward'||!this.offers.includes(key)||!this.canChoose(key))return false;
      let combos=[];
      if(Object.hasOwn(Books.catalog,key)){
        if(!Books.equip(this,key,confirmation))return false;
      }else if(Object.hasOwn(Trinkets.catalog,key)){
        if(confirmation?.replace)return false;
        this.trinkets[key]=(this.trinkets[key]||0)+1;
      }else{
        const plan=Equipment.plan(this,key);
        if(confirmation?.replace&&plan.mode!=='replace')return false;
        if(plan.mode==='replace'){
          const allowed=confirmation?.replace;
          if(!Array.isArray(allowed)||allowed.length!==plan.removed.length||!plan.removed.every((id,i)=>id===allowed[i]))return false;
        }
        Equipment.apply(this,key,plan);
        const p=this.player;
        this.inventory[key]=(this.inventory[key]||0)+1;
        if(Field.rules[key]){this.fieldSlots.push(key);this.fieldSlots.sort()}
        if(key==='field41')Field.stopWater(this);
        if(key==='split')p.shots++;if(key==='thorn')p.power++;if(key==='feather')p.interval*=.85;
        if(key==='vial'){p.max+=.5;p.hp=Math.min(p.max,p.hp+.5)}if(key==='bloom')p.pierce++;if(key==='amber')p.cooldown*=.91;
        if(this.inventory[key]===1)combos=Grafts.potential(this.inventory,key);
      }
      this.player.invul=Math.max(.45,this.player.invul);
      this.phase='play';this.offers=[];this.event('chosen',{key,combos});this.opening=false;
      return true;
    }
    checkDoors(v){
      if(!this.room.clear)return false;
      const p=this.player,gates=[p.y<=27&&Math.abs(p.x-W/2)<18&&v.y<0,p.x>=W-20&&Math.abs(p.y-H/2)<21&&v.x>0,p.y>=H-23&&Math.abs(p.x-W/2)<18&&v.y>0,p.x<=20&&Math.abs(p.y-H/2)<21&&v.x<0];
      const d=gates.findIndex((open,i)=>open&&this.room.doors[i]!==undefined);
      if(d>=0){
        const next=this.room.doors[d],opposite=(d+2)%4;
        this.room.crossed[d]=true;this.rooms[next].crossed[opposite]=true;
        this.enter(next,opposite);return true;
      }
      if(this.room.type==='boss'&&this.floor<2){
        if(distance(p,STAIRS)>25)this.stairArmed=true;
        if(this.stairArmed&&distance(p,STAIRS)<16){this.phase='stairs';this.event('stairs');return true}
      }
      return false;
    }
    complete(){
      if(this.room.clear)return;
      if(this.inventory.vial&&this.player.hp>0&&this.player.hp<=this.player.max/2)this.player.hp=Math.min(this.player.max,this.player.hp+.25);
      Market.cleared(this);Passives.award(this,'clear');
      this.bossStage=null;this.room.clear=true;this.countClearedRoom(this.room);this.hostile=[];this.hazards=[];this.courtResidue=[];this.bolts=[];
      if(this.room.type==='boss'){
        this.guardians++;
        if(this.floor===FLOORS.length-1){this.phase='won';this.event('end');return}
        this.room.drops.push({kind:'relic',x:W/2,y:H/2+43});if(this.rng()<.25)this.room.drops.push({kind:'heart',x:W/2-29,y:H/2+40});this.stairArmed=distance(this.player,STAIRS)>25;
        this.event('guardian');return;
      }
      const champion=this.room.type==='mini'||this.room.type==='mid';
      if(!champion)this.fightsWon++;
      const relic=champion||(this.floor===0&&this.fightsWon===4);
      this.room.drops.push({kind:relic?'relic':'shard',x:W/2,y:H/2});
      // Keep clear rewards reachable when the central tile contains an obstacle.
      const prize=this.room.drops.at(-1);
      if(this.beds.some(b=>overlaps(prize.x,prize.y,8,b))){prize.x=53;prize.y=H/2}
      this.event('clear');
    }
    get movementSpeed(){
      const p=this.player;
      return 87*Smith.factor(this,'movement')*(1+Trinkets.bonus(this,'movement'))*(1+Passives.stat(this,'move')/100+(this.inventory.compass?.05:0)+(this.clock<this.passiveCastUntil?.03*(this.inventory.amber||0):0)+.05*(this.foods.food07||0)+(this.pendants.pendant08?.02*Market.count(this,'food'):0)+(this.pendants.pendant09&&p.hp<=p.max/2?.08:0)+(this.pendants.pendant06&&this.clock<this.passiveCastUntil?.16:0))*(1+.04*(this.talents.stride||0));
    }
    step(dt,input={}){
      if(this.phase!=='play')return;
      dt=cap(dt,0,.033);
      this.clock+=dt;this.elapsed+=dt;
      const p=this.player,startX=p.x,startY=p.y,v=unit(input.x||0,input.y||0);
      p.dashCD=Math.max(0,p.dashCD-dt*(1+Passives.stat(this,'recharge')/100));if(p.dashCD<1e-8)p.dashCD=0;
      p.toolCD=Math.max(0,p.toolCD-dt);p.toolTime=Math.max(0,p.toolTime-dt);
      p.invul=Math.max(0,p.invul-dt);p.hurtFlash=Math.max(0,(p.hurtFlash||0)-dt);p.shoot-=dt;
      if((v.x||v.y)&&p.dashTime<=0){p.dx=v.x;p.dy=v.y;if(v.x)p.face=Math.sign(v.x)}
      if(input.dash)this.dash();
      if(input.tool)this.tool();
      if(this.phase!=='play')return;
      p.moving=!!(v.x||v.y);
      const dashing=p.dashTime>0;
      if(dashing){
        const travel=Math.min(dt,p.dashTime)*278*.70;
        p.dashTime=Math.max(0,p.dashTime-dt);
        if(p.dashTime<1e-8)p.dashTime=0;
        this.move(p,p.dx*travel,p.dy*travel,6);
        if(this.bossStage)FlorabyssReview.press(this.bossStage,p);
      }else{
        const travel=this.movementSpeed*dt;
        if(this.bossStage&&dt>0){
          FlorabyssReview.walk(this.bossStage,p,v.x*travel,v.y*travel,dt,(...args)=>this.move(...args));
        }else this.move(p,v.x*travel,v.y*travel,6);
      }
      this.velocity={x:dt?cap((p.x-startX)/dt,-100,100):0,y:dt?cap((p.y-startY)/dt,-100,100):0};
      if(this.phase!=='play'||this.checkDoors(v))return;
      Grafts.aimAndFire(this,{x:input.ax||0,y:input.ay||0},dashing);
      for(const e of this.enemies){
        const x=e.x,y=e.y;
        const rushing=e.charge>0||e.slide>0||e.cast?.motion||(e.wind>0&&e.action==='hop');
        const legacy=e.court&&!e.cast;
        const winding=legacy&&e.wind>0,echoing=legacy&&e.echo>0,follow=legacy&&e.aftershot,repeats=legacy&&e.repeat;
        this.enemyStep(e,dt);
        // Legacy attacks have no scored timeline. Record their actual release
        // for the recovery drawings; rendering never advances combat timing.
        if((winding&&e.wind<=0)||(echoing&&e.echo<=0)||(follow&&!e.aftershot)||(repeats&&e.repeat<repeats)){
          e.legacyStrikeAge=e.age;
        }
        const travel=Math.hypot(e.x-x,e.y-y);
        if(e.court&&(rushing||e.cast?.motion)&&travel>.1){
          if(!e.courtWake||this.clock-e.courtWake.at>.085)e.courtWake={x,y,at:this.clock};
        }
        e.stepping=travel>.01;
        if(e.court&&e.stepping&&Math.abs(e.x-x)>travel*.12)e.courtFacing=Math.sign(e.x-x);
        if(e.stepping){e.heading=Math.atan2(e.y-y,e.x-x);e.strideTravel=(e.strideTravel||0)+travel}
        else if(e.wind>0)e.heading=e.angle;
        if(this.phase!=='play')return;
      }
      if(this.beds.some(b=>b.courtShelf))Court.retireShelves(this);
      if(this.courtResidue.length)this.courtResidue=this.courtResidue.filter(r=>this.clock-r.at<.32);
      if(this.faults.length)this.faults=this.faults.filter(f=>this.clock-f.at<2.6);
      for(const h of this.hazards){
        if(h.delay>0){
          h.delay-=dt;
          if(h.delay<=0&&h.groundSpike&&!Tactics.spikeSlot(this,h))h.live=0;
          continue;
        }
        h.wait-=dt;
        if(h.wait<=0){
          h.live-=dt;
          if(h.terrain)Court.impactTerrain(this,h);
          if(this.hazardTouches(h,p))this.hurt('hazard',h);
          // Only a strike that fired can leave debris. Cancelled tells skip this branch.
          if(h.live<=0&&!h.terrain){
            const design=h.design||this.enemies.find(e=>e.id===h.owner&&e.court)?.court;
            if(design){
              if(this.courtResidue.length>=12)this.courtResidue.shift();
              this.courtResidue.push({shape:h,design,at:this.clock});
            }
          }
        }
      }
      if(this.phase!=='play')return;
      this.hazards=this.hazards.filter(h=>h.live>0);
      Grafts.update(this,dt);
      if(this.courtImpacts.length)this.courtImpacts=this.courtImpacts.filter(f=>this.clock-f.at<.2);
      if(this.mobImpacts.length)this.mobImpacts=this.mobImpacts.filter(f=>this.clock-f.at<.18);
      const hostileCount=this.hostile.length,royal=hostileCount&&this.enemies.find(e=>e.court);
      for(let i=0;i<hostileCount;i++){
        const bolt=this.hostile[i];
        if(bolt.life<=0)continue;
        const design=bolt.design||(royal&&bolt.owner===royal.id?royal.court:null);
        const bounces=bolt.bounces;
        if(design&&!bolt.courtFired){
          bolt.courtFired=true;this.courtImpact(design,bolt.x,bolt.y,'launch',Math.atan2(bolt.vy,bolt.vx));
        }
        const incomingX=bolt.vx,incomingY=bolt.vy;
        Foes.projectile(this,bolt,dt,overlaps);
        if(bolt.life<=0||bolt.bounces<bounces){
          if(design)this.courtImpact(design,bolt.x,bolt.y,'impact',Math.atan2(incomingY,incomingX));
          else if(bolt.mobAction&&this.mobImpacts.length<18){
            this.mobImpacts.push({x:bolt.x,y:bolt.y,angle:Math.atan2(incomingY,incomingX),action:bolt.mobAction,at:this.clock});
          }
        }
      }
      if(this.phase!=='play')return;
      // Resolve damage before combat healing.
      Passives.tick(this,dt);
      this.hostile=this.hostile.filter(b=>b.life>0);
      const deadBoss=this.enemies.some(e=>e.type==='boss'&&e.hp<=0);
      this.enemies=this.enemies.filter(e=>e.hp>0);
      this.defeatMarks=this.defeatMarks.filter(mark=>(mark.life-=dt)>0);
      this.particles=this.particles.filter(f=>{f.x+=f.vx*dt;f.y+=f.vy*dt;f.life-=dt;return f.life>0});
      if(deadBoss){
        this.enemies=[];
        this.complete();
      }else if(!this.room.clear&&!this.enemies.length){
        if(this.nextWave){
          if(!this.waveDelay){this.waveDelay=.95;this.event('reinforcements')}
          this.waveDelay-=dt;
          if(this.waveDelay<=0){this.nextWave=0;this.waveDelay=0;this.spawnWave(true)}
        }else this.complete();
      }
      if(this.phase==='play')this.collect();
    }
  }
  return {Run,Armor,RELICS,categoryLabels,FLOORS,DIRS,W,H,seeded,angles,overlaps,guardianHealth,guardianMoves};
})();
if(typeof module!=='undefined')module.exports=ThornGame;
