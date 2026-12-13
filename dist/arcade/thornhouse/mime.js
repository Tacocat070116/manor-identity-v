'use strict';
const ThornMime=(()=>{
  const {points:healthPoints}=typeof module==='undefined'?ThornHealth:require('./health-display.js');
  const {W,H,TILE_WIDTH:meter,shuffled,isBossRoom}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const {inRange}=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const {champion}=typeof module==='undefined'?ThornMarket:require('./market.js');
  const Paths=typeof module==='undefined'?ThornPaths:require('./attack-paths.js');
  const Shotgun=typeof module==='undefined'?ThornShotgun:require('./toy-shotgun.js');
  const warmup=.75,duration=10,wallHalf=3,gapHalf=18,wallSpeed=2*meter,epsilon=1e-8;
  const wallTop=14,wallBottom=H-12;
  const dustLife=.27,shardRadius=.75*meter;
  const minStrikes=15,maxStrikes=45,strikeRadius=1.5*meter,pullRadius=2*meter,plasterHearts=2;
  const titles={joy:'찬사받는 피날레',sorrow:'혹평받는 피날레'};
  const summary='데하가 감정 분출로 바뀝니다. 첫 공연은 기쁨과 슬픔이 각각 50% 확률로 발동합니다. 이후에는 직전과 다른 감정이 나올 확률이 70%입니다. 다음 감정은 버튼에 미리 표시되며 방을 옮겨도 유지됩니다. 두 공연 모두 처음 0.75초 동안 준비 동작만 수행합니다. 준비 시간을 포함한 10초 동안 일반 공격이 중단됩니다. 공연이 끝나면 기본 쿨타임 25초가 시작됩니다. 공연 중 마지막 적을 처치하면 즉시 공연을 끝내고 남은 공연 시간의 절반만큼 쿨타임을 줄입니다.';
  const sections=[
    ['기쁨 · '+titles.joy,'0.75초간 등 뒤에서 접은 우산을 꺼낸 뒤 9.25초간 몸을 회전시키며 우산으로 주변 적을 후려칩니다. 회전 중 이동 속도가 9% 증가하고 적과의 몸통 충돌 피해를 무시합니다. 2m 안의 적을 초당 1m씩 끌어당기며, 반경 1.5m 안의 적에게 공격력의 140% 피해를 기본 15회 줍니다. 보스방에 보스급 적 한 기만 남으면 타격당 피해가 280%로 증가합니다. 준비가 끝나면 첫 타격을 가하고, 이후 한 바퀴마다 한 번씩 타격합니다. 공격 속도가 높을수록 회전 간격이 짧아지며 최대 45회 타격합니다.'],
    ['슬픔 · '+titles.sorrow,'방의 장애물이 금 간 석고상으로 바뀌고 벽으로 적을 밀어 부딪히기 쉬운 경로에 최대 9개가 더 생깁니다. 공연 시작 2초 후부터 버튼을 다시 눌러 종료할 수 있습니다. 직접 종료하면 쿨타임이 전부 적용됩니다. 0.75초간 장갑을 낀 뒤 바로 옆에 방의 세로 길이만 한 단단한 석고벽을 세웁니다. 그 자리에 선 채 좌우 입력으로 벽을 초당 최대 '+wallSpeed/meter+'m씩 밉니다. 작은 적은 아티스트와 같은 높이의 통로로 걸어올 수 있습니다. 적의 투사체와 돌진은 통로를 포함해 벽 전체에서 막힙니다.'],
    ['진실 혹은 거짓',`감정 분출을 사용하면 석고 체력 ${healthPoints(plasterHearts)} HP를 얻습니다. 기쁨과 슬픔 모두 준비 동작부터 적용되며 피해를 받으면 석고 체력이 먼저 줄어듭니다. 공연이 끝나거나 중단되면 남은 석고 체력은 즉시 사라집니다.`],
    ['금 간 석고상','석고벽이나 벽에 밀린 적이 닿으면 석고상이 깨집니다. 부딪힌 적과 석고상 중심 반경 0.75m 안의 적은 1.25초간 기절하고 공격력의 110% + 초당 공격 횟수의 5배만큼 피해를 받습니다. 같은 석고상에는 한 번만 피해를 받습니다. 공연이 끝나면 방의 원래 지형이 돌아옵니다.']
  ];
  const relic={name:'부서진 가면',limit:1,description:[summary,...sections.map(([k,v])=>k+' · '+v)].join('\n')};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function active(g,kind){return g.emotion?.kind===kind&&g.emotion.room===g.room&&g.clock+epsilon>=g.emotion.ready&&g.clock<g.emotion.until-epsilon}
  function touches(x,y,r,b){
    const dx=x-clamp(x,b.x,b.x+b.w),dy=y-clamp(y,b.y,b.y+b.h);
    return dx*dx+dy*dy<=r*r;
  }
  function sculpt(g,z){
    z.original=g.beds;
    const statues=g.beds.map(b=>({...b,kind:'statue',hp:Infinity,max:Infinity,content:null}));
    const wall=initialWall(g.player),bodies=[g.player,...g.enemies,g.room.jar,g.room.smith].filter(Boolean);
    const targets=g.enemies.filter(e=>e.hp>0);
    const spots=[];
    for(let y=44;y<H-32;y+=28)for(let x=42;x<W-35;x+=31)spots.push({x,y});
    for(const e of targets){
      const dir=Math.sign(e.x-wall.x)||wall.direction;
      for(const distance of [18,43,68]){
        const x=clamp(e.x+dir*(e.r+distance),29,W-29);
        const y=clamp(e.y,36,H-29);
        spots.push({x,y});
        if(!outsideGap(e,wall)){
          // Just outside the opening the solid panel can break a statue beside this enemy.
          spots.push({x,y:clamp(wall.gap+(Math.sign(e.y-wall.gap)||1)*(gapHalf+1),36,H-29)});
        }
      }
    }
    const overlaps=(b,s)=>s.x<b.x+b.w+4&&s.x+s.w>b.x-4&&s.y<b.y+b.h+4&&s.y+s.h>b.y-4;
    function routeValue(b,e){
      const x=b.x+b.w/2,y=b.y+b.h/2,dir=Math.sign(e.x-wall.x)||wall.direction;
      const ahead=(x-e.x)*dir,dy=Math.abs(y-e.y);
      if(ahead<0)return 0;
      if(outsideGap(e,wall)&&dy<b.h/2+e.r)return 1/(1+ahead/meter);
      const panel=b.y<wall.gap-gapHalf||b.y+b.h>wall.gap+gapHalf;
      if(panel&&Math.hypot(x-e.x,y-e.y)<=shardRadius+e.r)return .5/(1+ahead/meter);
      return 0;
    }
    const coverage=targets.map(e=>statues.reduce((sum,b)=>sum+routeValue(b,e),0));
    let available=[];
    for(const {x,y} of shuffled(spots,g.rng)){
      const b={x:x-9,y:y-8,w:18,h:16,kind:'statue',hp:Infinity,max:Infinity,seed:Math.round(x+y)};
      if(Math.abs(x-wall.x)<=9+wallHalf||statues.some(s=>overlaps(b,s))||
        bodies.some(e=>touches(e.x,e.y,(e.r||6)+4,b)))continue;
      available.push({b,routes:targets.map(e=>routeValue(b,e))});
    }
    // Prefer short, shared push routes and distribute later statues among uncovered enemies.
    for(let added=0;added<9&&available.length;added++){
      let best=available[0],highest=-1;
      for(const spot of available){
        const score=spot.routes.reduce((sum,value,i)=>sum+value/(1+coverage[i])**2,0);
        if(score>highest){highest=score;best=spot}
      }
      statues.push(best.b);
      best.routes.forEach((value,i)=>coverage[i]+=value);
      available=available.filter(({b})=>!overlaps(b,best.b));
    }
    g.beds=statues;g.nav=null;g.room.revision++;
  }
  function prepareNext(g){
    if(g.nextEmotion)return g.nextEmotion;
    const chance=g.lastEmotion==='joy' ? .3 : g.lastEmotion==='sorrow' ? .7 : .5;
    return g.nextEmotion=g.rng()<chance?'joy':'sorrow';
  }
  function canEndSorrow(g){
    const z=g.emotion;
    return z?.kind==='sorrow'&&g.clock+epsilon>=z.start+2&&g.clock<z.until;
  }
  function attacksPerSecond(g){
    return g.inventory.toyShotgun?Shotgun.rate(g):1/g.attackInterval;
  }
  function plasterHealth(g){
    const z=g.emotion;
    return z&&z.room===g.room&&g.clock+epsilon<z.until?z.plasterHp:0;
  }
  function start(g){
    const kind=prepareNext(g);
    const z={kind,room:g.room,start:g.clock,ready:g.clock+warmup,until:g.clock+duration,hits:0,plasterHp:plasterHearts};
    g.emotion=z;g.lastEmotion=kind;g.nextEmotion=null;prepareNext(g);
    g.event('emotion',{kind});
    if(!g.enemies.some(e=>e.hp>0)){finish(g);return}
    if(kind==='sorrow')sculpt(g,z);
    else{
      z.facing=g.player.face||1;
      z.scuffs=[];z.footX=g.player.x;z.footY=g.player.y;
    }
  }
  function finishIfEmpty(g){
    if(!g.emotion||g.enemies.some(e=>e.hp>0))return false;
    const refund=Math.max(0,g.emotion.until-g.clock)/2;
    finish(g,Math.min(g.clock,g.emotion.until),refund);
    if(refund>epsilon)g.event('emotionEndedEarly',{refund});
    return true;
  }
  function finish(g,at=g.clock,refund=0){
    const z=g.emotion;if(!z)return;
    if(z.original){
      g.beds=z.original;g.nav=null;z.room.revision++;
      // A shattered temporary statue may have let a grounded actor walk onto an original prop.
      for(const e of [g.player,...g.enemies]){
        const r=e.r||6;
        if(e.profile?.gait==='fly'||!g.beds.some(b=>touches(e.x,e.y,r,b)))continue;
        let best=null,min=Infinity;
        for(let y=26;y<=H-22;y+=6)for(let x=19;x<=W-19;x+=6){
          const d=(x-e.x)**2+(y-e.y)**2;
          if(d<min&&!g.beds.some(b=>touches(x,y,r,b))){best={x,y};min=d}
        }
        if(best)Object.assign(e,best);
      }
    }
    g.emotion=null;
    g.player.dashCD=Math.max(0,g.skillCooldown-refund-(g.clock-at));
  }
  function spinBeat(z,at){
    return clamp(at-z.ready,0,z.until-z.ready)*(z.count??minStrikes)/(z.until-z.ready);
  }
  function spinTurns(z,at){
    const beat=spinBeat(z,at),last=(z.count??minStrikes)-1;
    // The draw lands beat zero. Each subsequent strike passes the same pose;
    // speed up through contact and gather weight on the back of the turn.
    if(beat<last)return beat+.4*Math.sin(2*Math.PI*beat)/(2*Math.PI);
    // Follow through on the final hit without winding up another swing.
    const recovery=Math.min(1,(beat-last)/.5);
    return last+.24*(1-(1-recovery)**3);
  }
  function plantBoot(g,z,dt){
    const now=Math.min(g.clock,z.until),before=spinTurns(z,now-dt),after=spinTurns(z,now);
    const p=g.player,dx=p.x-z.footX,dy=p.y-z.footY;
    while(z.scuffs.length&&now-z.scuffs[0].at>=dustLife)z.scuffs.shift();
    for(let lap=Math.floor(before);lap<=Math.floor(after);lap++){
      // Alternate the inside and outside scrape of the weight-bearing shoe.
      const step=lap%2 ? .61 : .17,cross=lap+step;
      if(cross<=before||cross>after)continue;
      const f=(cross-before)/(after-before),at=now-dt*(1-f);
      const pose=Math.round((.18+2*Math.PI*step)*8/Math.PI)*Math.PI/8;
      // Shoe coordinates match the pivot foot in the sixteen directional sprites.
      const foot=pose+.85,side=z.facing;
      z.scuffs.push({at,lap,
        x:z.footX+dx*f+side*2.2*Math.cos(foot),y:z.footY+dy*f+6+.95*Math.sin(foot),
        vx:-side*32*Math.sin(foot)-clamp(dx/dt,-100,100)*.22,
        vy:12*Math.cos(foot)-clamp(dy/dt,-100,100)*.12});
    }
    z.footX=p.x;z.footY=p.y;
  }
  function joy(g,z,dt){
    const p=g.player;
    z.count??=clamp(Math.floor(minStrikes*g.baseAttackInterval/g.attackInterval+epsilon),minStrikes,maxStrikes);
    plantBoot(g,z,dt);
    for(const e of g.enemies){
      if(e.hp<=0)continue;
      const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);
      if(d<=epsilon||d>pullRadius+e.r)continue;
      const pull=Math.min(d,dt*meter)/d;
      if(e.profile?.gait==='fly'){e.x+=dx*pull;e.y+=dy*pull}
      else g.move(e,dx*pull,dy*pull,e.r);
    }
    while(z.hits<z.count&&spinBeat(z,g.clock+epsilon)>=z.hits){
      z.hits++;z.lastHit=g.clock;
      const living=g.enemies.filter(e=>e.hp>0);
      const power=isBossRoom(g.room)&&living.length===1&&champion(living[0])?2.8:1.4;
      for(const e of living){
        if(e.hp>0&&Math.hypot(e.x-p.x,e.y-p.y)<=strikeRadius+e.r){
          if(g.damage(e,g.attackPower*power,false,0,'umbrella')>0)z.lastContact=g.clock;
        }
      }
    }
  }
  function initialWall(p){
    const side=p.x<W/2?-1:p.x>W/2?1:p.face||1;
    return {x:clamp(p.x+side*14,16,W-16),gap:p.y,direction:side};
  }
  function formWall(g,z){
    z.wall={...initialWall(g.player),rushing:new Set(),travel:0,velocity:0,effort:0};
  }
  function outsideGap(e,w){return Math.abs(e.y-w.gap)+e.r>gapHalf}
  // Attacks meet the full-height wall, including the passage used by walking enemies.
  function wallEntry(w,oldX,newX,r,fromWallX=w.x){
    const start=oldX-fromWallX,end=newX-w.x,pad=wallHalf+r;
    if(Math.abs(start)<=pad)return 0;
    const side=Math.sign(start);
    return side*end>pad?null:(start-side*pad)/(start-end);
  }
  function interceptProjectile(g,b,x,y){
    const w=g.emotion?.wall;
    if(!w)return false;
    const fromWallX=w.inFlight?.has(b)?w.previousX:w.x;
    const t=wallEntry(w,x,b.x,b.radius??2,fromWallX);
    if(t===null)return false;
    // A shot can reach the artist before a wall positioned behind them.
    const player=g.player;
    if((x-fromWallX)*(player.x-fromWallX)>0&&Math.hypot(b.x-player.x,b.y-player.y)<4+(b.radius??3.5)){
      const body=Paths.circleEntry({x,y,tx:b.x,ty:b.y},player.x,player.y,4+(b.radius??3.5));
      if(body!==null&&body<t){
        const beforeWall=(body+t)/2;
        b.x=x+(b.x-x)*beforeWall;b.y=y+(b.y-y)*beforeWall;
        return false;
      }
    }
    b.x=x+(b.x-x)*t;b.y=y+(b.y-y)*t;b.life=0;
    return true;
  }
  function cancelRush(w,e){
    e.charge=0;e.slide=0;
    if(e.cast?.motion){
      e.cast.motion.glide.blocked=true;
      e.cast.motion=null;
    }
    w.rushing.add(e);
  }
  function stopRush(g,e,x,y){
    const w=g.emotion?.wall;
    if(!w)return false;
    w.rushing.add(e);
    const side=Math.sign(x-w.x)||Math.sign(x-e.x)||1;
    const approach=(e.x-x)*side;
    if(approach>0||(approach===0&&(e.y===y||Math.abs(x-w.x)>=wallHalf+e.r)))return false;
    const t=wallEntry(w,x,e.x,e.r);
    if(t===null)return false;
    e.x=clamp(w.x+side*(wallHalf+e.r),16+e.r,W-16-e.r);
    e.y=y+(e.y-y)*t;
    cancelRush(w,e);
    return true;
  }
  function pushEnemies(g,w,prev,dir,broken,contacts){
    for(const e of g.enemies){
      const rushing=e.charge>0||e.slide>0||e.cast?.motion;
      if(e.hp<=0||(!rushing&&!outsideGap(e,w)))continue;
      const pad=wallHalf+e.r;
      if(dir*(e.x-prev)<-epsilon||dir*(e.x-w.x)>pad)continue;
      const to=clamp(w.x+dir*pad,16+e.r,W-16-e.r);
      if(rushing)cancelRush(w,e);
      if((to-e.x)*dir<=0)continue;
      // The swept enemy circle can hit only the first statue in its path.
      let first=null,best=Infinity;
      for(const b of g.beds){
        if(b.kind!=='statue')continue;
        const dy=Math.abs(e.y-clamp(e.y,b.y,b.y+b.h));if(dy>e.r)continue;
        const reach=Math.sqrt(e.r*e.r-dy*dy);
        const entry=dir>0?b.x-reach:b.x+b.w+reach;
        const exit=dir>0?b.x+b.w+reach:b.x-reach;
        if((exit-e.x)*dir<0||(entry-to)*dir>0)continue;
        const d=Math.max(0,(entry-e.x)*dir);
        if(d<best){best=d;first=b}
      }
      e.x=to;
      if(first){broken.add(first);contacts.set(e,first)}
    }
  }
  function pushWall(g,z,dt,input,forming){
    const w=z.wall,prev=w.x;
    w.x=clamp(prev+clamp(input,-1,1)*wallSpeed*dt,16,W-16);
    const dx=w.x-prev,dir=Math.sign(dx);
    w.previousX=prev;
    w.inFlight=dir&&g.hostile.length?new Set(g.hostile):null;
    w.rushing.clear();
    w.velocity=dt>0?dx/dt:0;
    const effort=Math.abs(w.velocity)/wallSpeed;
    if(dir&&dir!==w.direction)w.effort*=.3;
    w.effort+=(effort-w.effort)*(1-Math.exp(-dt/(dir?.075:.10)));
    if(!dir&&!forming)return;
    const left=Math.min(prev,w.x)-wallHalf,right=Math.max(prev,w.x)+wallHalf;
    const broken=new Set(),contacts=new Map();
    // Sweep both solid panels, including their footprint when the wall first appears.
    for(const b of g.beds){
      if(b.kind!=='statue'||b.x>right+epsilon||b.x+b.w<left-epsilon)continue;
      if((b.y<w.gap-gapHalf&&b.y+b.h>=wallTop)||(b.y+b.h>w.gap+gapHalf&&b.y<=wallBottom))broken.add(b);
    }
    if(dir){
      w.direction=dir;w.travel+=Math.abs(dx);
      pushEnemies(g,w,prev,dir,broken,contacts);
    }
    if(!broken.size)return;
    g.beds=g.beds.filter(b=>!broken.has(b));g.nav=null;g.room.revision++;
    const damage=g.attackPower*1.1+5*attacksPerSecond(g),enemies=[...g.enemies];
    for(const b of broken){
      const base={x:b.x+b.w/2,y:b.y+b.h};
      const fx=g.heroEffect('plasterBreak',base,base,.94);
      fx.width=b.w;fx.direction=w.direction;
      const center={x:base.x,y:b.y+b.h/2};
      g.burst(center.x,center.y,'#cecece',7);
      for(const e of enemies){
        if(e.hp<=0||(contacts.get(e)!==b&&!inRange(center,e,shardRadius)))continue;
        e.mimeStunUntil=Math.max(e.mimeStunUntil??0,g.clock+1.25);
        g.damage(e,damage,false,0,'plaster');
      }
    }
  }
  function blockCrossing(g,e,oldX){
    const w=g.emotion?.wall;if(!w||!outsideGap(e,w))return;
    const side=oldX<w.x?-1:1,limit=wallHalf+e.r;
    if((e.x-w.x)*side<limit&&Math.abs(oldX-w.x)>=limit-epsilon)e.x=clamp(w.x+side*limit,16+e.r,W-16-e.r);
  }
  function tick(g,dt,x){
    const z=g.emotion;if(!z||finishIfEmpty(g)||g.clock+epsilon<z.ready)return;
    const elapsed=Math.max(0,Math.min(g.clock,z.until)-Math.max(g.clock-dt,z.ready));
    if(z.kind==='joy')joy(g,z,elapsed);
    else{
      const forming=!z.wall;
      if(forming)formWall(g,z);
      pushWall(g,z,elapsed,x,forming);
    }
    if(g.clock+epsilon>=z.until)finish(g,z.until);
  }
  return {relic,summary,sections,titles,gapHalf,wallHalf,wallTop,wallBottom,wallSpeed,dustLife,spinTurns,minStrikes,maxStrikes,strikeRadius,plasterHearts,active,plasterHealth,prepareNext,canEndSorrow,start,finish,finishIfEmpty,tick,blockCrossing,stopRush,interceptProjectile};
})();
if(typeof module!=='undefined')module.exports=ThornMime;
