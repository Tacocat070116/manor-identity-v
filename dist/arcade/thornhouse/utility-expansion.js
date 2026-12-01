'use strict';
const ThornUtilityExpansion=(()=>{
  const {value}=typeof module==='undefined'?ThornUtilityTempering:require('./utility-tempering.js');
  const items=[
    ['황동 모종삽','방마다 한 번 가까운 상자나 항아리를 통째로 파내어 옮길 수 있습니다. 일시 정지 창에서 빈 땅에 다시 놓으면 원래 내용물과 내구도가 그대로 남습니다.'],
    ['접이식 수레','클리어한 방에서 주변에 떨어진 코인과 유물 조각을 세 개까지 싣습니다. 다음에 들어가는 클리어 방 입구에서 짐을 내립니다.'],
    ['상인의 먹지','항아리에서 음식 하나의 주문서를 베낍니다. 같은 층에서 그 음식이 없는 다른 항아리에 가면 주문한 음식을 진열합니다. 층마다 한 번 사용합니다.'],
    ['놋쇠 교환추','항아리의 상품 하나를 반대 분류의 무작위 상품으로 교환할 수 있습니다. 항아리마다 한 번 사용합니다.'],
    ['뒷문 열쇠','일반 전투 중 들어온 문으로 후퇴할 수 있습니다. 달아난 방의 전투는 다시 들어갈 때 처음부터 시작합니다. 층마다 한 번 사용합니다.'],
    ['쌍둥이 문패','클리어한 두 방에 문패를 하나씩 겁니다. 두 문패 사이를 총 두 번 이동할 수 있습니다. 층을 내려가면 문패를 다시 겁니다.'],
    ['온실 관리인의 분필','클리어한 방에서 아직 지나지 않은 문 하나에 분필을 대면 바로 너머 방의 용도를 읽습니다. 방마다 한 문만 조사할 수 있습니다.'],
    ['박물학자의 수첩','현재 방에서 공격을 준비하는 가장 가까운 일반 적의 이름과 기술을 읽어 줍니다.'],
    ['잔돈 교환기','클리어한 방에서 2코인을 유물 조각 하나로 교환합니다. 층마다 세 번까지 바꿀 수 있습니다.'],
    ['조각 재봉틀','층마다 한 번, 첫 보상을 고른 뒤에는 보상 후보를 통째로 해체할 수 있습니다. 대신 조각 세 개를 바닥에 놓습니다.'],
    ['빗물받이 양철통','달빛 샘물을 통에 담아 다른 방으로 가져갑니다. 일시 정지 창에서 물을 뿌리면 그 방의 부술 수 있는 뿌리들이 남은 내구도 1이 됩니다. 물은 한 번에 한 통만 담습니다.'],
    ['손때 묻은 줄자','가까운 장애물 두 개의 중심을 재어 통째로 자리를 바꿉니다. 두 자리가 모두 비어 있어야 하며 방마다 한 번 사용합니다.'],
    ['삼각 측량기','이미 지나온 방에 줍지 않은 유물이 남아 있으면, 클리어한 방에서 그곳으로 가는 첫 문의 방향을 가리킵니다.'],
    ['도박사의 양면패','일반 전투 중 2코인을 걸 수 있습니다. 그 뒤 피격되지 않고 같은 방을 클리어하면 4코인을 받습니다. 층마다 한 번 겁니다.'],
    ['탈곡기 손잡이','방마다 한 번, 일시 정지 창에서 손잡이를 돌려 앞쪽 80px 안에서 다른 장애물에 가리지 않은 뿌리를 한꺼번에 잘라 냅니다.'],
    ['곤충 채집망','날아다니는 일반 적을 45px 안에서 처치하면 표본을 채집합니다. 층마다 두 개까지 모으며, 항아리에 가져가면 개당 2코인에 팔 수 있습니다.'],
    ['찻잔 받침','음식을 사면 빈 받침을 보관합니다. 달빛 샘에서 설거지하면 받침 하나당 1코인을 돌려받습니다.'],
    ['배달부의 우편함','클리어한 방에서 원하는 유물 분류를 골라 편지를 보냅니다. 다음 유물 선택 때 해당 분류의 호환 후보 하나를 더 받아 봅니다. 층마다 한 번 보냅니다.'],
    ['석공의 마름자','돌 가까이에서 일시 정지 창을 열면 짧은 면을 돌아 반대편으로 건너갈 수 있습니다. 발을 디딜 곳과 돌아갈 길이 비어 있어야 합니다. 재사용 6초.'],
    ['등대지기의 신호기','공격 중이 아닌 일반 적이 둘 이상 있으면 신호를 보내 가장 가까운 적과 가장 먼 적의 위치를 맞바꿉니다. 둘 다 설 자리가 있어야 하며 방마다 한 번 사용합니다.']
  ];
  const id=n=>'utility'+String(n).padStart(2,'0');
  const relics=Object.fromEntries(items.map(([name,description],i)=>[id(28+i),{name,description,art:id(28+i),category:'utility',limit:1}]));
  const recipe=(a,b,name,description)=>({a:id(a),b:id(b),name,description});
  const pairs=[
    recipe(28,29,'이삿짐 상자','삽으로 가까운 상자를 파내면 수레가 주변 코인과 조각을 세 개까지 그 안에 싣습니다. 옮겨 놓은 상자를 깨야 원래 내용물과 짐을 함께 꺼냅니다. 방마다 한 번 싣습니다.'),
    recipe(30,31,'맞교환 주문서','먹지에 상품 하나를 적고 같은 층의 다른 항아리에 가져가세요. 반대 분류의 상품 하나를 골라 두 항아리의 실물을 맞바꿉니다. 층마다 한 번 주문합니다.'),
    recipe(32,33,'비상구 문패','클리어한 방 하나를 대피소로 지정합니다. 일반 전투에서 뒷문 열쇠를 돌리면 그곳으로 곧장 후퇴합니다. 층마다 한 번 탈출합니다.'),
    recipe(35,43,'날갯짓 관찰표','45px 안에서 비행형 일반 적이 공격을 준비할 때 기술이 수첩에 뜹니다. 그 순간 일시 정지 창에서 채집망으로 살아 있는 적의 날갯짓을 기록합니다. 서로 다른 종을 층마다 두 종까지 기록하며 항아리에서 장당 2코인에 팝니다.')
  ];
  const owns=(g,n)=>!!g.inventory[id(n)];
  const state=g=>g.utilityExpansion||(g.utilityExpansion={});
  function floorState(g){
    const s=state(g);
    if(s.floor?.index!==g.floor)s.floor={index:g.floor,exchanges:0,species:new Set(),specimens:0};
    return s.floor;
  }
  const market=()=>typeof module==='undefined'?ThornMarket:require('./market.js');
  const catalog=()=>typeof module==='undefined'?ThornGame.RELICS:require('./engine.js').RELICS;
  const names=()=>typeof module==='undefined'?ThornFoes.labels:require('./menagerie.js').labels;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const mid=b=>({x:b.x+b.w/2,y:b.y+b.h/2});
  const nearest=(list,p,loc=v=>v)=>list.slice().sort((a,b)=>distance(p,loc(a))-distance(p,loc(b)));
  const output=(g,text)=>g.event('utility',{text});
  const combat=g=>g.room.type==='fight'&&!g.room.clear&&g.enemies.some(e=>e.hp>0);
  const loose=d=>d.kind==='coin'||d.kind==='shard';
  const looseNear=(g,p)=>nearest(g.room.drops.filter(d=>loose(d)&&distance(p,d)<=80),p).slice(0,value(g,29));
  const propRange=(p,b)=>Math.hypot(p.x-Math.max(b.x,Math.min(p.x,b.x+b.w)),p.y-Math.max(b.y,Math.min(p.y,b.y+b.h)));
  function transfer(g){
    return nearest(g.beds.filter(b=>propRange(g.player,b)<=value(g,28)&&
      (b.kind==='crate'||(b.kind==='pot'&&!owns(g,29)))),g.player,mid)[0];
  }
  const pickUp=(room,list)=>{for(const item of list)room.drops.splice(room.drops.indexOf(item),1)};
  function unload(items,drops,point){
    for(const item of items)drops.push({...item,x:point.x,y:point.y});
  }
  function clearSpot(g,pos,w,h,ignores=[],occupants=[]){
    if(pos.x-w/2<37||pos.x+w/2>443||pos.y-h/2<43||pos.y+h/2>257)return false;
    const nearby=(a,pad)=>Math.abs(a.x-pos.x)<w/2+pad&&Math.abs(a.y-pos.y)<h/2+pad;
    if(!occupants.includes(g.player)&&nearby(g.player,6))return false;
    if(g.enemies.some(e=>!occupants.includes(e)&&e.hp>0&&nearby(e,e.r)))return false;
    if(g.room.smith&&nearby(g.room.smith,25)||g.room.jar&&nearby(g.room.jar,12))return false;
    if(g.room.type==='boss'&&nearby({x:240,y:150},18))return false;
    return !g.beds.some(b=>!ignores.includes(b)&&Math.abs(mid(b).x-pos.x)<(b.w+w)/2+1&&Math.abs(mid(b).y-pos.y)<(b.h+h)/2+1);
  }
  function forward(g){return {x:g.player.x+g.player.dx*33,y:g.player.y+g.player.dy*33}}
  function moveProp(prop,pos){prop.x=pos.x-prop.w/2;prop.y=pos.y-prop.h/2}
  function routeToLoot(g){
    const contains=r=>r.drops.some(d=>d.kind==='relic');
    if(contains(g.room))return '이 방에 남은 유물';
    const seen=new Set([g.room.id]),q=[{room:g.room,route:[]}];
    for(let i=0;i<q.length;i++){
      const {room,route}=q[i];
      for(const [d,idx] of Object.entries(room.doors)){
        const next=g.rooms[idx];
        if(!room.crossed[d]||!next?.visited||!next.clear||seen.has(idx))continue;
        const path=route.length<value(g,40)?[...route,d]:route;
        if(contains(next))return '남은 유물 · '+path.map(n=>directions[n]).join(' → ');
        seen.add(idx);q.push({room:next,route:path});
      }
    }
    return '';
  }
  const directions=['북쪽','동쪽','남쪽','서쪽'];
  const roomTypes={start:'입구',fight:'전투 방',mini:'미니보스 방',mid:'중간보스 방',boss:'보스 방',store:'항아리 상점',rest:'달빛 샘',vault:'종자고'};
  const flying=e=>e.type==='mob'&&e.profile?.gait==='fly';
  function specimen(g){
    const floor=floorState(g);
    return nearest(g.enemies.filter(e=>flying(e)&&e.hp>0&&e.wind>0&&distance(e,g.player)<=value(g,35)&&!floor.species.has(e.profile.index)),g.player)[0];
  }
  function readMove(e){return e?e.profile.name+' · '+(names()[e.action]||'공격 준비'):''}
  function hint(g){
    const notes=[];
    if(owns(g,35)){
      if(owns(g,43)){
        if(floorState(g).specimens<2)notes.push(readMove(specimen(g)));
      }else notes.push(...nearest(g.enemies.filter(e=>e.type==='mob'&&e.hp>0&&e.wind>0),g.player).slice(0,value(g,35)).map(readMove));
    }
    if(owns(g,34)&&g.room.chalkReading)notes.push(g.room.chalkReading);
    if(owns(g,40)&&g.room.clear){
      const s=state(g);
      // Navigation depends on room entry and pickups, never on aim or movement.
      if(s.routeKey!==g.room||s.routeTime!==Math.floor(g.clock*2)){
        s.routeKey=g.room;s.routeTime=Math.floor(g.clock*2);s.routeNote=routeToLoot(g);
      }
      notes.push(s.routeNote);
    }
    return notes.filter(Boolean).join(' · ');
  }
  function stoneTurn(g){
    const p=g.player,b=nearest(g.beds.filter(b=>b.kind==='stone'&&propRange(p,b)<=18),p,mid)[0];
    if(!b)return;
    const c=mid(b),horizontal=Math.abs((p.x-c.x)/b.w)>Math.abs((p.y-c.y)/b.h);
    const ox=b.w/2+9,oy=b.h/2+9,dx=Math.sign(p.x-c.x)||1,dy=Math.sign(p.y-c.y)||1;
    const target=horizontal?{x:c.x-ox*dx,y:c.y}:{x:c.x,y:c.y-oy*dy};
    if(!clearSpot(g,target,12,12,[b],[p]))return;
    for(const side of [-1,1]){
      const a=horizontal?{x:c.x+ox*dx,y:c.y+oy*side}:{x:c.x+ox*side,y:c.y+oy*dy};
      const z=horizontal?{x:target.x,y:a.y}:{x:a.x,y:target.y};
      if(g.clearPath(p,a,5)&&g.clearPath(a,z,5)&&g.clearPath(z,target,5))return target;
    }
  }
  function stockOptions(g){
    const s=state(g),f=floorState(g),jar=g.room.jar,stock=jar.stock,items=market().catalog;
    const options=[],add=(key,label,run)=>options.push({key,label,run});
    if(owns(g,30)&&owns(g,31)){
      if(!f.order&&(f.invoiceUsed||0)<value(g,30))for(const k of stock)add('order:'+k,'맞교환 주문 · '+items[k].name,()=>{f.order={jar,key:k}});
      if(f.order&&f.order.jar!==jar){
        const old=f.order;
        const from=old.jar.stock.indexOf(old.key);
        if(from>=0&&!stock.includes(old.key)){
          for(const k of stock.filter(k=>items[k].kind!==items[old.key].kind&&!old.jar.stock.includes(k))){
            add('swap:'+k,items[old.key].name+' 받기 · '+items[k].name+' 보내기',()=>{
              stock[stock.indexOf(k)]=old.key;old.jar.stock[from]=k;delete f.order;f.invoiceUsed=(f.invoiceUsed||0)+1;
            });
          }
        }
      }
      if(f.order)add('cancel-order','맞교환 주문 취소',()=>{delete f.order});
    }else{
      if(owns(g,30)&&!f.copy&&(f.invoiceUsed||0)<value(g,30))for(const k of stock.filter(k=>items[k].kind==='food')){
        add('copy:'+k,'음식 주문서 베끼기 · '+items[k].name,()=>{f.invoiceUsed=(f.invoiceUsed||0)+1;f.copy={jar,key:k}});
      }
      if(owns(g,31)&&(jar.exchanged||0)<value(g,31))for(const k of stock){
        const choices=Object.keys(items).filter(j=>items[j].kind!==items[k].kind&&!stock.includes(j));
        if(choices.length)add('weigh:'+k,items[k].name+' → '+(items[k].kind==='food'?'팬던트':'음식')+'로 교환',()=>{
          stock[stock.indexOf(k)]=choices[Math.floor(g.rng()*choices.length)];jar.exchanged=(jar.exchanged||0)+1;
        });
      }
    }
    if(owns(g,43)&&s.samples)add('sell','표본 판매 · '+(value(g,43)*s.samples)+'코인',()=>{g.coins+=value(g,43)*s.samples;s.samples=0});
    return options;
  }
  function options(g,context){
    const out=[],r=g.room,p=g.player,s=state(g),f=floorState(g);
    const add=(key,label,run)=>out.push({key,label,run});
    if(context==='shop'&&g.phase==='shop'&&market().near(g))return stockOptions(g);
    if(context==='reward'&&g.phase==='reward'){
      if(owns(g,37)&&!g.opening&&!f.unpicked)add('unpick','이번 보상 포기 · 조각 '+value(g,37)+'개로 해체',()=>{
        g.phase='play';g.offers=[];f.unpicked=true;
        if(g.utilityState)g.utilityState.bookChoice=null;
        for(let i=0;i<value(g,37);i++)r.drops.push({kind:'shard',x:p.x,y:p.y});
        output(g,'보상 후보를 해체해 조각 '+value(g,37)+'개를 얻었습니다.');
      });
      return out;
    }
    if(context!=='pause'||g.phase!=='play')return out;
    if(owns(g,28)){
      if(!s.potted&&!r.lifted){
        const prop=transfer(g);
        if(prop)add('lift',owns(g,29)?'이삿짐 상자에 싣기':'장애물 파내기',()=>{
          const loot=owns(g,29)?looseNear(g,mid(prop)):[];
          pickUp(r,loot);if(loot.length)prop.cargo=[...(prop.cargo||[]),...loot];
          r.lifted=true;s.potted=prop;g.beds.splice(g.beds.indexOf(prop),1);r.revision++;
        });
      }else if(s.potted){
        const b=s.potted,pos=forward(g);
        if(clearSpot(g,pos,b.w,b.h)&&!r.drops.some(d=>Math.abs(d.x-pos.x)<b.w/2+5&&Math.abs(d.y-pos.y)<b.h/2+5)){
          add('plant','앞에 '+(owns(g,29)?'이삿짐 상자':'장애물')+' 놓기',()=>{
            moveProp(b,pos);g.beds.push(b);r.revision++;s.potted=null;
          });
        }
      }
    }
    if(owns(g,29)&&!owns(g,28)&&r.clear&&!s.freight?.length){
      const loot=looseNear(g,p);
      if(loot.length)add('load','수레에 전리품 '+loot.length+'개 싣기',()=>{pickUp(r,loot);s.freight=loot;s.freightFrom=r});
    }
    if(owns(g,32)&&owns(g,33)){
      if(r.clear&&(f.escaped||0)<value(g,32)&&f.safe!==r)add('safe','이 방에 비상구 문패 걸기',()=>{f.safe=r});
      if(combat(g)&&f.safe&&(f.escaped||0)<value(g,32))add('escape','열쇠로 대피소에 후퇴',()=>{f.escaped=(f.escaped||0)+1;g.enter(f.safe.id,arrival(f.safe))});
    }else{
      if(owns(g,32)&&combat(g)&&s.entry&&s.entry.from.clear&&(f.escaped||0)<value(g,32)){
        add('back','들어온 문으로 후퇴',()=>{f.escaped=(f.escaped||0)+1;g.enter(s.entry.from.id,s.entry.side)});
      }
      if(owns(g,33)&&r.clear){
        if(!f.first)add('sign','첫 문패 걸기',()=>{f.first=r});
        else if(f.first!==r&&!f.second)add('sign','짝 문패 걸기',()=>{f.second=r;f.jumpsUsed=0});
        else if((f.jumpsUsed||0)<value(g,33)&&f.second&&(r===f.first||r===f.second)){
          const dest=r===f.first?f.second:f.first;
          add('jump','짝 문패로 이동 · '+(value(g,33)-(f.jumpsUsed||0))+'회 남음',()=>{f.jumpsUsed=(f.jumpsUsed||0)+1;g.enter(dest.id,arrival(dest))});
        }
      }
    }
    if(owns(g,34)&&r.clear&&(r.chalkSides?.length||0)<value(g,34)){
      for(const [side,idx] of Object.entries(r.doors))if(!r.crossed[side]&&!r.chalkSides?.includes(side)){
        add('chalk:'+side,directions[side]+' 문 조사',()=>{(r.chalkSides??=[]).push(side);const reading=directions[side]+' · '+roomTypes[g.rooms[idx].type];r.chalkReading=[r.chalkReading,reading].filter(Boolean).join(' / ')});
      }
    }
    if(owns(g,36)&&r.clear&&g.coins>=2&&f.exchanges<value(g,36)){
      if(owns(g,3)&&g.floor<g.floorSeeds.length-1){
        add('deposit','2코인 적립 · 다음 층에서 조각 '+value(g,3)+'개',()=>{
          g.coins-=2;f.exchanges++;
          s.savings??={due:g.floor+1,shards:0};s.savings.shards+=value(g,3);
        });
      }else add('change','2코인 → 유물 조각 1개',()=>{g.coins-=2;f.exchanges++;r.drops.push({kind:'shard',x:p.x,y:p.y})});
    }
    if(owns(g,38)&&owns(g,15)){
      const source=nearest(r.drops.filter(d=>(d.kind==='well'||d.kind==='heart')&&distance(p,d)<=value(g,38)),p)[0];
      if(r.clear&&source&&!s.water)add('fill','증류통에 '+(source.kind==='well'?'샘물':'하트')+' 담기',()=>{pickUp(r,[source]);s.water=true});
      if(r.clear&&s.water&&!r.uDistilled)add('distill','증류통 비우기 · 유물 조각 '+value(g,15)+'개',()=>{
        s.water=false;r.uDistilled=true;
        for(let i=0;i<value(g,15);i++)r.drops.push({kind:'shard',x:p.x,y:p.y});
      });
    }else if(owns(g,38)){
      const well=r.drops.find(d=>d.kind==='well'&&distance(p,d)<=value(g,38));
      if(well&&!s.water)add('fill','샘물을 통에 담기',()=>{pickUp(r,[well]);s.water=true});
      const roots=g.beds.filter(b=>b.kind==='root'&&b.hp>1);
      if(s.water&&roots.length)add('soak','샘물로 뿌리 불리기',()=>{
        for(const b of roots)b.hp=1;r.revision++;s.water=false;
      });
    }
    if(owns(g,39)&&!r.measured){
      const [a,b]=nearest(g.beds.filter(b=>propRange(p,b)<=value(g,39)),p,mid);
      if(a&&b){
        const pa=mid(a),pb=mid(b),ignore=[a,b];
        if(clearSpot(g,pb,a.w,a.h,ignore)&&clearSpot(g,pa,b.w,b.h,ignore)&&
          (Math.abs(pa.x-pb.x)>=(a.w+b.w)/2+1||Math.abs(pa.y-pb.y)>=(a.h+b.h)/2+1)&&
          !r.drops.some(d=>[ [pb,a],[pa,b] ].some(([pt,o])=>Math.abs(d.x-pt.x)<o.w/2+5&&Math.abs(d.y-pt.y)<o.h/2+5))){
          add('measure','가까운 두 장애물 자리 바꾸기',()=>{moveProp(a,pb);moveProp(b,pa);r.measured=true;r.revision++});
        }
      }
    }
    if(owns(g,41)&&combat(g)&&!f.betUsed&&g.coins>=2)add('bet','무피격 클리어에 2코인 걸기',()=>{g.coins-=2;f.betUsed=true;f.bet=r});
    if(owns(g,42)&&!r.threshed){
      const roots=g.beds.filter(b=>{
        const c=mid(b),dx=c.x-p.x,dy=c.y-p.y,d=Math.hypot(dx,dy);
        return b.kind==='root'&&d<=value(g,42)&&dx*p.dx+dy*p.dy>=d*.68&&g.reaches(c,b);
      });
      if(roots.length)add('thresh','앞쪽 뿌리 '+roots.length+'개 자르기',()=>{r.threshed=true;for(const b of roots)g.breakProp(b,b.hp)});
    }
    if(owns(g,35)&&owns(g,43)&&f.specimens<2){
      const e=specimen(g);
      if(e)add('observe','살아 있는 '+e.profile.name+' 기록',()=>{f.species.add(e.profile.index);f.specimens++;s.samples=(s.samples||0)+1});
    }
    if(owns(g,44)&&r.type==='rest'&&s.saucers)add('wash','받침 반납 · '+(s.saucers*value(g,44))+'코인',()=>{g.coins+=s.saucers*value(g,44);s.saucers=0});
    if(owns(g,45)&&r.clear&&!f.mailed&&!s.mail){
      for(const [type,label] of [['attack','공격'],['utility','유틸'],['survival','생존']]){
        if(Object.keys(catalog()).some(k=>catalog()[k].category===type&&g.canChoose(k))){
          add('mail:'+type,label+' 유물 후보 주문',()=>{f.mailed=true;s.mail=type});
        }
      }
    }
    if(owns(g,46)&&g.clock>=(s.squareReady||0)){
      const pos=stoneTurn(g);
      if(pos)add('round','돌 모서리를 돌아 건너기',()=>{p.x=pos.x;p.y=pos.y;s.squareReady=g.clock+value(g,46)});
    }
    if(owns(g,47)&&(r.signalled||0)<value(g,47)){
      const mobs=nearest(g.enemies.filter(e=>e.type==='mob'&&e.hp>0&&!(e.wind>0||e.charge>0||e.slide>0||e.repeat>0||e.aftershot)),p);
      const a=mobs[0],b=mobs.at(-1);
      if(a&&a!==b&&clearSpot(g,b,2*a.r,2*a.r,[],[a,b])&&clearSpot(g,a,2*b.r,2*b.r,[],[a,b])){
        add('signal','신호로 두 적의 자리 바꾸기',()=>{const x=a.x,y=a.y;a.x=b.x;a.y=b.y;b.x=x;b.y=y;r.signalled=(r.signalled||0)+1});
      }
    }
    return out;
  }
  const arrival=r=>Number(Object.keys(r.crossed).find(k=>r.crossed[k])??Object.keys(r.doors)[0]??0);
  function event(g,type,data){
    if(type==='enter'){
      const s=state(g),f=floorState(g),last=s.previous,r=g.room;
      if(s.savings?.due===g.floor){
        const {shards}=s.savings;s.savings=null;
        for(let i=0;i<shards;i++)r.drops.push({kind:'shard',x:g.player.x,y:g.player.y});
        output(g,'잔돈 적금 만기 · 유물 조각 '+shards+'개가 도착했습니다.');
      }
      if(s.freight?.length&&r.clear&&r!==s.freightFrom){
        unload(s.freight,r.drops,g.player);s.freight=null;
      }
      if(s.previousFloor===g.floor&&last&&last!==r){
        const side=Object.keys(last.doors).find(d=>last.doors[d]===r.id&&last.crossed[d]);
        s.entry=side!==undefined?{from:last,side:Number(side)}:null;
      }else s.entry=null;
      if(f.bet&&f.bet!==r)delete f.bet;
      s.previous=r;s.previousFloor=g.floor;
      if(f.copy&&r.jar&&r.jar!==f.copy.jar&&!r.jar.stock.includes(f.copy.key)){
        r.jar.stock.push(f.copy.key);delete f.copy;output(g,'주문서에 적은 음식이 진열됐습니다.');
      }
    }else if(type==='break'&&data.prop?.cargo?.length){
      unload(data.prop.cargo,g.room.drops,mid(data.prop));delete data.prop.cargo;
    }else if(type==='hurt'&&owns(g,41))delete floorState(g).bet;
    else if(type==='clear'&&owns(g,41)&&floorState(g).bet===g.room){
      delete floorState(g).bet;const pay=value(g,41);g.coins+=pay;output(g,'무피격 내기에 이겨 '+pay+'코인을 받았습니다.');
    }else if(type==='kill'&&owns(g,43)&&!owns(g,35)&&flying(data.enemy)&&distance(data.enemy,g.player)<=45){
      const f=floorState(g);
      if(f.specimens<2){f.specimens++;const s=state(g);s.samples=(s.samples||0)+1;output(g,'비행형 표본을 채집했습니다.')}
    }else if(type==='purchase'&&owns(g,44)&&market().catalog[data.id]?.kind==='food'){
      const s=state(g);s.saucers=(s.saucers||0)+1;
    }else if(type==='reward'&&state(g).mail){
      const s=state(g),items=catalog();
      const pool=Object.keys(items).filter(k=>items[k].category===s.mail&&g.canChoose(k)&&!g.offers.includes(k));
      for(let i=0;i<value(g,45)&&pool.length;i++)g.offers.push(pool.splice(Math.floor(g.rng()*pool.length),1)[0]);
      s.mail=null;
    }else if(type==='chosen'){
      // Complete already-paid deliveries; a pending request is never duplicated on fusion.
      const s=state(g),f=floorState(g);
      if(owns(g,28)&&owns(g,29)&&s.freight?.length){
        unload(s.freight,g.room.drops,g.player);s.freight=null;
      }
      if(owns(g,30)&&owns(g,31)&&f.copy){
        f.order=f.copy;delete f.copy;f.invoiceUsed=Math.max(0,(f.invoiceUsed||0)-1);
      }
      if(owns(g,32)&&owns(g,33)&&f.first&&!f.safe)f.safe=f.first;
    }
  }
  const actions=(g,context)=>options(g,context).map(x=>({id:'extra/'+x.key,label:x.label}));
  function act(g,id){
    const found=options(g,g.phase==='play'?'pause':g.phase).find(x=>'extra/'+x.key===id);
    if(!found)return false;
    found.run();return true;
  }
  return {relics,pairs,actions,act,event,hint};
})();
if(typeof module!=='undefined')module.exports=ThornUtilityExpansion;
