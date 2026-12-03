'use strict';
const ThornSurvival=(()=>{
  const Expansion=typeof module==='undefined'?ThornSurvivalExpansion:require('./survival-expansion.js');
  const Temper=typeof module==='undefined'?ThornSurvivalTempering:require('./survival-tempering.js');
  const value=Temper.value;
  const entries=[
    [37,'풍차 리본','리본 끝이 몸 주위를 돕니다. 끝에 닿은 적탄 하나가 감겨 사라지면 6초 후 다시 펼쳐집니다.'],
    [38,'귀환자의 인끈','능력을 쓰면 3초 동안 그 자리에 매듭을 남깁니다. 24px 이상 떨어져 피격되면 매듭으로 당겨집니다. 피해는 그대로 받습니다.'],
    [40,'경계병의 어깨띠','이동 방향을 65도 이상 꺾은 직후 0.35초 동안 새 방향에서 날아오는 탄 한 발을 쳐냅니다. 재사용 5초.'],
    [42,'배수문의 열쇠','능력을 쓰면 발밑에서 가장 가까운 원형 가시밭 하나의 뿌리를 뽑습니다. 대상 반경 42px, 재사용 7초.'],
    [43,'덧문 걸쇠','능력을 쓰면 앞에 작은 덧문을 세웁니다. 덧문은 적탄 두 발을 막거나 2.5초 뒤 쓰러집니다. 재사용 8초.'],
    [44,'틈새의 만능키','서로 반대쪽에 있는 장애물 둘 사이를 움직이면 0.5초 동안 적의 몸을 빠져나갈 수 있습니다. 접촉 시 재사용 5초.'],
    [45,'사자 우리의 열쇠','피격되면 포효하여 반경 53px 안의 일반 적을 최대 23px 밀어냅니다. 재사용 7초.'],
    [46,'부러진 차축 열쇠','일반 적이 돌진해 반경 33px 안으로 들어오면 차축을 걸어 그 돌진을 멈춥니다. 재사용 8초.'],
    [48,'의무실 서고 열쇠','체력이 가득 찼을 때 일반 하트 하나를 비상약으로 보관합니다. 전투 중 체력이 절반 이하가 되면 열어 반 칸을 회복합니다.'],
    [50,'거위의 봉인깃','반경 45px 안으로 들어온 분열탄의 이음매를 봉합니다. 봉해진 탄은 한 발로 끝까지 날아갑니다. 재사용 3초.'],
    [51,'흰매의 날개깃','몸 가까이로 날아온 탄을 아슬아슬하게 흘리면 0.8초 동안 지면 공격 위를 가볍게 넘습니다. 재사용 5초.'],
    [52,'올빼미 기록관의 펜','직사 공격을 준비하는 일반 적의 시야에서 장애물 뒤로 숨으면 그 공격을 지웁니다. 재사용 6초.'],
    [53,'찬서리 펜촉','피격 순간 반경 55px 안의 가까운 적탄 최대 네 발을 0.8초 동안 공중에 얼립니다. 녹으면 원래 궤도로 날아갑니다. 재사용 8초.'],
    [54,'복수의 밀서펜','몸으로 부딪혀 피해를 준 일반 적에게 3초짜리 붉은 서명을 남깁니다. 그 적을 제때 처치하면 반 칸을 되찾습니다. 재사용 9초.'],
    [56,'불사조의 마지막 깃촉','탐험 중 단 한 번, 마지막 체력이 소진되면 한 칸으로 되살아납니다. 1.2초 동안 피해를 피합니다.'],
    [57,'호박 나방핀','능력 사용 지점 뒤에 2초짜리 나방 허물을 남깁니다. 가까운 적탄은 허물 쪽으로 조금씩 휘어집니다. 재사용 8초.'],
    [58,'쌍정 자수정','서로 다른 방향에서 날아와 내 주위 반경 59px 안에서 교차하는 적탄 두 발을 맞부딪혀 깨뜨립니다. 재사용 5초.'],
    [59,'명주 옷핀','피격 후 처음 32px를 걷는 동안 명주실을 칩니다. 3초 안에 실을 밟은 첫 일반 적의 발을 0.9초 붙듭니다. 재사용 9초.'],
    [60,'석류석 흉장','피격되면 흉장에서 석류석 알 하나가 옆으로 튑니다. 2.4초 안에 직접 주우면 잃은 체력을 최대 반 칸 돌려받습니다. 재사용 10초.'],
    [61,'묘상의 이끼 마노','방마다 첫 일반 적의 무덤에 묘상을 틉니다. 무덤 반경 47px 안에서 두 마리를 더 처치하면 한 번 꽃이 피어, 다가가면 반 칸을 회복합니다.'],
    [62,'공작석 올가미','일반 적 둘이 양쪽에서 반경 39px 안으로 들어오면 서로 묶습니다. 1.5초 동안 두 적은 매듭이 생긴 거리보다 멀어지지 못합니다. 재사용 8초.'],
    [63,'세 잎 매화 가슴핀','적탄·몸통·지면 공격에 체력을 잃을 때 서로 다른 잎이 물듭니다. 한 층에서 세 잎을 모두 물들이면 한 칸을 회복합니다. 층마다 한 번.'],
    [65,'검댕 호롱','일반 적이 쓰러진 자리에서 2.2초간 검댕 연기가 납니다. 그 안에 숨어 있는 동안 일반 적은 새 공격을 조준할 수 없습니다. 재사용 9초.'],
    [67,'은제 순찰등','0.8초 안에 몸에 닿을 직선 적탄을 두 발까지 비춥니다. 탄에서 예상 충돌 지점까지 은빛 점선이 이어집니다.'],
    [68,'기억하는 인등','등불이 직전에 맞은 공격을 기억합니다. 6초 안에 같은 종류의 공격에 다시 맞으면 피해를 4분의 1칸 줄이고 기억을 비웁니다.'],
    [69,'사공의 등잔','반경 31px 안에 일반 적이 있을 때 피격되면 가까운 적이 뱃삯을 대신 냅니다. 내 피해가 최대 반 칸 줄고 그 적에게 공격력의 절반만큼 피해를 돌립니다. 재사용 9초.'],
    [70,'감시탑 랜턴','아직 발동하지 않은 지면 공격이 반경 48px 안에서 처음 포착되면 예고 시간이 0.45초 늘어납니다. 한 번에 하나씩, 재사용 4초.'],
    [71,'묘지기의 촛등','마지막으로 남은 일반 적이 연사할 때 첫 탄을 보낸 뒤 남은 연속 사격을 끊습니다. 한 방에서 한 번.'],
    [72,'그루터기 초롱','장애물을 부수면 그 자리에 3초짜리 이끼 그루터기가 돋습니다. 그 위에서 적과 부딪히면 피해를 한 번 막고 사라집니다. 재사용 8초.']
  ];
  const relics=Object.fromEntries(entries.map(([art,name,description],index)=>[
    'survival'+String(index+1).padStart(2,'0'),{name,description,category:'survival',art:'field'+art,limit:1}
  ]));
  Object.assign(relics,Expansion.relics);
  const has=(g,id)=>!!g.inventory?.[id];
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const ordinary=e=>e?.type==='mob'&&e.hp>0;
  const clamped=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const clampSpot=(x,y)=>({x:clamped(x,20,460),y:clamped(y,27,276)});
  const spark=(g,p,color='#b4eee4')=>g.burst?.(p.x,p.y,color,4);
  const closest=(list,p,predicate,max)=>{
    let best=null,limit=max;
    for(const candidate of list){if(!predicate(candidate))continue;const n=dist(candidate,p);if(n<=limit){best=candidate;limit=n}}
    return best;
  };
  const state=g=>{
    const s=g.survivalState??={cd:{}};
    if(s.room!==g.room){
      // Room objects outlive arena visits. Reward and wave flags rest on the room itself.
      s.room=g.room;s.arena={heading:null,aimSeen:new WeakSet(),spotted:new WeakSet(),grazes:new WeakMap(),rays:[]};
    }
    return s;
  };
  const ready=(g,s,key)=>(s.cd[key]??-Infinity)<=g.clock;
  const use=(g,s,key,seconds)=>{s.cd[key]=g.clock+seconds};
  const active=(g,e)=>e&&e.until>g.clock;
  const facing=p=>({x:p.dx||0,y:p.dy||(p.dx?0:1)});
  const free=(g,p)=>!(g.beds||[]).some(b=>p.x>b.x-6&&p.x<b.x+b.w+6&&p.y>b.y-6&&p.y<b.y+b.h+6);
  const live=g=>!g.room?.clear&&(g.enemies||[]).some(e=>e.hp>0);
  function heal(g,amount){
    const p=g.player;if(!amount||p.hp>=p.max)return;
    p.hp=Math.min(p.max,p.hp+amount);spark(g,p,'#eeb9c4');g.event?.('heal');
  }
  function orbit(g){
    const a=g.clock*2.9;return {x:g.player.x+Math.cos(a)*19,y:g.player.y+Math.sin(a)*19};
  }
  function segmentDistance(p,a,b){
    const x=b.x-a.x,y=b.y-a.y,length=x*x+y*y;
    const t=length?clamped(((p.x-a.x)*x+(p.y-a.y)*y)/length,0,1):0;
    return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);
  }
  function flank(g){
    const p=g.player,sides=[];
    for(const b of g.beds||[]){
      const x=clamped(p.x,b.x,b.x+b.w)-p.x,y=clamped(p.y,b.y,b.y+b.h)-p.y,n=Math.hypot(x,y);
      if(n>0&&n<=24){if(sides.some(v=>(x*v.x+y*v.y)/n<-.55))return true;sides.push({x:x/n,y:y/n})}
    }
    return false;
  }
  function inRangeOfMark(g,h,p,range){
    if(h.design)return g.hazardTouches(h,p,range);
    if(h.shape==='lane')return p.x>=h.x-range&&p.x<=h.x+h.w+range&&p.y>=h.y-range&&p.y<=h.y+h.h+range;
    return dist(h,p)<=range;
  }
  function ability(g){
    Expansion.ability(g);
    const s=state(g),r=s.arena,p=g.player;
    const f=facing(p);
    if(has(g,'survival02')&&(!has(g,'survival19')||ready(g,s,'stone')))r.anchor={x:p.x,y:p.y,until:g.clock+value(g,'survival02')};
    if(has(g,'survival04')&&ready(g,s,'drain')){
      const h=closest(g.hazards||[],p,h=>h.shape!=='lane'&&(!h.design||h.shape==='disc')&&h.live>0,value(g,'survival04'));
      if(h){
        if(has(g,'survival48')){
          const gutterReady=g.survivalExtra?.until?.[48]??-Infinity;
          if(gutterReady<=g.clock){
            h.wait=Math.max(0,h.wait||0)+2;
            r.inlet={hazard:h,until:g.clock+2};
            use(g,s,'drain',7);spark(g,h);
          }
        }else{g.hazards.splice(g.hazards.indexOf(h),1);use(g,s,'drain',7);spark(g,h)}
      }
    }
    if(has(g,'survival05')&&ready(g,s,'shutter')&&(!has(g,'survival16')||ready(g,s,'moth'))){
      const x=p.x+f.x*19,y=p.y+f.y*19;
      r.shutter={a:{x:x-f.y*13,y:y+f.x*13},b:{x:x+f.y*13,y:y-f.x*13},charges:2,until:g.clock+value(g,'survival05')};
      use(g,s,'shutter',8);
      if(has(g,'survival16')){
        r.shutter.lure={x,y,until:g.clock+value(g,'survival16')};
        use(g,s,'moth',8);
      }
    }
    if(has(g,'survival16')&&!has(g,'survival05')&&ready(g,s,'moth')){
      r.moth={...clampSpot(p.x-f.x*25,p.y-f.y*25),until:g.clock+value(g,'survival16')};use(g,s,'moth',8);
    }
  }
  function block(g,kind,source){
    if(!source)return false;
    if(Expansion.block(g,kind,source))return true;
    const s=state(g),r=s.arena,p=g.player;
    if(kind==='projectile'&&has(g,'survival03')&&active(g,r.parry)&&ready(g,s,'parry')){
      const speed=Math.hypot(source.vx,source.vy);
      if(speed>0&&-(source.vx*r.parry.x+source.vy*r.parry.y)/speed>.80){
        use(g,s,'parry',5);r.parry=null;spark(g,p);return true;
      }
    }
    if(kind==='contact'){
      if(has(g,'survival06')){
        if(active(g,r.slip))return true;
        if(p.moving&&flank(g)&&ready(g,s,'slip')){
          use(g,s,'slip',5);r.slip={until:g.clock+value(g,'survival06')};spark(g,p);return true;
        }
      }
      if(has(g,'survival29')&&active(g,r.stump)&&dist(p,r.stump)<17){
        spark(g,r.stump);r.stump=null;p.invul=Math.max(p.invul,.30);return true;
      }
    }
    return kind==='hazard'&&has(g,'survival11')&&active(g,r.glide);
  }
  function mitigate(g,kind,source,loss){
    if(loss<=0)return 0;
    const s=state(g);
    if(has(g,'survival25')&&['contact','hazard','projectile'].includes(kind)){
      if(active(g,s.memory)&&s.memory.kind===kind){s.memory=null;loss=Math.max(0,loss-.25);spark(g,g.player,'#d6b9f3')}
      else s.memory={kind,until:g.clock+value(g,'survival25')};
    }
    if(loss>0&&has(g,'survival26')&&ready(g,s,'fare')){
      const debtor=closest(g.enemies,g.player,ordinary,value(g,'survival26'));
      if(debtor){use(g,s,'fare',9);loss=Math.max(0,loss-.5);g.damage(debtor,g.attackPower*.5,false);spark(g,debtor,'#edda9e')}
    }
    return Expansion.mitigate(g,kind,source,loss);
  }
  function afterLoss(g,kind,loss,wound){
    Expansion.afterLoss(g);
    const s=state(g);
    if(wound?.stone&&wound.room===g.room){
      s.arena.stone={...wound.stone,until:g.clock+value(g,'survival19'),amount:Math.min(loss,.5)};
    }
    markPetal(g,s,kind);
  }
  function markPetal(g,s,kind){
    if(has(g,'survival22')&&['contact','projectile','hazard'].includes(kind)){
      if(s.petalFloor!==g.floor){s.petalFloor=g.floor;s.petals=new Set()}
      if(s.petals.size<3){s.petals.add(kind);if(s.petals.size===3)heal(g,value(g,'survival22'))}
    }
  }
  function afterHurt(g,kind,source,loss,wound){
    if(!(loss>0))return;
    Expansion.afterImpact(g);
    if(!wound)Expansion.afterLoss(g);
    const s=state(g),r=s.arena,p=g.player,hit={x:p.x,y:p.y};
    if(has(g,'survival07')&&ready(g,s,'roar')){
      let moved=false;
      for(const e of g.enemies){if(!ordinary(e)||dist(hit,e)>value(g,'survival07'))continue;
        const dx=e.x-hit.x,dy=e.y-hit.y,n=Math.hypot(dx,dy)||1;
        // Small steps keep a knockback from jumping thin walls.
        for(let i=0;i<5;i++)g.move(e,dx/n*4.6,dy/n*4.6,e.r);
        moved=true;
      }
      if(moved){use(g,s,'roar',7);spark(g,hit,'#edd694')}
    }
    if(has(g,'survival13')&&ready(g,s,'frost')){
      if(has(g,'survival24')){
        const rays=collisionForecast(g,source);
        for(const {b,t} of rays){b.frostDeadline=g.clock+t+.06;spark(g,b,'#b9e6ff')}
        if(rays.length)use(g,s,'frost',8);
      }else{
        const bolts=g.hostile.filter(b=>b!==source&&b.life>0&&dist(b,hit)<=55).sort((a,b)=>dist(a,hit)-dist(b,hit)).slice(0,4);
        if(bolts.length){for(const b of bolts){b.survivalFrozen=g.clock+value(g,'survival13');spark(g,b,'#b9e6ff')}use(g,s,'frost',8)}
      }
    }
    if(has(g,'survival14')&&kind==='contact'&&ordinary(source)&&ready(g,s,'letter')){
      r.signature={enemy:source,until:g.clock+value(g,'survival14')};use(g,s,'letter',9);
    }
    if(has(g,'survival18')&&ready(g,s,'thread')){
      r.thread={points:[hit],length:0,until:g.clock+3};use(g,s,'thread',9);
    }
    if(has(g,'survival19')&&!has(g,'survival02')&&ready(g,s,'stone')){
      const f=facing(p);
      for(const [dx,dy] of [[-f.y,f.x],[f.y,-f.x],[-f.x,-f.y],[f.x,f.y]]){
        const pos=clampSpot(hit.x+dx*26,hit.y+dy*26);
        if(dist(hit,pos)>15&&free(g,pos)&&(!g.clearPath||g.clearPath(hit,pos,4))){
          if(wound)wound.stone=pos;else r.stone={...pos,until:g.clock+value(g,'survival19'),amount:Math.min(loss,.5)};
          use(g,s,'stone',10);break;
        }
      }
    }
    if(!wound)markPetal(g,s,kind);
    if(has(g,'survival02')&&active(g,r.anchor)&&dist(hit,r.anchor)>=24&&free(g,r.anchor)){
      if(has(g,'survival19')){
        if(!ready(g,s,'stone'))return;
        if(wound)wound.stone=hit;else r.stone={...hit,until:g.clock+value(g,'survival19'),amount:Math.min(loss,.5)};
        use(g,s,'stone',10);
      }
      p.x=r.anchor.x;p.y=r.anchor.y;r.anchor=null;spark(g,p,'#d8c4ed');
    }
  }
  function rescue(g){
    if(!has(g,'survival15')||g.player.hp>0)return false;
    const s=state(g);if(s.revived)return false;
    s.revived=true;g.player.hp=Math.min(1,g.player.max);g.player.invul=Math.max(g.player.invul,value(g,'survival15'));
    spark(g,g.player,'#ffe5a4');g.event?.('heal');return true;
  }
  function bankHeart(g,drop){
    if(!has(g,'survival09')||drop.kind!=='heart'||g.player.hp<g.player.max)return false;
    const s=state(g);if(s.banked)return false;
    s.banked=true;spark(g,drop,'#f1bfd5');return true;
  }
  function killed(g,e){
    Expansion.killed(g,e);
    if(e.type!=='mob')return;
    const s=state(g),r=s.arena;
    if(has(g,'survival14')&&active(g,r.signature)&&r.signature.enemy===e){r.signature=null;heal(g,.5)}
    if(has(g,'survival20')&&!g.room.survivalBloomPicked){
      const plot=g.room.survivalPlot;
      if(!plot)g.room.survivalPlot={x:e.x,y:e.y,count:1};
      else if(plot.count<3&&dist(e,plot)<=value(g,'survival20'))plot.count++;
    }
    if(has(g,'survival23')&&ready(g,s,'soot')){
      r.smoke={x:e.x,y:e.y,until:g.clock+value(g,'survival23')};use(g,s,'soot',9);
    }
  }
  function broken(g,x,y){
    Expansion.broken(g,x,y);
    if(!has(g,'survival29'))return;
    const s=state(g);
    if(ready(g,s,'stump')){s.arena.stump={x,y,until:g.clock+value(g,'survival29')};use(g,s,'stump',8)}
  }
  function projectile(g,b,dt){
    if(b.life<=0)return true;
    const s=state(g),r=s.arena,p=g.player;
    if(b.survivalFrozen>g.clock)return true;
    if(b.frostDeadline>=g.clock){
      const next={x:b.x+b.vx*dt,y:b.y+b.vy*dt};
      if(segmentDistance(p,b,next)<=18){
        delete b.frostDeadline;b.survivalFrozen=g.clock+value(g,'survival13');spark(g,b,'#b9e6ff');return true;
      }
    }
    if(active(g,r.inlet)&&g.hazards.includes(r.inlet.hazard)){
      const h=r.inlet.hazard;
      if(dist(h,b)<=value(g,'survival48')&&(b.rail||g.clearPath(b,h,1))){
        g.hazards.splice(g.hazards.indexOf(h),1);b.life=0;r.inlet=null;spark(g,b);spark(g,h);return true;
      }
    }
    if(Expansion.projectile(g,b,dt))return true;
    const lure=has(g,'survival05')?(active(g,r.shutter)&&r.shutter.lure):r.moth;
    if(has(g,'survival16')&&active(g,lure)&&dist(b,lure)<58){
      const heading=Math.atan2(b.vy,b.vx),target=Math.atan2(lure.y-b.y,lure.x-b.x);
      const difference=Math.atan2(Math.sin(target-heading),Math.cos(target-heading));
      const speed=Math.hypot(b.vx,b.vy),angle=heading+clamped(difference,-1.65*dt,1.65*dt);
      b.vx=Math.cos(angle)*speed;b.vy=Math.sin(angle)*speed;
    }
    const next={x:b.x+b.vx*dt,y:b.y+b.vy*dt};
    if(has(g,'survival01')&&ready(g,s,'orbit')&&segmentDistance(orbit(g),b,next)<5.6){
      b.life=0;use(g,s,'orbit',value(g,'survival01'));spark(g,b);return true;
    }
    if(has(g,'survival05')&&active(g,r.shutter)){
      const panel=r.shutter;
      // Hostile travel is clamped by the simulation step. Check both ends and the midpoint.
      if(Math.min(segmentDistance(b,panel.a,panel.b),segmentDistance(next,panel.a,panel.b),
        segmentDistance({x:(b.x+next.x)/2,y:(b.y+next.y)/2},panel.a,panel.b))<4){
        b.life=0;if(--panel.charges===0)r.shutter=null;spark(g,b);return true;
      }
    }
    if(has(g,'survival10')&&!has(g,'survival30')&&b.forkAfter>0&&dist(p,b)<value(g,'survival10')&&ready(g,s,'seal')){
      b.forkAfter=0;use(g,s,'seal',3);spark(g,b,'#ddd9ae');
    }
    if(has(g,'survival11')){
      const distance=dist(p,b);
      if(distance<=16&&distance>=8)r.grazes.set(b,true);
      else if(distance>16&&r.grazes.has(b)){
        r.grazes.delete(b);
        if(!b.survivalGrazed&&ready(g,s,'glide')){
          b.survivalGrazed=true;r.glide={until:g.clock+value(g,'survival11')};use(g,s,'glide',5);spark(g,p,'#e3eefb');
        }
      }
    }
    if(has(g,'survival17')&&dist(b,p)<59&&ready(g,s,'twins')){
      const speed=Math.hypot(b.vx,b.vy);
      for(const other of g.hostile){
        if(other===b||other.life<=0||other.survivalFrozen>g.clock||dist(other,p)>=59)continue;
        const otherSpeed=Math.hypot(other.vx,other.vy);
        if(!speed||!otherSpeed||(b.vx*other.vx+b.vy*other.vy)/(speed*otherSpeed)>.35)continue;
        const dx=b.x-other.x,dy=b.y-other.y,vx=b.vx-other.vx,vy=b.vy-other.vy;
        const closing=dx*vx+dy*vy;if(closing>=0)continue;
        const time=clamped(-closing/(vx*vx+vy*vy),0,dt);
        if(Math.hypot(dx+vx*time,dy+vy*time)<7){
          other.life=b.life=0;use(g,s,'twins',value(g,'survival17'));spark(g,b,'#dfc6f8');return true;
        }
      }
    }
    return false;
  }
  function collisionForecast(g,spent){
    const rays=[],p=g.player;
    for(const b of g.hostile){
      if(b===spent||b.life<=0||b.curve||b.forkAfter>0||b.survivalFrozen>g.clock)continue;
      const speed2=b.vx*b.vx+b.vy*b.vy;if(!speed2)continue;
      const t=((p.x-b.x)*b.vx+(p.y-b.y)*b.vy)/speed2;
      if(t<=0)continue;
      const closestPoint={x:b.x+b.vx*t,y:b.y+b.vy*t},miss=dist(closestPoint,p);
      const radius=4+(b.radius??3.5);
      if(miss>=radius)continue;
      const contact=Math.max(0,t-Math.sqrt((radius*radius-miss*miss)/speed2));
      if(contact>value(g,'survival24')||contact>=b.life)continue;
      const end={x:b.x+b.vx*contact,y:b.y+b.vy*contact};
      if(b.rail||!g.clearPath||g.clearPath(b,end,b.radius??2))rays.push({b,end,t:contact});
    }
    return rays.sort((a,b)=>a.t-b.t).slice(0,2);
  }
  function holdEnemy(g,pin){
    const e=pin.enemy;
    if(!active(g,pin)||!ordinary(e))return;
    e.x=pin.x;e.y=pin.y;e.charge=0;e.slide=0;
    // The enemy movement pass runs immediately after survival relics.
    e.route={x:0,y:0,time:g.clock+.04};
  }
  function constrainLink(g){
    const link=g.survivalState?.arena.link;
    if(!active(g,link)||!ordinary(link.a)||!ordinary(link.b))return;
    const {a,b}=link,n=dist(a,b);
    if(n>link.length+1e-6){
      const count=Math.ceil((n-link.length)/6);
      const step=(n-link.length)/(2*count*n),dx=(b.x-a.x)*step,dy=(b.y-a.y)*step;
      for(let i=0;i<count;i++){g.move(a,dx,dy,a.r);g.move(b,-dx,-dy,b.r)}
      if(dist(a,b)>link.length+1e-6){
        Object.assign(a,link.lastA);Object.assign(b,link.lastB);
        return;
      }
    }
    link.lastA.x=a.x;link.lastA.y=a.y;link.lastB.x=b.x;link.lastB.y=b.y;
  }
  function tick(g,dt){
    Expansion.tick(g,dt);
    const s=state(g),r=s.arena,p=g.player,now=g.clock;
    if(has(g,'survival03')&&p.moving){
      const f=facing(p);
      if(r.heading&&f.x*r.heading.x+f.y*r.heading.y<=Math.cos(65*Math.PI/180))r.parry={...f,until:now+value(g,'survival03')};
      r.heading=f;
    }else r.heading=null;
    if(has(g,'survival08')&&ready(g,s,'axle')){
      const charger=closest(g.enemies,p,e=>ordinary(e)&&e.charge>0,value(g,'survival08'));
      if(charger&&(!has(g,'survival45')||(g.survivalExtra?.until?.[45]??-Infinity)<=now)){
        charger.charge=0;charger.fire=Math.max(charger.fire,.6);
        if(has(g,'survival45'))r.axlePin={enemy:charger,x:charger.x,y:charger.y,until:now+value(g,'survival45')};
        use(g,s,'axle',8);spark(g,charger);
      }
    }
    if(active(g,r.axlePin)&&ordinary(r.axlePin.enemy)){
      holdEnemy(g,r.axlePin);r.axlePin.enemy.wind=0;r.axlePin.enemy.fire=Math.max(r.axlePin.enemy.fire,.18);
    }
    if(has(g,'survival09')&&!has(g,'survival31')&&s.banked&&p.hp<=p.max/2&&live(g)){
      s.banked=false;heal(g,value(g,'survival09'));
    }
    if(has(g,'survival12')&&ready(g,s,'owl')){
      for(const e of g.enemies){
        if(!ordinary(e)||!Expansion.aimed.has(e.action)||!(e.wind>0)){r.aimSeen.delete(e);continue}
        if(g.reaches(e))r.aimSeen.add(e);
        else if(r.aimSeen.has(e)){
          e.wind=0;e.fire=Math.max(e.fire,.7);r.aimSeen.delete(e);use(g,s,'owl',value(g,'survival12'));spark(g,e);break;
        }
      }
    }
    if(has(g,'survival18')){
      const line=r.thread;
      if(active(g,line)){
        const points=line.points,last=points.at(-1),remaining=32-line.length;
        if(remaining>0){
          const distance=dist(last,p),step=Math.min(distance,remaining);
          if(step>1e-6){
            const end={x:last.x+(p.x-last.x)*step/distance,y:last.y+(p.y-last.y)*step/distance};
            const prev=points.at(-2);
            if(prev&&segmentDistance(last,prev,end)<1e-6)points.pop();
            points.push(end);line.length+=step;
          }
        }
        if(line.length>0){
          const snared=g.enemies.find(e=>ordinary(e)&&points.some((b,i)=>i>0&&segmentDistance(e,points[i-1],b)<=e.r+2));
          if(snared){r.pinned={enemy:snared,x:snared.x,y:snared.y,until:now+value(g,'survival18')};r.thread=null;spark(g,snared)}
        }
      }
      if(r.pinned)holdEnemy(g,r.pinned);
    }
    if(has(g,'survival19')&&active(g,r.stone)&&dist(p,r.stone)<10&&p.hp<p.max){
      heal(g,r.stone.amount);r.stone=null;
    }
    if(has(g,'survival20')){
      const plot=g.room.survivalPlot;
      if(plot?.count===3&&!g.room.survivalBloomPicked&&dist(p,plot)<15&&p.hp<p.max){
        g.room.survivalBloomPicked=true;heal(g,.5);
      }
    }
    if(has(g,'survival21')){
      if(ready(g,s,'knot')){
        const near=g.enemies.filter(e=>ordinary(e)&&dist(e,p)<=39);
        for(let i=0;i<near.length&&!active(g,r.link);i++){
          const a=near[i],ad=dist(a,p);
          const b=near.slice(i+1).find(b=>((a.x-p.x)*(b.x-p.x)+(a.y-p.y)*(b.y-p.y))<-.65*ad*dist(b,p));
          if(b){
            r.link={a,b,length:dist(a,b),until:now+value(g,'survival21'),lastA:{x:a.x,y:a.y},lastB:{x:b.x,y:b.y}};
            use(g,s,'knot',8);
          }
        }
      }
      constrainLink(g);
    }
    if(has(g,'survival23')&&active(g,r.smoke)&&dist(r.smoke,p)<=20){
      for(const e of g.enemies)if(ordinary(e)&&!(e.wind>0||e.charge>0))e.fire=Math.max(e.fire,dt+.12);
    }
    if(has(g,'survival24'))r.rays=collisionForecast(g);
    if(has(g,'survival27')){
      for(const h of g.hazards){
        if(h.live<=0||!(h.wait>0)||r.spotted.has(h)||!inRangeOfMark(g,h,p,48))continue;
        r.spotted.add(h);
        if(ready(g,s,'beacon')){h.wait+=value(g,'survival27');use(g,s,'beacon',4);spark(g,h,'#eddfad')}
      }
    }
    if(has(g,'survival28')&&(g.room.survivalLastVolley||0)<value(g,'survival28')){
      const living=g.enemies.filter(e=>e.hp>0);
      if(living.length===1&&ordinary(living[0])){
        const e=living[0];
        // repeat counts unsent rounds after the initial release in the same volley.
        if(e.repeat>0||e.aftershot){e.repeat=0;e.aftershot=null;g.room.survivalLastVolley=Number(g.room.survivalLastVolley||0)+1;spark(g,e,'#e6deb5')}
      }
    }
  }
  function draw(c,g){
    if(!g.survivalState||!g.room)return;
    Expansion.draw(c,g);
    const s=state(g),r=s.arena;
    const dot=(p,size,color)=>{c.fillStyle=color;c.fillRect(Math.round(p.x-size/2),Math.round(p.y-size/2),size,size)};
    const line=(a,b,color)=>{c.strokeStyle=color;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()};
    const circle=(p,rad,color)=>{c.strokeStyle=color;c.beginPath();c.arc(p.x,p.y,rad,0,2*Math.PI);c.stroke()};
    c.save();c.lineWidth=1;
    if(has(g,'survival01')&&ready(g,s,'orbit')){const tip=orbit(g);dot(tip,5,'#6e888f');dot(tip,3,'#b8e8db')}
    if(active(g,r.anchor))circle(r.anchor,5,'#ddc6ed');
    if(active(g,r.shutter)){c.lineWidth=3;line(r.shutter.a,r.shutter.b,'#aba995');c.lineWidth=1;line(r.shutter.a,r.shutter.b,'#f2e3b7')}
    const lure=has(g,'survival05')?(active(g,r.shutter)&&r.shutter.lure):r.moth;
    if(active(g,lure)){const m=lure;dot({x:m.x-3,y:m.y-1},3,'#e2bd77');dot({x:m.x+3,y:m.y-1},3,'#e2bd77');dot(m,2,'#f6e3b0')}
    if(active(g,r.inlet)&&g.hazards.includes(r.inlet.hazard)){
      const h=r.inlet.hazard;circle(h,7,'#a1d7d6');
      for(const n of [-3,0,3])line({x:h.x+n,y:h.y-3},{x:h.x+n,y:h.y+3},'#a1d7d6');
    }
    if(active(g,r.axlePin)&&ordinary(r.axlePin.enemy)){
      const e=r.axlePin.enemy;line({x:e.x-5,y:e.y+3},{x:e.x+5,y:e.y+3},'#d3bc99');dot({x:e.x,y:e.y+3},3,'#e9d9b4');
    }
    if(has(g,'survival13'))for(const b of g.hostile){
      if(b.life>0&&(b.survivalFrozen>g.clock||b.frostDeadline>=g.clock))circle(b,b.survivalFrozen>g.clock?5:7,'#b9e6ff');
    }
    if(active(g,r.thread)){
      const points=r.thread.points;
      for(let i=1;i<points.length;i++)line(points[i-1],points[i],'#e6d8da');
    }
    if(active(g,r.pinned)&&ordinary(r.pinned.enemy))circle(r.pinned.enemy,r.pinned.enemy.r,'#e6d8da');
    if(active(g,r.link)&&ordinary(r.link.a)&&ordinary(r.link.b))line(r.link.a,r.link.b,'#9eb8b1');
    if(active(g,r.signature)&&ordinary(r.signature.enemy))dot({x:r.signature.enemy.x+7,y:r.signature.enemy.y-4},3,'#d38c93');
    if(active(g,r.stone)){dot(r.stone,6,'#80536a');dot(r.stone,3,'#e6b1c4')}
    const plot=g.room.survivalPlot;
    if(plot&&!g.room.survivalBloomPicked){dot(plot,5,'#769174');if(plot.count===3)dot({x:plot.x,y:plot.y-3},4,'#f1d9bb')}
    if(active(g,r.smoke)){c.fillStyle='rgba(73,73,90,.22)';c.beginPath();c.arc(r.smoke.x,r.smoke.y,20,0,2*Math.PI);c.fill()}
    if(active(g,r.stump)){circle(r.stump,15,'#93b99b');dot(r.stump,5,'#82a787')}
    if(active(g,r.glide))circle(g.player,9,'#d9ecf4');
    if(r.rays.length){c.setLineDash([2,5]);for(const ray of r.rays)if(ray.b.life>0)line(ray.b,ray.end,'rgba(225,228,210,.7)')}
    c.restore();
  }
  return {relics,pairs:Expansion.pairs,tick,constrainLink,projectile,block,mitigate,afterHurt,afterLoss,rescue,ability,bankHeart,killed,broken,draw};
})();
if(typeof module!=='undefined')module.exports=ThornSurvival;
