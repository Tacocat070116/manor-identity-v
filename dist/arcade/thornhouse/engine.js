'use strict';
const ThornGame=(()=>{
  const {DIRS,FLOORS,NORMAL_ROOM_LIMIT,isBossRoom,seeded,shuffled,newFloor,finishBranch,furnish}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Court=typeof module==='undefined'?ThornCourt:require('./boss-court.js');
  const Foes=typeof module==='undefined'?ThornFoes:require('./menagerie.js');
  const Grafts=typeof module==='undefined'?ThornGrafts:require('./grafts.js');
  const Attack=typeof module==='undefined'?ThornAttacks:require('./attacks.js');
  const Field=typeof module==='undefined'?ThornFieldRelics:require('./field-relics.js');
  const Tactics=typeof module==='undefined'?ThornTactics:require('./tactics.js');
  const Market=typeof module==='undefined'?ThornMarket:require('./market.js');
  const Survivors=typeof module==='undefined'?ThornSurvivors:require('./survivors.js');
  const Utility=typeof module==='undefined'?ThornUtility:require('./utility-relics.js');
  const Survival=typeof module==='undefined'?ThornSurvival:require('./survival-relics.js');
  const Smith=typeof module==='undefined'?ThornSmith:require('./smith.js');
  const CoreTemper=typeof module==='undefined'?ThornCoreTempering:require('./core-tempering.js');
  const Trinkets=typeof module==='undefined'?ThornTrinkets:require('./trinkets.js');
  const Equipment=typeof module==='undefined'?ThornEquipment:require('./equipment.js');
  const Books=typeof module==='undefined'?ThornBooks:require('./spellbooks.js');
  const Repair=typeof module==='undefined'?ThornRepair:require('./emergency-repair.js');
  const Engravings=typeof module==='undefined'?ThornEngravings:require('./engravings.js');
  const Knight=typeof module==='undefined'?ThornKnight:require('./knight.js');
  const Mercenary=typeof module==='undefined'?ThornMercenary:require('./mercenary.js');
  const W=480,H=300,STAIRS={x:240,y:150},ENTRY=[[240,48],[439,150],[240,252],[41,150]];
  const RELICS={
    ...Grafts.newRelics,...Field.relics,...Utility.relics,...Survival.relics,...Survivors.exclusives,...Engravings.catalog,
    seed:{name:'가시 씨앗',description:'가까운 적에게 씨앗을 자동으로 발사합니다.'},
    split:{name:'쌍떡잎',description:'씨앗을 한 발 더 쏩니다. 피해가 나뉘어 모든 씨앗을 맞히면 기본 사격보다 유물 하나당 34% 더 강합니다.',limit:2},
    thorn:{name:'붉은 가시',description:'씨앗 한 발의 공격력이 1 증가합니다.',limit:3},
    feather:{name:'밤나방의 날개',description:'씨앗을 쏘는 간격이 15% 짧아집니다.',limit:3},
    vial:{name:'새벽 이슬',description:'최대 체력이 1칸 늘고 체력을 1칸 회복합니다.',limit:3},
    bloom:{name:'회귀화',description:'씨앗이 적을 한 번 더 관통합니다.',limit:2},
    amber:{name:'호박빛 꽃가루',description:'데하 대기시간이 18% 짧아집니다.',limit:3},
    shears:{name:'접목 가위',description:'데하로 스친 장애물을 부수고, 동작이 끝날 때 스쳤던 적에게 피해를 줍니다.',limit:1},
    echo:{name:'봉선화 꼬투리',description:'네 번째 사격이 적에게 맞으면 가까운 적 셋까지 명중 피해의 55%를 받습니다.',limit:1}
  };
  const relicPercent=27,characterPercent=7,bookPercent=9;
  const nonRelicChance=(100-relicPercent)/100,junkChance=(100-relicPercent-bookPercent)/100;
  const categoryLabels={attack:'공격',utility:'유틸',survival:'생존',character:'캐릭터 유물',equipment:'기본 장비'};
  const characterRelics=new Set(Object.values(Survivors.roster).map(hero=>hero.exclusive));
  for(const [id,relic] of Object.entries(RELICS)){
    if(characterRelics.has(id))relic.category='character';
    else if(id==='seed')relic.category='equipment';
    else if(id==='vial')relic.category='survival';
    else if(['amber','shears','compass'].includes(id))relic.category='utility';
    else if(!relic.category)relic.category='attack';
  }
  const scaledEnemyHP=(base,level)=>base*(100+6*(Math.max(1,Math.min(level,20))-1))/100;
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
  const GRID=16,COLS=30,ROWS=19;
  const cell=(x,y)=>cap(Math.floor(y/GRID),0,ROWS-1)*COLS+cap(Math.floor(x/GRID),0,COLS-1);
  const center=i=>({x:(i%COLS+.5)*GRID,y:(Math.floor(i/COLS)+.5)*GRID});
  function navField(player,props){
    const costs=new Int16Array(COLS*ROWS).fill(-1);
    for(let i=0;i<costs.length;i++){
      const p=center(i);if(p.x<19||p.x>461||p.y<26||p.y>278||props.some(b=>overlaps(p.x,p.y,8,b)))costs[i]=-2;
    }
    const start=cell(player.x,player.y),queue=[start];costs[start]=0;
    for(let i=0;i<queue.length;i++)for(const d of DIRS){
      const a=queue[i],x=a%COLS+d.x,y=Math.floor(a/COLS)+d.y,b=y*COLS+x;
      if(x<0||x>=COLS||y<0||y>=ROWS||costs[b]!==-1)continue;
      costs[b]=costs[a]+1;queue.push(b);
    }
    return costs;
  }
  const BASE_ATTACK=2;
  class Run{
    constructor(seed=Math.floor(Math.random()*4294967295)){
      this.seed=seed;const roll=seeded(seed);this.floorSeeds=FLOORS.map(()=>Math.floor(roll()*0xffffffff));this.rng=seeded(Math.floor(roll()*0xffffffff));
      this.bossRoster=Court.roster(seed);this.floor=0;this.visited=0;this.shards=0;this.crafted=0;this.broken=0;this.guardians=0;
      this.player={x:240,y:150,hp:4,max:4,power:BASE_ATTACK,interval:this.baseAttackInterval,shots:1,pierce:0,cooldown:5,invul:0,dashCD:0,dashTime:0,dx:0,dy:1,face:1,shoot:0,moving:false,toolCD:0,toolTime:0,volley:0,toolboxStacks:0,toolboxUntil:0,toolboxReady:0,ward:0,wardUntil:0,lastDashEnd:-Infinity};
      this.level=1;this.overflowLevel=0;this.xp=0;this.points=0;this.talents={};this.fightsWon=0;
      this.fieldSlots=[];this.bellReady=0;this.forkHasteUntil=0;this.forkHaste=0;this.inventory={seed:1};this.engraving=null;this.trinkets={};this.book=null;this.phase='title';this.clock=0;this.elapsed=0;this.kills=0;this.events=[];this.offers=[];this.enemySerial=0;this.repairAllies=[];this.repair=null;
      Market.init(this);Smith.init(this);Survivors.init(this);Mercenary.init(this);this.makeFloor();this.resetArena();
    }
    makeFloor(){
      const map=newFloor(this.floorSeeds[this.floor],this.floor);
      this.rooms=map.rooms;this.roomId=map.start;this.floorRoomCount=0;this.branchPlan=map;
      for(const r of this.rooms.filter(isBossRoom)){
        r.bossIdentity=Court.identity(r.type,this.bossRoster[this.floor][r.type],this.floor);
        if(r.type==='boss')r.name=r.bossIdentity.name;
      }
    }
    resetArena(){this.bossClearPending=false;this.courtImpacts=[];Repair.finish(this);this.bookQueue=[];this.bookMarkTarget=null;this.heroEffects=[];this.waterStream=null;this.fieldMemory=new WeakMap();this.attackTarget=null;this.velocity={x:0,y:0};this.patternStrokes=[];this.patternMarks=[];this.enemies=[];this.defeatMarks=[];this.bolts=[];this.swings=[];this.followSwings=[];this.traces=[];this.hostile=[];this.particles=[];this.hazards=[];this.beds=[];this.nav=null;this.navKey='';this.wave=0;this.nextWave=0;this.waveDelay=0;this.stairArmed=false;this.nextAttackCue=0}
    get room(){return this.rooms[this.roomId]}
    get theme(){return FLOORS[this.floor]}
    get shardCost(){return Utility.craftCost(this,9+this.crafted*3)}
    get xpGoal(){return 14+(this.level+this.overflowLevel-1)*10}
    get attackPower(){
      const foodBonus=.10*(this.foods.food04||0)+(this.pendants.pendant08?.04*Market.count(this,'food'):0);
      const levelPower=.05*(this.level+this.overflowLevel-1);
      return (this.player.power+levelPower+CoreTemper.rank(this,'thorn')*.20)*Smith.factor(this,'attack')*(1+.06*(this.talents.aim||0))*(1+foodBonus)*(1+Trinkets.bonus(this,'attack'));
    }
    get bonusAttackPower(){return Math.max(0,this.attackPower-BASE_ATTACK)}
    get baseAttackInterval(){return .46}
    get attackInterval(){
      const normal=this.player.interval*CoreTemper.intervalFactor(this,'feather')/Smith.factor(this,'haste')/(1+Trinkets.bonus(this,'haste'))/(1+.05*(this.talents.focus||0)+.08*(this.foods.food06||0));
      return this.clock<this.forkHasteUntil?normal/(1+this.forkHaste):normal;
    }
    get roomEmotion(){return this.emotion?.room===this.room?this.emotion.kind:null}
    moveRate(enemy){return (this.roomEmotion==='sorrow'?.94:1)*(1-.05*(enemy.forkScale||0))*(enemy.bookFrostUntil>this.clock?1-enemy.bookSlow:1)}
    enemySpeed(enemy,base){return base*1.05*this.moveRate(enemy)}
    get cooldownFactor(){
      return this.player.cooldown/5*CoreTemper.intervalFactor(this,'amber')/(1+.07*(this.talents.breath||0))/(1+Trinkets.bonus(this,'abilityHaste'));
    }
    get skillCooldown(){
      if(this.inventory.honorSword)return Knight.cooldown;
      if(this.inventory.hood)return (Engravings.active(this,'hood')?CoreTemper.specs.hood.base:CoreTemper.value(this,'hood'))*this.cooldownFactor;
      const skillScale=this.inventory.brokenMask?CoreTemper.value(this,'brokenMask')/5:this.inventory.toolbox?4:this.inventory.perfume?2:1;
      return 5*skillScale*this.cooldownFactor;
    }
    get toolIntervalFactor(){return 1-.12*(this.foods.food08||0)}
    gainXP(amount){
      if(!Number.isFinite(amount)||amount<=0)return;
      this.xp+=amount;
      const before=this.level,priorOverflow=this.overflowLevel;
      while(this.xp>=this.xpGoal){
        this.xp-=this.xpGoal;
        if(this.level<20){this.level++;this.points++}
        else this.overflowLevel++;
      }
      if(this.level!==before){
        for(const e of this.enemies){
          if(e.hp<=0)continue;
          const max=scaledEnemyHP(e.baseMax,this.level),ratio=max/e.max;
          e.hp=Math.min(max,e.hp*ratio);e.barHp=Math.min(max,e.barHp*ratio);e.max=max;
        }
      }
      this.event('xp',{levels:this.level-before,overflow:this.overflowLevel-priorOverflow});
    }
    learn(key){
      if(this.phase!=='play'||this.points<=0||!Object.hasOwn(Grafts.talents,key))return false;
      this.talents[key]=(this.talents[key]||0)+1;this.points--;return true;
    }
    heroEffect(kind,from,to=from,duration=.45){
      const fx={kind,x:from.x,y:from.y,tx:to.x,ty:to.y,start:this.clock,duration};
      this.heroEffects.push(fx);return fx;
    }
    event(type,data={}){
      if(['enter','clear','guardian','utility'].includes(type))this.updateTrail();
      this.events.push({type,...data});Utility.event(this,type,data)}
    start(character='gardener'){if(this.phase==='title'&&Object.hasOwn(Survivors.roster,character)){this.character=character;this.phase='play';this.enter(this.roomId);this.draft(true)}}
    enter(id,from){
      Mercenary.finish(this);
      this.resetArena();this.roomId=id;const room=this.room,p=this.player;
      if(this.branchPlan&&this.floorRoomCount===NORMAL_ROOM_LIMIT-2&&!room.countedForGuardian&&this.branchPlan.exits[id]&&!isBossRoom(room)){
        finishBranch(this.branchPlan,room);this.branchPlan=null;
      }
      if(!room.props)room.props=furnish(room,this.floor);this.beds=room.props;Market.furnish(room);
      [p.x,p.y]=from===undefined?[240,150]:ENTRY[from];p.dashTime=0;p.invul=.66;
      Survivors.enter(this);
      for(const ally of this.repairAllies){ally.x=p.x;ally.y=p.y}
      const fresh=!room.visited;room.visited=true;if(fresh)this.visited++;
      if(fresh&&room.clear)this.countClearedRoom(room);
      if(!room.clear){
        if(isBossRoom(room)){
          const identity=room.bossIdentity;
          const enemy=this.spawn(room.type,240,room.type==='boss'?130:136,identity.profile);
          enemy.court=identity;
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
      if(this.phase!=='play'||this.victoryAfterWounds||!this.room.clear||!room||room===this.room||
         this.rooms[room.id]!==room||!room.visited||!room.clear)return false;
      const doors=Object.keys(room.doors);
      const side=doors.find(d=>room.crossed[d])??doors[0];
      this.enter(room.id,Number(side));
      return true;
    }
    descend(){
      if(this.phase!=='stairs'||this.floor>=FLOORS.length-1)return false;
      this.floor++;if(this.pendants.pendant03)this.player.hp=Math.min(this.player.max,this.player.hp+2);this.makeFloor();this.phase='play';this.event('descend');this.enter(this.roomId);return true;
    }
    stay(){if(this.phase==='stairs'){this.phase='play';this.stairArmed=false;return true}return false}
    spawn(type,x,y,profile=null){
      const floor=this.floor,early=floor===0&&this.room.depth<=2;
      if(type==='bud')profile=Foes.bud;
      const scale=(early?1:1.22)+floor*.55;
      const baseMax=type==='boss'?[84,173,340][floor]*1.75:type==='mob'?Math.ceil(profile.hp*scale):type==='bud'?15:profile.hp;
      const hp=scaledEnemyHP(baseMax,this.level);
      const xp=type==='boss'?[45,80,128][floor]:type==='mid'?35+floor*14:type==='mini'?23+floor*10:type==='bud'?4:3+floor*2+Number(profile.hp>=8);
      this.enemies.push({id:++this.enemySerial,type,profile,xp,x,y,hp,baseMax,max:hp,r:type==='boss'?21:type==='mid'?18:type==='mini'?16:7,age:0,
        fire:(this.pendants.pendant04?1.1:0)+(early?1.45:.72)+this.rng()*(early?1.1:1.35),wind:0,charge:0,echo:0,angle:0,barHp:hp,
        side:this.rng()<.5?-1:1,action:null,flash:0,summoned:0,offset:this.rng()*6.28});
      return this.enemies.at(-1);
    }
    spawnWave(reinforcement){
      const early=this.floor===0&&this.room.depth<=2;
      const count=reinforcement?2+this.floor*2:early?(this.room.depth===1?3:4):5+this.floor*2+Number(this.room.depth>=7);
      const tier=Foes.species.slice(this.floor*18,this.floor*18+(early?6:18));
      const roster=shuffled(tier,this.rng);
      const spots=[];
      for(let y=53;y<260;y+=36)for(let x=48;x<442;x+=48){
        if(distance(this.player,{x,y})<85||this.beds.some(b=>overlaps(x,y,12,b))||this.enemies.some(e=>distance(e,{x,y})<25))continue;
        spots.push({x,y});
      }
      for(const [i,spot] of shuffled(spots,this.rng).slice(0,count).entries()){
        this.spawn('mob',spot.x,spot.y,roster[i%roster.length]);
      }
    }
    dash(direction){
      const p=this.player;
      if(this.phase==='play'&&this.inventory.hood){
        if(this.rush)return Mercenary.finish(this,true);
        if(p.dashCD>0||this.victoryAfterWounds)return false;
        Mercenary.start(this,direction);Market.ability(this);Survival.ability(this);this.event('dash');return true;
      }
      if(this.phase==='play'&&this.inventory.honorSword){
        const opening=!this.hall,used=Knight.use(this);
        if(opening&&used){Market.ability(this);Survival.ability(this)}
        return used;
      }
      if(this.phase!=='play'||p.dashCD>0||this.perfumeUntil||this.emotion||this.repair)return false;
      if(this.inventory.toolbox&&!Repair.start(this))return false;
      Market.ability(this);Survival.ability(this);
      if(this.inventory.toolbox)return true;
      if(this.inventory.brokenMask){Survivors.releaseEmotion(this);return true}
      if(this.inventory.perfume){this.heroEffect('perfume',p,p,.95);Survivors.cast(this);return true}
      Field.stopWater(this);p.dashCD=this.skillCooldown;p.dashTime=.20;p.invul=Math.max(p.invul,.26);p.dashHits=new Set();p.toolTime=0;this.swings=[];this.event('dash');return true;
    }
    move(body,dx,dy,r){
      const x=cap(body.x+dx,19,W-19),y=cap(body.y+dy,26,H-22);
      if(!this.beds.some(b=>overlaps(x,body.y,r,b)))body.x=x;
      if(!this.beds.some(b=>overlaps(body.x,y,r,b)))body.y=y;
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
      this.beds.splice(this.beds.indexOf(prop),1);this.broken++;Survival.broken(this,x,y);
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
      return best?{kind:'obstacle',prop:best}:Utility.remoteTool(this);
    }
    tool(){
      const p=this.player;if(this.phase!=='play'||this.repair||p.dashTime>0||p.toolCD>0)return false;
      const context=this.toolContext(),kind=context?.kind;
      if(kind==='smith'||kind==='shop'){this.phase=kind;this.event(kind);return true}
      const best=context?.prop;
      if(Utility.tool(this,best,context))return true;
      p.toolCD=.32*this.toolIntervalFactor;p.toolTime=.18;p.toolAngle=best?Math.atan2(best.y+best.h/2-p.y,best.x+best.w/2-p.x):Math.atan2(p.dy,p.dx);
      if(best){this.breakProp(best,3+(this.talents.grip||0)+(this.foods.food05||0)+(this.pendants.pendant02?2:0))}else this.event('toolMiss');
      return !!best;
    }
    hazardTouches(h,p,pad=4){
      if(h.design)return Court.touches(h,p,pad);
      return h.shape==='lane'?overlaps(p.x,p.y,pad,h):distance(h,p)<h.r+pad;
    }
    hurt(kind,source,amount=1){
      const p=this.player;if(this.repair||p.invul>0||this.phase!=='play'||(this.rush&&kind==='contact'))return;
      if(Survival.block(this,kind,source))return;
      const angle=incomingAngle(p,kind,source);
      const absorbed=p.wardUntil>this.clock?p.ward:0;
      let loss=Math.max(0,amount-absorbed);
      if(loss>0&&this.pendants.pendant05&&!this.room.bucklerUsed){this.room.bucklerUsed=true;loss=0}
      if(loss>0)loss=Survival.mitigate(this,kind,source,loss);
      if(loss>0&&Survivors.blockPerfume(this))loss=0;
      const guarded=Knight.guard(this,loss);
      loss-=guarded;
      p.invul=.85+.15*(this.foods.food03||0)+(this.pendants.pendant09?.65:0);
      p.hitAngle=angle;p.hurtFlash=guarded&&loss===0?0:.48;
      p.ward=0;p.wardUntil=0;
      const deferred=this.inventory.hood&&loss>0;
      const taken=Math.min(p.hp,loss);
      const wound=deferred?Mercenary.reserve(this,kind,source,loss):null;
      if(!deferred)p.hp=Math.max(0,p.hp-loss);
      p.hitTone=loss<=0?'guard':deferred?'reserve':'health';
      if(!guarded||loss>0)this.burst(p.x,p.y,p.hitTone==='guard'?'#a0deff':p.hitTone==='reserve'?'#c3e5a6':'#ff625f',8);
      this.event('hurt',{honorGuarded:guarded>0&&loss===0});
      if(loss>0){
        if(Engravings.active(this,'hood'))Survivors.resetWillRecovery(this);
        Survival.afterHurt(this,kind,source,taken,wound);
      }
      if(!deferred)this.checkDefeat();
    }
    applyWound(wound){
      const p=this.player,taken=Math.min(p.hp,wound.amount);
      p.hp=Math.max(0,p.hp-wound.amount);
      if(taken>0){
        Survivors.reflectWill(this,wound,taken);
        Survival.afterLoss(this,wound.kind,taken,wound);
      }
      this.checkDefeat();
    }
    checkDefeat(){
      if(this.player.hp>0)return false;
      Mercenary.finish(this);this.wounds.length=0;
      if(Survival.rescue(this))return false;
      this.hall=null;this.hallAfter=null;this.duelReadyAt=0;this.victoryAfterHall=false;
      this.victoryAfterWounds=false;this.phase='lost';this.event('end');return true;
    }
    isDuelTarget(enemy){
      return this.hall?.room===this.room&&this.hall.records.has(enemy);
    }
    canBasicAttack(enemy){
      return enemy.hp>0&&!enemy.shield&&!this.isDuelTarget(enemy);
    }
    damage(e,n,meleeHit=false,pinScale=0,source){
      if(e.hp<=0||e.shield||n<=0)return 0;
      if(source!=='willReflect'){
        if(Market.champion(e)){
          n*=1+Trinkets.bonus(this,'bossDamage');
          if(this.pendants.pendant10)n*=1.15;
        }
        n*=1+.10*(e.forkScale||0);
      }
      const zone=this.roomEmotion;
      const mask=zone&&Engravings.active(this,'brokenMask');
      if(zone==='sorrow')n*=1+(mask?.sorrowBonus??Survivors.sorrowDamageBonus)/100;
      if(zone!=='joy')return this.applyEnemyDamage(e,n,meleeHit,pinScale,source);

      // Freeze the recipients before this hit can summon buds or remove a boss shield.
      const targets=this.enemies.filter(target=>target.hp>0&&!target.shield);
      if(!targets.includes(e))return 0;
      const share=n*((mask?.joyPercent??100)/100)/targets.length,settlement={xp:0};
      const dealt=this.applyEnemyDamage(e,share,meleeHit,pinScale,source,settlement);
      for(const target of targets){
        if(target!==e)this.applyEnemyDamage(target,share,false,0,'joyShare',settlement);
      }
      this.gainXP(settlement.xp);
      return dealt;
    }
    applyEnemyDamage(e,n,meleeHit,pinScale,source,settlement){
      const before=e.hp;
      // Only settlement can kill a marked duelist. Never raise fractional HP to one.
      const preserve=source!=='honorDuel'&&this.isDuelTarget(e);
      e.hp=Math.max(0,before-n);
      if(preserve&&e.hp===0)e.hp=Math.min(before,1);
      if(pinScale){
        const protectedPhase=e.type==='boss'&&this.floor===2&&e.summoned<2;
        const threshold=protectedPhase?Math.ceil(e.max*(2-e.summoned)/3):0;
        const landed=Math.max(0,before-Math.max(threshold,e.hp));
        if(landed>0){e.forkDamage=(e.forkDamage||0)+landed*pinScale*Field.forkRecordScale(this,pinScale);e.forkScale=Math.max(e.forkScale||0,pinScale)}
      }
      const executed=!preserve&&source!=='honorDuel'&&source!=='willReflect'&&source!=='joyShare'&&e.hp>0&&e.hp<(e.forkDamage||0)-1e-8;
      if(executed)e.hp=0;
      if(e.type==='boss'&&this.floor===2&&e.summoned<2){
        const threshold=Math.ceil(e.max*(2-e.summoned)/3);
        if(e.hp<=threshold){
          e.hp=Math.min(before,threshold);e.summoned++;e.shield=true;Court.interrupt(this,e);
          const options=[];
          for(let y=54;y<=250;y+=42)for(let x=51;x<=430;x+=54){
            const spot={x,y};
            if(distance(spot,this.player)>52&&distance(spot,e)>32&&!this.beds.some(b=>overlaps(x,y,9,b)))options.push(spot);
          }
          const first=shuffled(options,this.rng)[0];
          const second=options.reduce((a,b)=>distance(a,first)>distance(b,first)?a:b);
          for(const spot of [first,second])this.spawn('bud',spot.x,spot.y);
          this.event('shield');
        }
      }
      if(this.repair&&(e.hp<=0||e.shield)&&!Repair.enoughTargets(this))Repair.finish(this);
      const dealt=before-e.hp;
      if(dealt>0&&e.bellBurr&&source!=='joyShare'&&source!=='honorDuel')Field.damaged(this,e,source);
      const p=this.player;
      if(meleeHit&&this.inventory.toolbox&&dealt>0){
        p.toolboxStacks=Math.min(3,(p.toolboxUntil>this.clock?p.toolboxStacks:0)+1);
        p.toolboxUntil=this.clock+2;
        if(this.phase==='play'&&p.toolboxReady<=this.clock+1e-8&&(p.hp<p.max||p.wardUntil<=this.clock)){
          if(p.hp<p.max)p.hp=Math.min(p.max,p.hp+.25);
          else {p.ward=.5;p.wardUntil=this.clock+2}
          p.toolboxReady=this.clock+1.5;this.event('leech');
        }
      }
      e.flash=.19;this.burst(e.x,e.y,source==='honorDuel'?'#ffc3d4':settlement?'#f4df99':'#fa6b65',3);
      if(e.hp<=0){
        if(executed){
          const prev=this.attackInterval;
          this.forkHaste=this.clock<this.forkHasteUntil?Math.max(this.forkHaste,.50*e.forkScale):.50*e.forkScale;
          this.forkHasteUntil=this.clock+2;
          p.shoot=Math.max(0,p.shoot)*this.attackInterval/prev;
          this.burst(e.x,e.y,'#cae9ff',7);this.event('execute');
        }
        Court.interrupt(this,e);
        this.defeatMarks.push({x:e.x,y:e.y-4,life:.19,big:e.r>9,design:e.court});
        this.kills++;Survival.killed(this,e);this.event('kill',{enemy:e});
        const xp=e.xp+Market.kill(this,e);
        if(settlement)settlement.xp+=xp;else this.gainXP(xp);
        this.burst(e.x,e.y,'#ff535f',8);
        if(e.type==='bud'&&!this.enemies.some(other=>other.type==='bud'&&other.hp>0)){
          const boss=this.enemies.find(other=>other.type==='boss');
          if(boss){boss.shield=false;boss.fire=Math.max(boss.fire,.65);this.event('unshield')}
        }
      }
      return dealt;
    }
    courtImpact(design,x,y,kind){
      // A fan of shots shares one muzzle flash. Effects never consume combat RNG.
      if(this.courtImpacts.length>=32||this.courtImpacts.some(f=>f.kind===kind&&this.clock-f.at<.055&&Math.hypot(x-f.x,y-f.y)<7))return;
      this.courtImpacts.push({design,x,y,kind,at:this.clock});
    }
    fire(e,turn=0){
      const speed=119+this.floor*16;
      for(const a of angles(e,this.floor))this.hostile.push({owner:e.id,x:e.x,y:e.y,vx:Math.cos(a+turn)*speed,vy:Math.sin(a+turn)*speed,life:6,curve:e.action==='wheel'?.50*e.side:0});
      this.event('enemyShot');
    }
    chooseEnemyAttack(e,moves){
      const options=e.court?.index===-1&&!e.shield?[...moves,...e.court.moves]:moves;
      const action=Tactics.choose(this,options);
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
        for(let pass=0;pass<2;pass++)for(let n=offset-48+24*pass;n<span;n+=48){
          const box=vertical?{x:n,y:22,w:15,h:H-37}:{x:13,y:n,w:W-26,h:15};
          this.hazards.push({owner:e.id,...box,shape:'lane',delay:pass*.88,wait:Tactics.windup(1.02),live:.28});
        }
      }else if(e.action==='furrow'){
        const dir=e.angle+Math.PI/2;
        for(let i=-2;i<=2;i++){
          this.hazards.push({owner:e.id,x:cap(target.x+Math.cos(dir)*i*31,24,456),y:cap(target.y+Math.sin(dir)*i*31,29,272),r:13,delay:Math.abs(i)*.14,wait:Tactics.windup(.66),live:.31});
        }
        e.wind=Tactics.windup(.94);
      }else if(e.action==='bloom'){
        const marks=[[p.x,p.y],[p.x+p.dx*43,p.y+p.dy*43],[p.x-p.dy*42,p.y+p.dx*42]];
        if(angry)marks.push([p.x+p.dy*43,p.y-p.dx*43]);
        for(const [x,y] of marks)this.hazards.push({owner:e.id,x:cap(x,24,456),y:cap(y,30,272),r:19,wait:e.wind,live:.36});
      }
    }
    enemyStep(e,dt){
      const p=this.player;e.age+=dt;e.flash=Math.max(0,e.flash-dt);
      if(e.flash<.10)e.barHp=Math.max(e.hp,e.barHp-e.max*.72*dt);
      if(e.age<.68||e.hp<=0)return;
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
          e.fire=(angry?.32:.49)-this.floor*.045;if(e.shield)e.fire+=.65;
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
      const range=(14+4*(this.talents.gather||0)+12*(this.foods.food09||0))*(1+Trinkets.bonus(this,'pickupRange'));
      for(let i=drops.length-1;i>=0;i--){
        const drop=drops[i];if(distance(drop,p)>range)continue;
        if((drop.kind==='heart'||drop.kind==='well')&&p.hp===p.max){
          if(Survival.bankHeart(this,drop))drops.splice(i,1);
          continue;
        }
        drops.splice(i,1);
        if(drop.kind==='coin'){Market.collectCoin(this);continue}
        if(drop.kind==='heart'||drop.kind==='well'){p.hp=Math.min(p.max,p.hp+(drop.kind==='well'?2:1)+.5*(this.foods.food02||0));this.event('heal')}
        else if(drop.kind==='shard'){
          this.shards++;this.event('shard');
          if(this.shards>=this.shardCost){this.shards-=this.shardCost;this.crafted++;this.draft();return}
        }else if(drop.kind==='relic'){this.draft();return}
      }
    }
    get exclusiveOffer(){
      const base=Survivors.roster[this.character].exclusive;
      return this.inventory[base]?Engravings.byBase[base]:base;
    }
    get exclusivePercent(){return Engravings.catalog[this.exclusiveOffer]?Engravings.slotPercent:characterPercent}
    canChoose(key){
      const engraving=Engravings.catalog[key];
      if(engraving)return !this.engraving&&key===this.exclusiveOffer;
      if(Object.hasOwn(Books.catalog,key))return Books.canTake(this,key);
      if(Object.hasOwn(Trinkets.catalog,key))return true;
      if(characterRelics.has(key)&&Survivors.roster[this.character].exclusive!==key)return false;
      const replacesDash=id=>id==='perfume'||id==='brokenMask'||id==='honorSword';
      if((key==='shears'&&(this.inventory.perfume||this.inventory.brokenMask||this.inventory.honorSword))||(replacesDash(key)&&this.inventory.shears))return false;
      return Object.hasOwn(RELICS,key)&&key!=='seed'&&(this.inventory[key]||0)<RELICS[key].limit;
    }
    drawRelics({exclude=[],count=3,exclusiveChance=Math.min(1,count*this.exclusivePercent/relicPercent)}={}){
      if(count<=0)return [];
      const eligible=Object.keys(RELICS).filter(id=>!exclude.includes(id)&&this.canChoose(id));
      const exclusive=this.exclusiveOffer;
      // Pick at most one exclusive without changing its per-slot odds on a normal draft.
      const includeExclusive=eligible.includes(exclusive)&&this.rng()<exclusiveChance;
      const ordinary=shuffled(eligible.filter(id=>RELICS[id].category!=='character'),this.rng);
      const result=ordinary.slice(0,includeExclusive?count-1:count);
      if(includeExclusive)result.push(exclusive);
      return shuffled(result,this.rng);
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
      // A character relic can occupy only one slot, even if several slots roll relics.
      const noRelic=single?(1-bookChance)*commonJunk**count+bookChance*commonJunk**(count-1):nonRelicChance**count;
      const exclusiveChance=count?Math.min(1,count*this.exclusivePercent/100/(1-noRelic)):0;
      const relics=this.drawRelics({exclude,count:slots.filter(k=>k==='relic').length,exclusiveChance});
      const books=shuffled(bookPool,this.rng);
      const items=shuffled(Object.keys(Trinkets.catalog).filter(id=>!exclude.includes(id)),this.rng);
      const previousItems=reuseItems?exclude.filter(id=>Object.hasOwn(Trinkets.catalog,id)):[];
      const offers=[];
      for(const kind of slots){
        const id=(kind==='relic'?relics.pop():kind==='book'?books.pop():null)??items.pop()??previousItems.pop();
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
      }else if(Engravings.catalog[key]){
        if(confirmation?.replace)return false;
        this.engraving=key;
        const hearts=Engravings.catalog[key].extraHearts;
        if(hearts){
          this.player.max+=hearts;this.player.hp+=Engravings.catalog[key].healHearts;
          Survivors.resetWillRecovery(this);
        }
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
        if(key==='field41'||key==='toolbox')Field.stopWater(this);
        if(key==='toolbox'){this.bookQueue=[];this.swings=[];this.patternStrokes=[];this.patternMarks=[];this.bolts=[];this.traces=[];this.followSwings=[];p.shoot=0}
        if(key==='split')p.shots++;if(key==='thorn')p.power++;if(key==='feather')p.interval*=.85;
        if(key==='vial'){p.max++;p.hp=Math.min(p.max,p.hp+1)}if(key==='bloom')p.pierce++;if(key==='amber')p.cooldown*=.82;
        if(this.inventory[key]===1)combos=Grafts.potential(this.inventory,key);
      }
      this.player.invul=Math.max(.45,this.player.invul);
      this.phase='play';this.offers=[];this.event('chosen',{key,combos});this.opening=false;
      return true;
    }
    checkDoors(v){
      if(!this.room.clear)return false;
      const p=this.player,gates=[p.y<=27&&Math.abs(p.x-240)<18&&v.y<0,p.x>=460&&Math.abs(p.y-150)<21&&v.x>0,p.y>=277&&Math.abs(p.x-240)<18&&v.y>0,p.x<=20&&Math.abs(p.y-150)<21&&v.x<0];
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
      if(this.pendants.pendant07)this.player.dashCD=Math.max(0,this.player.dashCD-2.5);
      this.room.clear=true;this.countClearedRoom(this.room);this.hostile=[];this.hazards=[];this.bolts=[];this.followSwings=[];
      if(this.room.type==='boss'){
        this.guardians++;
        if(this.floor===FLOORS.length-1){if(this.wounds.length){this.victoryAfterWounds=true;return}if(this.hall||this.hallAfter){this.victoryAfterHall=true;return}Mercenary.finish(this);this.phase='won';this.event('end');return}
        this.room.drops.push({kind:'relic',x:240,y:193});if(this.rng()<.25)this.room.drops.push({kind:'heart',x:211,y:190});this.stairArmed=distance(this.player,STAIRS)>25;
        this.event('guardian');return;
      }
      const champion=this.room.type==='mini'||this.room.type==='mid';
      if(!champion)this.fightsWon++;
      const relic=champion||(this.floor===0&&this.fightsWon===4);
      this.room.drops.push({kind:relic?'relic':'shard',x:240,y:150});
      // Keep clear rewards reachable when the central tile contains an obstacle.
      const prize=this.room.drops.at(-1);
      if(this.beds.some(b=>overlaps(prize.x,prize.y,8,b))){prize.x=53;prize.y=150}
      this.event('clear');
    }
    get movementSpeed(){
      const p=this.player;
      return 87*(this.emotion?.kind==='joy'?1.06:1)*Smith.factor(this,'movement')*(1+Trinkets.bonus(this,'movement'))*Utility.speed(this)*(1+.06*(this.foods.food07||0))*(this.hareUntil>this.clock?1.25:1)*(1+.03*(p.toolboxUntil>this.clock?p.toolboxStacks:0))*(1+.04*(this.talents.stride||0));
    }
    clipShears(dx,dy,clipped){
      const p=this.player;
      for(const b of [...this.beds]){
        if(!clipped?.has(b)&&overlaps(p.x+dx*9,p.y+dy*9,12,b)){clipped?.add(b);this.breakProp(b,8)}
      }
    }
    finishShears(targets,skill=false){
      const p=this.player,attack=Attack.volley(false,p.volley,39);
      const power=this.attackPower+CoreTemper.value(this,'shears');
      for(const e of targets){
        if(skill)this.damage(e,power,false,0,'shears');
        else Attack.hit(this,e,power,attack,'shears');
      }
    }
    step(dt,input={}){
      if(this.phase!=='play')return;
      dt=cap(dt,0,.033);
      // A wound can mature between a collision and a button press within the same frame.
      const nextDue=this.wounds[0]?.due,first=nextDue-this.clock;
      if(first>1e-8&&first<dt-1e-8){
        this.step(first,{...input,dash:false,tool:false});
        this.step(dt-first,input);return;
      }
      this.clock+=dt;this.elapsed+=dt;
      const p=this.player,startX=p.x,startY=p.y,v=unit(input.x||0,input.y||0);
      p.dashCD=Math.max(0,p.dashCD-dt);if(p.dashCD<1e-8)p.dashCD=0;
      const wasRushing=!!this.rush,startingInvul=p.invul;
      if(this.character==='mercenary'){
        if(v.x||v.y)this.lastMercMove=v;
        if(this.rush)Mercenary.advance(this,this.clock-dt,this.clock,v,this.movementSpeed);
        Mercenary.settle(this,this.clock);
        if(this.phase!=='play')return;
        if(this.victoryAfterWounds&&!this.wounds.length){
          Mercenary.finish(this);this.victoryAfterWounds=false;this.phase='won';this.event('end');return;
        }
      }
      if(this.inventory.honorSword){
        Knight.tick(this);
        if(this.duelReadyAt)p.dashCD=Math.max(0,this.duelReadyAt-this.clock);
        if(this.victoryAfterHall&&!this.hall&&!this.hallAfter){
          this.victoryAfterHall=false;this.phase='won';this.event('end');return;
        }
      }
      Survivors.expireEmotion(this);
      Market.update(this,dt);Survivors.tick(this,dt,Grafts.cloneFire);if(this.phase!=='play')return;
      if(p.ward&&p.wardUntil<=this.clock+1e-8){p.ward=0;this.event('leech')}
      p.toolCD=Math.max(0,p.toolCD-dt);p.toolTime=Math.max(0,p.toolTime-dt);
      if(p.invul===startingInvul)p.invul=Math.max(0,p.invul-dt);p.hurtFlash=Math.max(0,(p.hurtFlash||0)-dt);p.shoot-=dt;
      if(!wasRushing&&!this.repair&&(v.x||v.y)&&p.dashTime<=0){p.dx=v.x;p.dy=v.y;if(v.x)p.face=Math.sign(v.x)}
      if(input.dash)this.dash(v);if(input.tool)this.tool();if(this.phase!=='play')return;
      p.moving=!!(this.rush||v.x||v.y);
      const repairing=!!this.repair,dashing=p.dashTime>0||repairing;
      if(repairing){p.moving=true;Repair.step(this,dt)}else if(dashing){
        const travel=Math.min(dt,p.dashTime)*278*.70;
        p.dashTime=Math.max(0,p.dashTime-dt);
        if(p.dashTime<1e-8){p.dashTime=0;p.lastDashEnd=this.clock}
        if(this.inventory.shears)this.clipShears(p.dx,p.dy);
        this.move(p,p.dx*travel,p.dy*travel,6);
        if(this.inventory.shears){
          for(const e of this.enemies){
            if(e.hp>0&&!e.shield&&distance(p,e)<e.r+16&&this.reaches(e))p.dashHits.add(e);
          }
          if(!p.dashTime){
            this.finishShears(p.dashHits);
            p.dashHits.clear();
          }
        }
      }else if(!wasRushing&&!this.rush){
        const speed=this.movementSpeed;this.move(p,v.x*speed*dt,v.y*speed*dt,6);
      }
      if(this.character==='perfumer')Survivors.recordPerfumeMovement(this,this.clock-dt,this.clock,startX,startY);
      this.velocity={x:dt?cap((p.x-startX)/dt,-100,100):0,y:dt?cap((p.y-startY)/dt,-100,100):0};
      Utility.tick(this,dt);Survival.tick(this,dt);
      if(this.phase!=='play'||(!repairing&&!wasRushing&&!this.rush&&!this.victoryAfterWounds&&this.checkDoors(v)))return;
      const aim={x:input.ax||0,y:input.ay||0};
      Grafts.aimAndFire(this,aim,dashing);
      for(const e of this.enemies){
        const x=e.x,y=e.y;
        const rushing=e.charge>0||e.slide>0||e.cast?.motion||(e.wind>0&&e.action==='hop');
        this.enemyStep(e,dt);
        if(this.rush)Mercenary.movingTarget(this,e,x,y);
        if(e.court&&(rushing||e.cast?.motion)&&Math.hypot(e.x-x,e.y-y)>.1){
          if(!e.courtWake||this.clock-e.courtWake.at>.085)e.courtWake={x,y,at:this.clock};
        }
        if(Math.hypot(e.x-x,e.y-y)>.01)e.heading=Math.atan2(e.y-y,e.x-x);
        else if(e.wind>0)e.heading=e.angle;
        if(this.phase!=='play')return;
      }
      Survival.constrainLink(this);
      Repair.allies(this,dt);this.heroEffects=this.heroEffects.filter(f=>this.clock<f.start+f.duration);
      for(const h of this.hazards){
        if(h.delay>0){h.delay-=dt;continue}
        h.wait-=dt;if(h.wait<=0){h.live-=dt;if(this.hazardTouches(h,p))this.hurt('hazard',h)}
      }
      if(this.phase!=='play')return;
      this.hazards=this.hazards.filter(h=>h.live>0);
      Grafts.update(this,dt,overlaps,dashing);
      if(this.courtImpacts.length)this.courtImpacts=this.courtImpacts.filter(f=>this.clock-f.at<.2);
      const hostileCount=this.hostile.length,royal=hostileCount&&this.enemies.find(e=>e.court);
      for(let i=0;i<hostileCount;i++){
        const bolt=this.hostile[i];
        if(bolt.life<=0)continue;
        const design=bolt.design||(royal&&bolt.owner===royal.id?royal.court:null);
        const bounces=bolt.bounces;
        if(design&&!bolt.courtFired){
          bolt.courtFired=true;this.courtImpact(design,bolt.x,bolt.y,'launch');
        }
        if(!Survival.projectile(this,bolt,dt))Foes.projectile(this,bolt,dt,overlaps);
        if(design&&(bolt.life<=0||bolt.bounces<bounces))this.courtImpact(design,bolt.x,bolt.y,'impact');
      }
      if(this.phase!=='play')return;
      // Resolve enemy hits before awarding a full seven seconds without damage.
      Survivors.healWillIfDue(this);
      this.hostile=this.hostile.filter(b=>b.life>0);
      const deadBoss=this.enemies.some(e=>e.type==='boss'&&e.hp<=0);
      this.enemies=this.enemies.filter(e=>e.hp>0);
      this.defeatMarks=this.defeatMarks.filter(mark=>(mark.life-=dt)>0);
      this.particles=this.particles.filter(f=>{f.x+=f.vx*dt;f.y+=f.vy*dt;f.life-=dt;return f.life>0});
      if(deadBoss||this.bossClearPending){
        this.enemies=this.enemies.filter(e=>this.isDuelTarget(e));
        this.bossClearPending=this.enemies.length>0;
        if(!this.bossClearPending&&!this.repair)this.complete();
      }
      else if(!this.room.clear&&!this.enemies.length&&!this.repair){
        if(this.nextWave){
          if(!this.waveDelay){this.waveDelay=.95;this.event('reinforcements')}
          this.waveDelay-=dt;
          if(this.waveDelay<=0){this.nextWave=0;this.waveDelay=0;this.spawnWave(true)}
        }else this.complete();
      }
      if(this.phase==='play'&&!this.repair&&!this.victoryAfterWounds)this.collect();
    }
  }
  return {Run,RELICS,categoryLabels,FLOORS,DIRS,W,H,seeded,angles,overlaps};
})();
if(typeof module!=='undefined')module.exports=ThornGame;
