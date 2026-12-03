'use strict';
const ThornSurvivalExpansion=(()=>{
  const Temper=typeof module==='undefined'?ThornSurvivalTempering:require('./survival-tempering.js');
  const rows=[
    ['곱슬탄 빗','반경 44px 안으로 들어온 휘어지는 적탄 하나를 빗어, 그 순간부터 곧게 날아가게 합니다. 재사용 3초.'],
    ['압박 붕대','피해를 받은 뒤 4초 안에 0.9초 동안 한자리에 서 있으면 붕대를 감아 체력 ¼칸을 회복합니다. 재사용 9초.'],
    ['납유리 퍼티','반경 94px 안에서 관통탄이 장애물에 들어가면 그 틈을 메워 탄을 막습니다. 재사용 5초.'],
    ['쇠징 박힌 뒷굽','달리는 도중 등 뒤에서 일반 적에게 부딪히면 뒷굽으로 밀고 최대 18px 앞으로 뛰며 피해를 ½칸 줄입니다. 재사용 7초.'],
    ['조율사의 소리굽쇠','일반 적 둘이 0.18초 이내의 간격으로 사격하려 하면 늦은 쪽을 0.5초 미뤄 탄막 사이에 틈을 냅니다. 재사용 7초.'],
    ['들것 손잡이','전투 중 체력이 한 칸 이하로 떨어지면, 시야 안에 있는 가장 가까운 일반 하트를 발밑으로 끌어옵니다. 층마다 한 번.'],
    ['청동 배수구','발동한 원형 가시밭 둘이 겹친 곳에 서면 발밑으로 가시를 흘려보냅니다. 겹친 부분에서 0.55초간 지면 피해를 막습니다. 재사용 7초.'],
    ['연막 꼬리표','장애물을 부수면 직사를 준비하던 가까운 일반 적 하나가 파편을 생존자로 착각해 그쪽으로 겨눕니다. 재사용 6초.'],
    ['회진용 방명록','미니보스·중간보스·수문장과의 전투를 체력 손실 없이 마치면 방명록에 도장을 찍고 체력 ¾칸을 회복합니다. 방마다 한 번.'],
    ['누빈 안감','체력이 1½칸 이하일 때 피격되면 주머니 속 2코인이 안감에서 충격을 받아 피해를 ¾칸 줄입니다. 층마다 한 번.'],
    ['수녀의 깃부채','공구를 휘두르는 동안 정면의 다가오는 적탄 하나를 부채질해 옆으로 흘립니다. 공격 판정은 원래 적탄 그대로입니다. 재사용 3초.'],
    ['깨진 나침반 바늘','반경 68px 안에 적이 셋 이상 모이면 몸 아래의 바늘이 퇴로를 가리킵니다. 가까운 적·탄·가시와 장애물을 살펴 지금 걸을 수 있는 여덟 방향을 비교합니다.'],
    ['흰 분필','가까이서 솟을 원형 가시밭 하나에 안전한 60도 틈을 그립니다. 표시된 쪽 가장자리에 서면 그 가시에 찔리지 않습니다. 재사용 5초.'],
    ['빨간 고무공','다가오는 반사탄과 반경 40px 안에서 탄성을 맞바꿉니다. 탄은 되튀어 온 길로 돌아가고 남은 반사 횟수를 잃습니다. 재사용 5초.'],
    ['낚시꾼의 뜰채','반경 64px 안에서 직선탄 세 발이 한데 뭉치면 뜰채로 걷어 한 발로 모읍니다. 가운데 탄만 원래 방향으로 나아갑니다. 재사용 6초.'],
    ['이빨 빠진 쐐기','일반 적이 돌진하다 장애물에 막히면 쐐기가 발밑에 끼어 0.8초 동안 그 자리에 걸립니다. 반경 85px, 재사용 6초.'],
    ['쌍둥이 호루라기','일반 적을 쓰러뜨리면 85px 안의 같은 종류 한 마리가 호각에 놀라 0.75초 동안 도망칩니다. 재사용 7초.'],
    ['식은 찻잔','전투 중 찻잔을 12초 동안 식힙니다. 피해를 받으면 다시 식혀야 합니다. 체력이 반 이하일 때 다 식은 차를 마셔 체력 ¼칸을 회복합니다. 방마다 한 잔.'],
    ['함석 빗물받이','반경 72px 안에서 적탄이 솟아 있는 원형 가시밭을 지나면 탄을 가시 뿌리로 흘려 보내 둘을 함께 없앱니다. 재사용 7초.'],
    ['매듭진 구명줄','능력을 쓰면 38px 안의 일반 적 하나에 2초간 줄을 겁니다. 그 적과 65px 이상 거리를 벌리면 줄이 팽팽해져 준비 중인 공격을 끊고 0.8초간 새 공격을 늦춥니다. 재사용 7초.']
  ];
  const ids=Array.from({length:50},(_,n)=>'survival'+String(n).padStart(2,'0'));
  const key=n=>ids[n];
  const value=(g,n)=>Temper.value(g,key(n));
  const relics=Object.fromEntries(rows.map(([name,description],i)=>{
    const id=key(i+30);return [id,{name,description,category:'survival',art:id,limit:1}];
  }));
  const pair=(a,b,name,description)=>({a:key(a),b:key(b),name,description});
  const pairs=[
    pair(10,30,'외가닥 깃살','반경 45px 안에 든 분열탄이나 곡선탄을 한 가닥으로 빗습니다. 갈라짐과 휘어짐이 풀리고 가까운 옆 방향으로 꺾인 뒤 직선으로 날아갑니다. 재사용 4초.'),
    pair(9,31,'응급 압박대','체력이 가득할 때 보관한 하트가 붕대의 약솜이 됩니다. 피격 뒤 4초 안에 0.7초 동안 한자리에 서면 약솜을 한 번 써서 체력 ¾칸을 회복합니다.'),
    pair(2,19,'석류석 귀환매듭','능력을 쓴 자리에 3초간 매듭을 둡니다. 24px 이상 떨어져 피격되면 매듭으로 돌아가며 맞은 자리에 석류석을 놓습니다. 2.4초 안에 되찾으면 그때 잃은 체력을 최대 반 칸 회복합니다. 재사용 10초.'),
    pair(4,48,'역류 방지 수문','능력을 쓰면 42px 안의 원형 가시밭 하나를 2초간 가라앉힙니다. 그동안 가시밭에서 72px 안에 들어온 첫 적탄을 배수관으로 빨아들여 탄과 가시밭을 함께 없앱니다. 재사용 7초.'),
    pair(5,16,'나방 유인등','능력을 쓰면 앞쪽 덧문에 나방 허물을 겁니다. 2초 동안 58px 안의 적탄이 덧문 한가운데로 휘어집니다. 덧문은 두 발을 막거나 2.5초 뒤 닫힙니다. 재사용 8초.'),
    pair(8,45,'차축 잠금쇠','돌진 중인 일반 적이 33px 안에 들어오면 차축에 쐐기를 끼웁니다. 돌진이 끊기고 그 자리에 0.8초간 고정됩니다. 재사용 8초.'),
    pair(13,24,'서리 추적등','피격 순간 0.8초 안에 몸에 닿을 직선 적탄을 최대 두 발 비춥니다. 표시된 탄이 몸에서 18px 안으로 다가오면 1.2초 동안 얼어붙습니다. 재사용 8초.'),
    pair(36,42,'분필로 그은 물길','가까운 원형 가시밭 둘의 테두리가 겹치면 두 교차점을 잇는 물길 하나를 그립니다. 표시된 선에서 두 가시밭의 피해를 모두 피합니다. 재사용 5초.')
  ];
  const has=(g,n)=>!!g.inventory[key(n)];
  const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const mob=e=>e.type==='mob'&&e.hp>0;
  const round=h=>h.shape!=='lane'&&h.r>0&&h.live>0;
  const erupt=h=>round(h)&&!(h.delay>0)&&h.wait<=0;
  const combat=g=>!g.room.clear&&g.enemies.some(e=>e.hp>0);
  const shooting=new Set(['jab','cross','fan','fork','recoil','rail','bank','burst','drift','pincer','spiral','ring']);
  const aimed=new Set(['jab','fan','fork','recoil','rail','bank','burst','drift','pincer']);
  const near=(items,p,keep,max)=>{
    let best=null,range=max;
    for(const e of items){if(keep(e)){const n=d(e,p);if(n<=range){best=e;range=n}}}
    return best;
  };
  function state(g){
    const s=g.survivalExtra??={until:{}};
    if(s.room!==g.room){s.room=g.room;s.visit={teaElapsed:0}}
    return s;
  }
  const ready=(g,s,id)=>(s.until[id]??-Infinity)<=g.clock;
  const spend=(g,s,id,seconds)=>{s.until[id]=g.clock+seconds};
  const sparkle=(g,p,ink='#c7e3db')=>g.burst(p.x,p.y,ink,3);
  function heal(g,n){
    if(g.player.hp>=g.player.max)return;
    g.player.hp=Math.min(g.player.max,g.player.hp+n);sparkle(g,g.player,'#efc1c9');g.event('heal');
  }
  const toward=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const incoming=(b,p)=>(b.vx*(p.x-b.x)+b.vy*(p.y-b.y))>0;
  function turn(b,a){const v=Math.hypot(b.vx,b.vy);b.vx=v*Math.cos(a);b.vy=v*Math.sin(a)}
  function deflect(b,p){
    const a=Math.atan2(b.vy,b.vx),dx=b.x-p.x,dy=b.y-p.y;
    const sign=(-Math.sin(a)*dx+Math.cos(a)*dy)>=0?1:-1;
    turn(b,a+sign*Math.PI*.5);
  }
  const inside=(p,b,r=0)=>p.x>=b.x-r&&p.x<=b.x+b.w+r&&p.y>=b.y-r&&p.y<=b.y+b.h+r;
  function chargeBlocked(g,e,start){
    if(d(e,start)>=.1)return false;
    const heading=e.dashAngle??e.angle;
    const probe={x:e.x+3*Math.cos(heading),y:e.y+3*Math.sin(heading)};
    return g.beds.some(b=>inside(probe,b,e.r));
  }
  function ability(g){
    if(!has(g,49)||!combat(g))return;
    const s=state(g);if(!ready(g,s,49))return;
    const e=near(g.enemies,g.player,e=>mob(e)&&g.clearPath(g.player,e,2),38);
    if(e){s.visit.line={e,expires:g.clock+value(g,49)};spend(g,s,49,7)}
  }
  function mitigate(g,kind,source,loss){
    if(loss<=0)return 0;
    const p=g.player,s=state(g);
    if(kind==='contact'&&has(g,33)&&source&&mob(source)&&p.moving&&ready(g,s,33)){
      const distance=d(p,source);
      if(distance>0&&((source.x-p.x)*p.dx+(source.y-p.y)*p.dy)/distance<-.60){
        for(let i=0;i<6;i++)g.move(p,p.dx*3,p.dy*3,6);
        loss=Math.max(0,loss-.5);spend(g,s,33,value(g,33));sparkle(g,p);
      }
    }
    if(loss>0&&has(g,39)&&p.hp<=value(g,39)&&g.coins>=2&&s.liningFloor!==g.floor){
      g.coins-=2;s.liningFloor=g.floor;loss=Math.max(0,loss-.75);sparkle(g,p,'#ead8ac');
    }
    return loss;
  }
  function afterImpact(g){
    if(has(g,47)){const v=state(g).visit;v.teaElapsed=0;v.teaStart=g.clock}
  }
  function afterLoss(g){
    const s=state(g),v=s.visit;
    if(has(g,31)&&ready(g,s,31)){
      const packed=has(g,9);
      if(!packed||g.survivalState?.banked){v.wrap={expires:g.clock+4,stood:0,x:g.player.x,y:g.player.y}}
    }
    g.room.survivalRoundWounded=true;
  }
  function killed(g,e){
    if(has(g,38)&&['mini','mid','boss'].includes(e.type)&&!g.room.survivalRoundWounded&&!g.room.survivalStamped){
      g.room.survivalStamped=true;heal(g,value(g,38));
    }
    if(!has(g,46)||e.type!=='mob')return;
    const s=state(g);if(!ready(g,s,46))return;
    const twin=near(g.enemies,e,other=>mob(other)&&other!==e&&other.profile?.index===e.profile?.index&&g.clearPath(e,other,2),85);
    if(twin){s.visit.flee={e:twin,x:e.x,y:e.y,expires:g.clock+value(g,46)};twin.charge=0;twin.slide=0;twin.repeat=0;twin.aftershot=null;twin.wind=0;spend(g,s,46,7);sparkle(g,twin)}
  }
  function broken(g,x,y){
    if(!has(g,37))return;
    const s=state(g);if(!ready(g,s,37))return;
    const p={x,y};
    const e=near(g.enemies,p,e=>mob(e)&&e.wind>0&&aimed.has(e.action)&&d(e,p)>9&&g.clearPath(e,p,2),96);
    if(e){e.target=p;e.angle=toward(e,p);spend(g,s,37,value(g,37));sparkle(g,p,'#d6c9bd')}
  }
  function projectile(g,b,dt){
    const s=state(g),p=g.player,gap=d(b,p);
    if(has(g,30)&&has(g,10)){
      if((b.curve||b.forkAfter>0)&&gap<=value(g,10)&&ready(g,s,30)){
        b.curve=0;b.forkAfter=0;deflect(b,p);spend(g,s,30,value(g,30));sparkle(g,b);
      }
    }else if(has(g,30)&&b.curve&&gap<=44&&ready(g,s,30)){
      b.curve=0;spend(g,s,30,value(g,30));sparkle(g,b);
    }
    if(has(g,32)&&b.rail&&gap<value(g,32)&&ready(g,s,32)){
      const next={x:b.x+b.vx*dt,y:b.y+b.vy*dt};
      if(g.beds.some(prop=>inside(next,prop,1))){b.life=0;spend(g,s,32,5);sparkle(g,next);return true}
    }
    if(has(g,40)&&p.toolTime>0&&gap<31&&gap>0&&incoming(b,p)&&ready(g,s,40)){
      const dot=(Math.cos(p.toolAngle)*(b.x-p.x)+Math.sin(p.toolAngle)*(b.y-p.y))/gap;
      if(dot>.42){deflect(b,p);spend(g,s,40,value(g,40));sparkle(g,b)}
    }
    if(has(g,43)&&b.bounces>0&&gap<=value(g,43)&&incoming(b,p)&&ready(g,s,43)){
      b.vx=-b.vx;b.vy=-b.vy;b.bounces=0;spend(g,s,43,5);sparkle(g,b,'#edb4bf');
    }
    if(has(g,48)&&!has(g,4)&&gap<=value(g,48)&&ready(g,s,48)){
      const h=near(g.hazards,b,h=>erupt(h)&&d(h,b)<=h.r,Infinity);
      if(h){h.live=0;g.hazards.splice(g.hazards.indexOf(h),1);b.life=0;spend(g,s,48,7);sparkle(g,b);return true}
    }
    return false;
  }
  function chord(a,b){
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(len>=a.r+b.r||len<=Math.abs(a.r-b.r)||len<1)return null;
    const along=(a.r*a.r-b.r*b.r+len*len)/(2*len);
    const span=Math.sqrt(Math.max(0,a.r*a.r-along*along));if(span<3)return null;
    const x=a.x+dx/len*along,y=a.y+dy/len*along;
    return {a,b,x,y,ux:-dy/len,uy:dx/len,span};
  }
  function block(g,kind,h){
    if(kind!=='hazard'||!h||!round(h))return false;
    const s=state(g),v=s.visit,p=g.player;
    if(has(g,36)&&has(g,42)){
      const lane=v.chalkGutter;
      if(!lane||(h!==lane.a&&h!==lane.b)||!g.hazards.includes(lane.a)||!g.hazards.includes(lane.b))return false;
      const dx=p.x-lane.x,dy=p.y-lane.y;
      return Math.abs(dx*lane.uy-dy*lane.ux)<=value(g,42)/2&&Math.abs(dx*lane.ux+dy*lane.uy)<=lane.span+1;
    }
    if(has(g,42)&&v.chalk?.h===h){
      const dist=d(p,h),a=v.chalk.angle;
      if(dist>=h.r*.4&&((p.x-h.x)*Math.cos(a)+(p.y-h.y)*Math.sin(a))/dist>=Math.cos(value(g,42)*Math.PI/360))return true;
    }
    if(has(g,36)&&erupt(h)&&g.hazards.some(other=>other!==h&&erupt(other)&&d(p,other)<=other.r+2)){
      if(v.drain>g.clock)return true;
      if(ready(g,s,36)){v.drain=g.clock+.55;spend(g,s,36,value(g,36));sparkle(g,p);return true}
    }
    return false;
  }
  function chalk(g,s){
    const v=s.visit,p=g.player,marks=g.hazards.filter(h=>round(h)&&d(p,h)<=90);
    if(has(g,36)){
      if(v.chalkGutter&&(!g.hazards.includes(v.chalkGutter.a)||!g.hazards.includes(v.chalkGutter.b)))v.chalkGutter=null;
      if(!v.chalkGutter&&ready(g,s,42)){
        for(let i=0;i<marks.length;i++)for(const other of marks.slice(i+1)){
          const lane=chord(marks[i],other);
          if(lane){v.chalkGutter=lane;spend(g,s,42,value(g,36));return}
        }
      }
    }else{
      if(v.chalk&&!g.hazards.includes(v.chalk.h))v.chalk=null;
      if(!v.chalk&&ready(g,s,42)){
        const h=near(marks,p,h=>h.wait>0,72);
        if(h){v.chalk={h,angle:toward(h,p)};spend(g,s,42,5)}
      }
    }
  }
  function forecast(g,s){
    const p=g.player,v=s.visit;
    if(g.clock<(v.guideAt||0))return;
    v.guideAt=g.clock+.12;v.exit=null;
    const foes=g.enemies.filter(e=>e.hp>0&&d(e,p)<value(g,41));if(foes.length<3)return;
    let best=-Infinity;
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,x=p.x+Math.cos(a)*32,y=p.y+Math.sin(a)*32,target={x,y};
      if(x<20||x>460||y<27||y>277||!g.clearPath(p,target,6))continue;
      const nearestEnemy=Math.min(...foes.map(e=>d(e,target)-e.r));
      const nearestBullet=g.hostile.reduce((min,b)=>b.life<=0?min:Math.min(min,d({x:b.x+b.vx*.2,y:b.y+b.vy*.2},target)),80);
      const unsafe=g.hazards.some(h=>h.live>0&&(h.delay||0)+Math.max(0,h.wait)<.55&&g.hazardTouches(h,target));
      const score=Math.min(nearestEnemy,nearestBullet)-(unsafe?80:0);
      if(score>best){best=score;v.exit=a}
    }
  }
  function tick(g,dt){
    const p=g.player,s=state(g),v=s.visit;
    if(has(g,31)&&v.wrap){
      const w=v.wrap,packed=has(g,9);
      if(w.expires<g.clock||p.hp>=p.max||(packed&&!g.survivalState?.banked))v.wrap=null;
      else{
        w.stood=d(w,p)>.01?0:w.stood+dt;w.x=p.x;w.y=p.y;
        if(w.stood>=value(g,31)-1e-8){
          if(packed)g.survivalState.banked=false;else spend(g,s,31,9);
          v.wrap=null;heal(g,packed?value(g,9):.25);
        }
      }
    }
    if(has(g,34)&&ready(g,s,34)){
      const chorus=g.enemies.filter(e=>mob(e)&&e.wind>0&&shooting.has(e.action)).sort((a,b)=>a.wind-b.wind);
      const late=chorus.find((e,i)=>i>0&&e.wind-chorus[i-1].wind<=.18);
      if(late){late.wind+=value(g,34);spend(g,s,34,7);sparkle(g,late)}
    }
    if(has(g,35)&&p.hp<=value(g,35)&&s.stretcherFloor!==g.floor&&combat(g)){
      const drop=near(g.room.drops,p,drop=>drop.kind==='heart'&&g.clearPath(p,drop,2),Infinity);
      if(drop){drop.x=p.x;drop.y=p.y;s.stretcherFloor=g.floor;sparkle(g,drop,'#efc4cc')}
    }
    if(has(g,41))forecast(g,s);
    if(has(g,42))chalk(g,s);
    if(has(g,44)&&ready(g,s,44)){
      const straight=g.hostile.filter(b=>b.life>0&&!b.curve&&!b.rail&&!b.forkAfter&&!b.bounces&&d(b,p)<=value(g,44));
      for(const center of straight){
        const group=straight.filter(b=>b!==center&&d(b,center)<13);
        if(group.length<2)continue;
        const trio=[center,group[0],group[1]];
        const middle={x:(center.x+group[0].x+group[1].x)/3,y:(center.y+group[0].y+group[1].y)/3};
        const keeper=near(trio,middle,()=>true,Infinity);
        for(const b of trio)if(b!==keeper)b.life=0;
        spend(g,s,44,6);sparkle(g,keeper);break;
      }
    }
    if(has(g,45)&&!has(g,8)){
      v.charging??=new Map();
      for(const [e,start] of v.charging){
        if(mob(e)&&e.charge>0)continue;
        v.charging.delete(e);
        if(mob(e)&&ready(g,s,45)&&d(p,e)<=85&&chargeBlocked(g,e,start)){
          v.wedge={e,x:e.x,y:e.y,expires:g.clock+value(g,45)};spend(g,s,45,6);sparkle(g,e);
        }
      }
      for(const e of g.enemies)if(mob(e)&&e.charge>0)v.charging.set(e,{x:e.x,y:e.y});
      const wedge=v.wedge;
      if(wedge&&wedge.expires>g.clock&&mob(wedge.e)){
        wedge.e.x=wedge.x;wedge.e.y=wedge.y;wedge.e.wind=0;wedge.e.fire=Math.max(wedge.e.fire,.18);
        // Keep the normal walking step at the trapped position until the wedge falls free.
        wedge.e.slide=0;wedge.e.route={x:0,y:0,time:g.clock+.04};
      }
    }
    const flee=v.flee;
    if(flee&&flee.expires>g.clock&&mob(flee.e)){
      const e=flee.e,a=toward(flee,e);e.fire=Math.max(e.fire,.2);
      e.route={x:Math.cos(a),y:Math.sin(a),time:g.clock+.04};
    }
    if(has(g,47)&&!g.room.survivalTeaTaken){
      if(combat(g)){
        v.teaStart??=Math.max(0,g.clock-dt);
        if(p.hp<=p.max*.5&&v.teaElapsed+g.clock-v.teaStart>=value(g,47)){
          g.room.survivalTeaTaken=true;heal(g,.25);
        }
      }else if(v.teaStart!=null){
        v.teaElapsed+=Math.max(0,g.clock-dt-v.teaStart);v.teaStart=null;
      }
    }
    if(v.line){
      const {e,expires}=v.line;
      if(!mob(e)||g.clock>=expires)v.line=null;
      else if(d(e,p)>=65){e.wind=0;e.fire=Math.max(e.fire,.8);v.line=null;sparkle(g,e)}
    }
  }
  function draw(c,g){
    if(!g.survivalExtra)return;
    const v=state(g).visit,p=g.player;c.save();c.lineWidth=1;
    const line=(x,y,tx,ty,color)=>{
      c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty);c.stroke();
    };
    const lane=v.chalkGutter;
    if(has(g,36)&&has(g,42)&&lane){
      c.setLineDash([3,2]);line(lane.x-lane.ux*lane.span,lane.y-lane.uy*lane.span,lane.x+lane.ux*lane.span,lane.y+lane.uy*lane.span,'#e7e8ce');c.setLineDash([]);
    }else if(v.chalk&&has(g,42)){
      const {h,angle}=v.chalk,half=value(g,42)*Math.PI/360;c.strokeStyle='#e7e8ce';c.beginPath();c.arc(h.x,h.y,h.r*.8,angle-half,angle+half);c.stroke();
    }
    if(v.exit!=null){
      const a=v.exit,x=p.x+Math.cos(a)*14,y=p.y+5+Math.sin(a)*10;
      line(p.x+Math.cos(a)*8,p.y+5+Math.sin(a)*5,x,y,'#b8d7e2');
      line(x,y,x-Math.cos(a+.7)*3,y-Math.sin(a+.7)*3,'#e7f1f7');
      line(x,y,x-Math.cos(a-.7)*3,y-Math.sin(a-.7)*3,'#e7f1f7');
    }
    if(v.line){const e=v.line.e;c.setLineDash([3,3]);line(p.x,p.y,e.x,e.y,'#d7c6a4')}
    c.restore();
  }
  return {relics,pairs,aimed,ability,mitigate,afterImpact,afterLoss,killed,broken,projectile,block,tick,draw};
})();
if(typeof module!=='undefined')module.exports=ThornSurvivalExpansion;
