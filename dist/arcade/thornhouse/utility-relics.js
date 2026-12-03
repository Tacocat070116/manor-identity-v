'use strict';
const ThornUtility=(()=>{
  const expansion=typeof module==='undefined'?ThornUtilityExpansion:require('./utility-expansion.js');
  const {value}=typeof module==='undefined'?ThornUtilityTempering:require('./utility-tempering.js');
  const rows=[
    [2,'금 간 감정경','현재 방에서 내용물이 든 가장 가까운 장애물의 방향과 숨은 물건을 읽습니다.'],
    [3,'석공의 감별경','돌 가까이에서 일시 정지하면 돌 하나를 해체할 수 있습니다. 층마다 한 번 사용합니다.'],
    [5,'저금통 렌즈','층마다 한 번 항아리에 4코인을 맡길 수 있습니다. 다음 층에 도착하면 원금과 이자 2코인을 받습니다.'],
    [6,'겹눈 진열경','항아리마다 한 번, 1코인으로 남아 있는 상품을 같은 분류의 다른 상품으로 교체합니다.'],
    [7,'까치의 단안경','클리어한 방을 떠나면 남겨둔 코인 하나를 다음 방 입구로 배달합니다. 각 방에서 한 번만 배달합니다.'],
    [8,'책갈피 색유리','클리어한 방에서 일시 정지해 이 방을 표시합니다. 지나온 문만 따라 표시한 방으로 돌아가는 첫 방향을 읽습니다.'],
    [9,'쌍날 포장칼','상자가 부서지면 85px 안의 가장 가까운 다른 상자 하나도 함께 뜯습니다. 연쇄로 뜯은 상자는 다시 번지지 않습니다.'],
    [12,'채집용 송곳','내용물이 든 장애물에 공구를 쓰면 물건만 꺼냅니다. 빈 장애물은 엄폐물로 남고 다음 공구질로 부술 수 있습니다.'],
    [13,'표본 접도','각 층에서 처음 처치한 일반 적 종류를 표본으로 남겨 그 종의 기본 경험치를 한 번 더 얻습니다. 층당 여섯 종까지 기록합니다.'],
    [14,'교정용 면도날','클리어한 방의 일시 정지 창에서 이미 찍은 특성 한 점을 회수해 다시 배분할 수 있습니다. 층마다 한 번 사용합니다.'],
    [15,'조각 다듬낫','유물 제작에 필요한 조각을 하나 줄입니다. 두 번 제작할 때마다 절약량이 하나씩 늘어나며 최대 네 조각을 절약합니다.'],
    [18,'파수꾼의 풍경','현재 전투에 증원이 남았는지, 현재 적 몇 기를 처치하면 도착하는지 알려줍니다.'],
    [19,'선발대 호각','증원이 남은 전투 중 일시 정지 창에서 호각을 불면 두 무리를 한꺼번에 상대합니다. 승리하면 위험 수당 2코인을 받습니다.'],
    [20,'재추첨 손종','층마다 한 번, 잡동사니·마법서·유물 중에서 보상 후보를 다시 뽑습니다. 새 후보가 부족하면 기존 후보로 남은 자리를 채웁니다.'],
    [21,'이슬 증류기','클리어한 방에서 남은 하트나 샘물 하나를 유물 조각 하나로 증류할 수 있습니다. 방마다 한 번 사용합니다.'],
    [22,'조각 부르는 차임','빈 공간에 공구를 쓰면 140px 안에 흩어진 유물 조각들이 발밑에 모입니다. 재사용 4초.'],
    [23,'합창단의 예약종','보상 후보 중 유물 하나를 예약한 뒤 다른 보상을 고르세요. 다음 선택 때도 획득할 수 있으면 예약한 유물이 다시 등장합니다.'],
    [24,'벽 두드리는 손종','서로 맞닿은 두 방을 모두 방문하고 클리어했다면 일시 정지 창에서 사이 벽에 지름길 문을 냅니다. 층마다 한 번 사용합니다.'],
    [25,'쥐꼬리 지렛대','가까운 상자를 바라보는 방향으로 26px 밀어 엄폐물이나 통로의 위치를 바꿀 수 있습니다. 일시 정지 창에서 사용합니다.'],
    [27,'행상인의 씨방','달빛 샘에서 일시 정지해 씨방을 심습니다. 전투 방 두 곳을 클리어하면 샘에 음식 하나와 팬던트 하나를 파는 항아리가 열립니다.'],
    [29,'사향 완두','전투 중 일시 정지해 발밑에 향씨를 놓습니다. 2.4초 동안 90px 안의 일반 적을 씨앗 쪽으로 끌어당깁니다. 방마다 한 번 사용합니다.'],
    [30,'울타리 솔방울','일시 정지 창에서 앞쪽 빈 바닥에 부술 수 있는 뿌리 엄폐물을 세웁니다. 방마다 한 번 심을 수 있습니다.'],
    [31,'발자국 엉겅퀴','걸어온 자리에 발자국을 기억합니다. 일시 정지 창에서 1.5초 전의 위치로 돌아갈 수 있습니다. 방마다 한 번 사용합니다.'],
    [32,'매듭 연밥','클리어한 막다른 방에서 일시 정지하면, 이미 지나온 길로 연결된 가장 가까운 갈림방으로 돌아갑니다.'],
    [33,'길잡이 댕기','다시 들어온 클리어 방 안에서는 걷는 속도가 30% 빨라집니다. 처음 여는 방에서는 평소 속도로 걷습니다.'],
    [34,'외상 비단띠','항아리에서 탐사 중 딱 한 번 4코인을 빌립니다. 이후 줍는 코인 다섯 개로 외상을 자동 상환합니다.'],
    [36,'온실 순찰대 견장','한 층의 미니보스와 중간보스를 모두 쓰러뜨리면 특성 한 점을 받습니다. 같은 층에서는 다시 받을 수 없습니다.']
  ];
  const id=n=>'utility'+String(n).padStart(2,'0');
  const relics=Object.fromEntries(rows.map(([art,name,description],i)=>[id(i+1),{name,description,art:'field'+String(art).padStart(2,'0'),limit:1,category:'utility'}]));
  const recipe=(a,b,name,description)=>({a:id(a),b:id(b),name,description});
  const pairs=[...expansion.pairs,
    recipe(1,8,'투시 채집침','빈 공간에 공구를 쓰면 감정경에 표시된 장애물 중 90px 안에서 가려지지 않은 것의 내용물을 꺼냅니다. 장애물은 그대로 남습니다.'),
    recipe(21,22,'향이 밴 울타리','전투 중 앞에 향씨가 든 뿌리 엄폐물을 심습니다. 향이 남아 있는 동안 90px 안의 일반 적이 뿌리로 끌려갑니다. 뿌리가 부서지면 향도 사라집니다. 방마다 한 번 심습니다.'),
    recipe(15,38,'휴대용 증류통','클리어한 방에서 가까운 하트나 샘물 하나를 통에 담습니다. 원하는 클리어 방으로 가져가 증류하면 발밑에 유물 조각을 놓습니다. 한 번에 한 통을 들고, 방마다 한 번 증류합니다.'),
    recipe(3,36,'잔돈 적금통','클리어한 방에서 2코인씩 적립하면 다음 층 입구에서 예금 한 번당 유물 조각 2개를 받습니다. 층마다 세 번 적립할 수 있습니다. 마지막 층에는 2코인으로 조각 하나를 바로 교환합니다.'),
    recipe(6,24,'책갈피 매듭','클리어한 방에 책갈피를 놓으면, 막다른 방에서 매듭을 풀어 그 방으로 바로 돌아갑니다. 두 방 사이에 직접 지나온 길이 이어져 있어야 합니다.')
  ];
  const names=['북쪽','동쪽','남쪽','서쪽'],steps=[[0,-1],[1,0],[0,1],[-1,0]];
  const talents={stride:'발놀림',focus:'집중',aim:'정밀 타격',breath:'호흡 조절',grip:'공구 숙련',gather:'손 뻗기'};
  const has=(g,n)=>!!g.inventory[id(n)];
  const state=g=>g.utilityState||(g.utilityState={});
  const log=(g,text)=>g.event('utility',{text});
  const mid=b=>({x:b.x+b.w/2,y:b.y+b.h/2});
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const nearest=(list,point,loc=x=>x)=>list.reduce((a,b)=>!a||dist(loc(b),point)<dist(loc(a),point)?b:a,null);
  const trinkets=typeof module==='undefined'?ThornTrinkets:require('./trinkets.js');
  const books=typeof module==='undefined'?ThornBooks:require('./spellbooks.js');
  const catalog=()=>typeof module==='undefined'?ThornGame.RELICS:require('./engine.js').RELICS;
  const market=()=>typeof module==='undefined'?ThornMarket:require('./market.js');
  const route=(g,find,depth=1)=>{
    const queue=[{room:g.room,directions:[]}],seen=new Set([g.room.id]);
    for(let i=0;i<queue.length;i++){
      const {room,directions}=queue[i];
      if(i&&find(room))return queue[i];
      for(const [d,idx] of Object.entries(room.doors)){
        const next=g.rooms[idx];
        if(!room.crossed[d]||!next?.visited||!next.clear||seen.has(idx))continue;
        seen.add(idx);queue.push({room:next,directions:directions.length<depth?[...directions,Number(d)]:directions});
      }
    }
    return null;
  };
  function canRestock(stock){
    const items=market().catalog;
    return Object.keys(items).some(k=>!stock.includes(k)&&stock.some(old=>items[old].kind===items[k].kind));
  }
  function stockReplace(g){
    const jar=g.room.jar,old=jar.stock,all=market().catalog;
    const unused=Object.keys(all).filter(k=>!old.includes(k));
    jar.stock=old.map(k=>{
      const choices=unused.filter(j=>all[k].kind===all[j].kind);
      if(!choices.length)return k;
      const next=choices[Math.floor(g.rng()*choices.length)];
      unused.splice(unused.indexOf(next),1);return next;
    });
  }
  function place(g,x,y,w,h,ignore=null){
    if(x-w/2<40||x+w/2>440||y-h/2<45||y+h/2>255)return false;
    const inside=(point,pad)=>Math.abs(point.x-x)<w/2+pad&&Math.abs(point.y-y)<h/2+pad;
    if(inside(g.player,7)||g.enemies.some(e=>e.hp>0&&inside(e,e.r+2))||g.room.drops.some(d=>inside(d,8)))return false;
    if((g.room.smith&&inside(g.room.smith,25))||(g.room.jar&&inside(g.room.jar,10))||(g.room.type==='boss'&&inside({x:240,y:150},18)))return false;
    return !g.beds.some(b=>b!==ignore&&Math.abs(mid(b).x-x)<(w+b.w)/2+3&&Math.abs(mid(b).y-y)<(h+b.h)/2+3);
  }
  function obstacle(g,kind,reach){
    const close=g.beds.filter(b=>b.kind===kind&&Math.hypot(g.player.x-Math.max(b.x,Math.min(b.x+b.w,g.player.x)),g.player.y-Math.max(b.y,Math.min(b.y+b.h,g.player.y)))<=reach);
    return nearest(close,g.player,mid);
  }
  function slide(g){
    const box=obstacle(g,'crate',value(g,19));if(!box)return null;
    const p=g.player,c=mid(box),direction=Math.abs(p.dx)>Math.abs(p.dy)?[Math.sign(p.dx),0]:[0,Math.sign(p.dy)];
    if(!direction[0]&&!direction[1])return null;
    // Check every intermediate position so the crate cannot cross a thin obstacle.
    for(let step=2;step<=26;step+=2)if(!place(g,c.x+direction[0]*step,c.y+direction[1]*step,box.w,box.h,box))return null;
    return {box,dx:direction[0]*26,dy:direction[1]*26};
  }
  function shortcut(g){
    return steps.map(([dx,dy],d)=>g.room.doors[d]===undefined?g.rooms.find(r=>r.visited&&r.clear&&r.x===g.room.x+dx&&r.y===g.room.y+dy):null);
  }
  function event(g,type,data={}){
    if(type==='utility')return;
    expansion.event(g,type,data);
    const s=state(g),r=g.room;
    if(type==='enter'){
      if(s.prior!==r&&s.prior?.uRush&&!s.prior.clear)s.prior.uRush=false;
      if(has(g,5)&&s.prior!==r&&s.prior?.clear&&s.priorFloor===g.floor&&!s.prior.uSent){
        const batch=s.prior.drops.filter(d=>d.kind==='coin').slice(0,value(g,5));
        if(batch.length){
          for(const coin of batch){s.prior.drops.splice(s.prior.drops.indexOf(coin),1);r.drops.push({...coin,x:g.player.x,y:g.player.y})}
          s.prior.uSent=true;log(g,'까치가 남겨둔 코인을 가져왔습니다.')}
      }
      s.prior=r;s.priorFloor=g.floor;s.revisited=!data.fresh;s.trail=[];s.scent=null;
    }
    if(type==='chosen'){
      if(s.nextBook===data.key)s.nextBook=null;
      if(s.bookChoice){
        s.nextBook=s.bookChoice!==data.key?s.bookChoice:null;
        s.bookLeft=value(g,17);s.bookChoice=null;
      }
    }
    if(type==='reward'&&s.nextBook){
      if(!has(g,17)||!g.canChoose(s.nextBook))s.nextBook=null;
      else{
        if(!g.offers.includes(s.nextBook))g.offers.push(s.nextBook);
        if(--s.bookLeft<=0)s.nextBook=null;
      }
    }
    if(type==='reinforcements'&&has(g,12))g.waveDelay=value(g,12);
    if(type==='descend'&&s.bankFloor===g.floor-1){const total=4+value(g,3);g.coins+=total;s.bankFloor=null;log(g,'저금통 만기 · '+total+'코인을 받았습니다.')}
    if(type==='coin'&&s.debt>0){g.coins--;s.debt--;if(!s.debt)log(g,'외상을 모두 갚았습니다.')}
    if(type==='kill'&&has(g,9)&&data.enemy?.type==='mob'){
      if(s.specFloor!==g.floor){s.specFloor=g.floor;s.specimens=new Set()}
      const e=data.enemy,key=e.profile?.index;
      if(Number.isInteger(key)&&s.specimens.size<value(g,9)&&!s.specimens.has(key)){s.specimens.add(key);g.gainXP(e.xp);log(g,'새 표본 · '+e.profile.name)}
    }
    if(type==='break'&&has(g,7)&&!s.unpacking&&data.prop?.kind==='crate'){
      const near=nearest(g.beds.filter(b=>b.kind==='crate'&&dist(mid(b),mid(data.prop))<=value(g,7)),mid(data.prop),mid);
      if(near){s.unpacking=true;try{g.breakProp(near,near.hp)}finally{s.unpacking=false}}
    }
    if(type==='clear'||type==='guardian'){
      if(r.uRush&&!r.uRushPaid){r.uRushPaid=true;const pay=value(g,13);g.coins+=pay;log(g,'선발대 위험 수당 · '+pay+'코인')}
      if(s.garden&&s.garden.floor===g.floor&&s.garden.remaining>0&&!s.garden.clears.has(r.id)){
        s.garden.clears.add(r.id);
        if(!--s.garden.remaining){
          const j=s.garden.room,foods=Object.keys(market().catalog).filter(k=>k.startsWith('food'));
          const pendants=Object.keys(market().catalog).filter(k=>k.startsWith('pendant'));
          const stock=[];
          for(let i=0;i<value(g,20);i++){
            const pool=i%2?pendants:foods;
            stock.push(pool.splice(Math.floor(g.rng()*pool.length),1)[0]);
          }
          j.jar={x:43,y:92,stock};
          log(g,'달빛 샘의 씨방에 행상 항아리가 열렸습니다.');
        }
      }
    }
    if((type==='clear'||type==='chosen')&&has(g,27)&&s.patrolFloor!==g.floor&&
       ['mini','mid'].every(kind=>g.rooms.some(room=>room.type===kind&&room.clear))){
      s.patrolFloor=g.floor;const award=value(g,27);g.points+=award;log(g,'순찰대 임무 완료 · 특성 +'+award);
    }
  }
  function appraised(g){
    return g.beds.filter(b=>b.content).sort((a,b)=>dist(mid(a),g.player)-dist(mid(b),g.player)).slice(0,value(g,1));
  }
  function remoteTool(g){
    if(has(g,8)&&has(g,1)){
      const targets=appraised(g).filter(b=>dist(mid(b),g.player)<=90&&g.reaches(mid(b),b));
      if(targets.length)return {kind:'extract',targets};
    }
    if(has(g,16)&&g.clock>=(g.utilityState?.chimeReady||0)){
      const targets=g.room.drops.filter(d=>d.kind==='shard'&&dist(d,g.player)>1&&dist(d,g.player)<=value(g,16));
      if(targets.length)return {kind:'chime',targets};
    }
    return null;
  }
  function tool(g,best,context){
    const p=g.player;
    const targets=best?.content&&has(g,8)?[best]:context?.kind==='extract'?context.targets:null;
    if(targets){
      for(const b of targets){g.room.drops.push({kind:b.content,x:p.x,y:p.y});b.content=null}
      const first=mid(targets[0]);p.toolAngle=Math.atan2(first.y-p.y,first.x-p.x);
      p.toolCD=value(g,8)*g.toolIntervalFactor;p.toolTime=.18;log(g,'엄폐물을 남기고 물건을 꺼냈습니다.');return true;
    }
    if(context?.kind==='chime'){
      for(const drop of context.targets){drop.x=p.x;drop.y=p.y}
      p.toolAngle=Math.atan2(p.dy,p.dx);p.toolCD=.32*g.toolIntervalFactor;p.toolTime=.18;
      state(g).chimeReady=g.clock+4;g.burst(p.x,p.y,'#c6c3ff',7);return true;
    }
    return false;
  }
  function tick(g,dt){
    const s=g.utilityState;
    if(!s)return;
    if(has(g,23)&&!g.room.uRewound){
      const trail=s.trail||(s.trail=[]);
      if(!trail.length||g.clock-trail[trail.length-1].time>=.09)trail.push({x:g.player.x,y:g.player.y,time:g.clock});
      while(trail.length>1&&g.clock-trail[1].time>=value(g,23))trail.shift();
    }
    if(s.scent?.root&&!g.beds.includes(s.scent.root))s.scent=null;
    if(s.scent&&s.scent.until>g.clock){
      for(const e of g.enemies){
        const d=dist(s.scent,e);if(e.type!=='mob'||e.hp<=0||d>90||d<1)continue;
        const amount=Math.min(d,dt*74);g.move(e,(s.scent.x-e.x)*amount/d,(s.scent.y-e.y)*amount/d,e.r);
      }
    }
  }
  function speed(g){return has(g,25)&&g.room.clear&&g.utilityState?.revisited?1+value(g,25)/100:1}
  function craftCost(g,base){return has(g,11)?Math.max(1,base-value(g,11)-Math.min(3,Math.floor(g.crafted/2))):base}
  function hint(g){
    const notes=[],s=g.utilityState||{};
    if(has(g,1)){
      for(const b of appraised(g)){
        const c=mid(b),dx=c.x-g.player.x,dy=c.y-g.player.y;
        const dir=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
        notes.push(names[dir]+' '+({relic:'보상',shard:'조각',heart:'하트'}[b.content]||'보물'));
      }
    }
    if(has(g,6)&&s.markFloor===g.floor&&s.mark!==undefined){
      if(s.mark===g.room.id)notes.push('책갈피 방');
      else {const step=route(g,r=>r.id===s.mark,value(g,6));if(step)notes.push('책갈피 '+step.directions.map(d=>names[d]).join(' → '))}
    }
    if(has(g,12)&&!g.room.clear){
      const alive=g.enemies.filter(e=>e.hp>0).length;
      notes.push(g.nextWave?(alive?'증원까지 '+alive+'기':'증원 도착 중'):'마지막 무리');
    }
    const extra=expansion.hint(g);if(extra)notes.push(extra);
    return notes.join(' · ');
  }
  const alcove=g=>{const p=g.player;return {x:p.x+30*p.dx,y:p.y+30*p.dy}};
  function returnRoute(g){
    if(!has(g,6))return route(g,b=>Object.keys(b.doors).length>=3);
    const s=state(g);
    if(s.markFloor===g.floor&&s.mark!==undefined)return route(g,b=>b.id===s.mark);
  }
  function rewind(g){
    const q=g.utilityState?.trail?.[0];if(!q||g.clock-q.time<value(g,23)||dist(q,g.player)===0)return null;
    return g.beds.some(b=>q.x>b.x-7&&q.x<b.x+b.w+7&&q.y>b.y-7&&q.y<b.y+b.h+7)?null:q;
  }
  function actions(g,context){
    const a=expansion.actions(g,context),r=g.room,s=g.utilityState||{},add=(id,label)=>a.push({id,label});
    if(context==='reward'&&g.phase==='reward'){
      if(has(g,14)&&(s.rollFloor===g.floor?(s.rollCount||1):0)<value(g,14)){
        const unseen=key=>!g.offers.includes(key)&&g.canChoose(key);
        if([trinkets.catalog,books.catalog,catalog()].some(pool=>Object.keys(pool).some(unseen)))add('reroll','손종 · 보상 다시 뽑기');
      }
      if(has(g,17))for(const k of g.offers)if(Object.hasOwn(catalog(),k)&&s.bookChoice!==k)add('reserve:'+k,'다음에 다시 보기 · '+catalog()[k].name);
    }
    if(context==='shop'&&g.phase==='shop'&&market().near(g)){
      if(has(g,3)&&!has(g,36)&&g.floor<g.floorSeeds.length-1&&g.coins>=4&&s.bankFloor!==g.floor)add('bank','4코인 예금 · 다음 층에서 '+(4+value(g,3))+'코인');
      if(has(g,4)&&g.coins>=1&&canRestock(r.jar.stock)&&(r.uRestocked||0)<value(g,4))add('restock','1코인 · 남은 진열품 교체');
      if(has(g,26)&&!s.loanUsed)add('loan','외상 '+value(g,26)+'코인 받기 · 상환 5코인');
    }
    if(context==='pause'&&g.phase==='play'){
      if(has(g,2)&&s.stoneFloor!==g.floor&&obstacle(g,'stone',value(g,2)))add('mine','가까운 돌 해체');
      if(has(g,13)&&g.nextWave&&g.enemies.some(e=>e.hp>0)&&!r.uRush)add('rush','위험 수당 · 증원 미리 부르기');
      if(has(g,19)&&slide(g))add('slide','지렛대 · 앞쪽으로 상자 밀기');
      if(has(g,21)&&!has(g,22)&&!r.clear&&!r.uScent)add('scent','발밑에 향씨 놓기');
      const pos=alcove(g);
      if(has(g,22)&&!r.uHedge&&place(g,pos.x,pos.y,24,16)){
        if(!has(g,21))add('hedge','앞에 뿌리 엄폐물 심기');
        else if(!r.clear&&!r.uScent)add('scentHedge','앞에 향이 밴 울타리 심기');
      }
      if(has(g,23)&&!r.uRewound&&rewind(g))add('rewind',value(g,23)+'초 전 발자국으로 이동');
      if(!r.clear)return a;
      if(has(g,6)&&(s.markFloor!==g.floor||s.mark!==r.id))add('mark','이 방에 책갈피 놓기');
      if(has(g,10)&&(s.resetFloor===g.floor?(s.resetCount||1):0)<value(g,10))for(const [key,n] of Object.entries(g.talents))if(n>0)add('respec:'+key,'특성 1점 회수 · '+(talents[key]||key));
      if(has(g,15)&&!has(g,38)&&!r.uDistilled&&r.drops.some(d=>d.kind==='heart'||d.kind==='well'))add('distill','남은 하트나 샘물 증류');
      if(has(g,18)&&(s.wallFloor===g.floor?(s.wallCount||1):0)<value(g,18))shortcut(g).forEach((room,d)=>{if(room)add('door:'+d,names[d]+' 방문 방으로 지름길 뚫기')});
      if(has(g,20)&&r.type==='rest'&&!r.jar&&s.garden?.floor!==g.floor)add('garden','달빛 샘에 행상인의 씨방 심기');
      if(has(g,24)&&Object.keys(r.doors).length<=value(g,24)&&returnRoute(g))add('return',has(g,6)?'책갈피 방으로 돌아가기':'방문한 갈림방으로 돌아가기');
    }
    return a;
  }
  function act(g,key){
    if(key.startsWith('extra/'))return expansion.act(g,key);
    const context=g.phase==='play'?'pause':g.phase;
    if(!actions(g,context).some(a=>a.id===key))return false;
    const s=state(g),r=g.room,p=g.player,[action,arg]=key.split(':');
    switch(action){
      case 'bank':g.coins-=4;s.bankFloor=g.floor;break;
      case 'restock':g.coins--;r.uRestocked=(r.uRestocked||0)+1;stockReplace(g);break;
      case 'loan':s.loanUsed=true;s.debt=5;g.coins+=value(g,26);break;
      case 'reserve':s.bookChoice=arg;log(g,'예약 · '+catalog()[arg].name);break;
      case 'reroll':{
        const old=g.offers.slice(),fresh=g.drawRewards({exclude:old,count:old.length,reuseItems:true});
        const retained=old.filter(k=>catalog()[k]?.category!=='character'&&g.canChoose(k)&&!fresh.includes(k));
        g.offers=[...fresh,...retained].slice(0,old.length);s.rollCount=(s.rollFloor===g.floor?(s.rollCount||1):0)+1;s.rollFloor=g.floor;s.bookChoice=null;break;
      }
      case 'mine':{const b=obstacle(g,'stone',value(g,2));g.beds.splice(g.beds.indexOf(b),1);r.revision++;s.stoneFloor=g.floor;g.burst(mid(b).x,mid(b).y,'#c7c5bd',8);break}
      case 'mark':s.markFloor=g.floor;s.mark=r.id;break;
      case 'respec':g.talents[arg]--;g.points++;s.resetCount=(s.resetFloor===g.floor?(s.resetCount||1):0)+1;s.resetFloor=g.floor;break;
      case 'distill':{const drop=nearest(r.drops.filter(d=>d.kind==='heart'||d.kind==='well'),p);drop.kind='shard';for(let n=1;n<value(g,15);n++)r.drops.push({...drop});r.uDistilled=true;break}
      case 'rush':r.uRush=true;g.nextWave=0;g.waveDelay=0;g.spawnWave(true);break;
      case 'door':{
        const d=Number(arg),b=shortcut(g)[d],opp=(d+2)%4;
        r.doors[d]=b.id;b.doors[opp]=r.id;r.revision++;b.revision++;s.wallCount=(s.wallFloor===g.floor?(s.wallCount||1):0)+1;s.wallFloor=g.floor;break;
      }
      case 'slide':{const {box,dx,dy}=slide(g);box.x+=dx;box.y+=dy;r.revision++;break}
      case 'garden':s.garden={floor:g.floor,room:r,remaining:2,clears:new Set()};break;
      case 'scent':s.scent={x:p.x,y:p.y,until:g.clock+value(g,21)};r.uScent=true;g.burst(p.x,p.y,'#9ad488',8);break;
      case 'hedge':case 'scentHedge':{
        const pos=alcove(g),root={kind:'root',x:pos.x-12,y:pos.y-8,w:24,h:16,hp:value(g,22),max:value(g,22),seed:r.seed,content:null};
        g.beds.push(root);
        if(action==='scentHedge'){r.uScent=true;s.scent={...pos,root,until:g.clock+value(g,21)};g.burst(pos.x,pos.y,'#9ad488',8)}
        r.revision++;r.uHedge=true;break;
      }
      case 'rewind':{const q=rewind(g);p.x=q.x;p.y=q.y;r.uRewound=true;g.burst(p.x,p.y,'#bdafe5',6);break}
      case 'return':{
        const destination=returnRoute(g).room;
        // Arrival pads are outside the furnished obstacle grid.
        const side=Object.keys(destination.crossed).find(d=>destination.crossed[d]);
        g.enter(destination.id,Number(side));break;
      }
    }
    return true;
  }
  Object.assign(relics,expansion.relics);
  return {relics,pairs,event,tick,remoteTool,tool,speed,actions,act,hint,craftCost};
})();
if(typeof module!=='undefined')module.exports=ThornUtility;
