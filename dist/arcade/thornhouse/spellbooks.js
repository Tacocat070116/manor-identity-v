'use strict';
const ThornBooks=(()=>{
  const Paths=typeof module==='undefined'?ThornPaths:require('./attack-paths.js');
  const Ranges=typeof module==='undefined'?ThornRanges:require('./attack-ranges.js');
  const ranges={blast:32,chain:85};
  const catalog={
    bookFork:{name:'갈래의 서',values:[35,50,65],effect:n=>'공격할 때 좌우 번갈아 한 갈래를 더 냅니다. 추가 갈래는 공격력의 '+n+'% 피해를 줍니다.'},
    bookEcho:{name:'겹문장의 서',values:[70,85,100],effect:n=>'공격한 방향으로 0.12초 뒤 한 발을 더 발사해 공격력의 '+n+'% 피해를 줍니다.'},
    bookReturn:{name:'귀로의 서',values:[20,35,50],effect:n=>'탄환이 '+n+'% 확률로 되돌아와 원래 탄환 피해의 60%를 줍니다. 탄환이 없는 공격에는 돌아오는 책장이 생깁니다.'},
    bookFuse:{name:'번지는 잉크의 서',values:[45,65,85],effect:n=>'첫 명중 지점에 잉크를 남깁니다. 0.55초 뒤 터지며 주변에 공격력의 '+n+'% 피해를 줍니다.'},
    bookChain:{name:'징검글자의 서',values:[40,60,80],effect:n=>'처음 맞힌 적에게서 글자가 튀어 가까운 다른 적 한 기에게 공격력의 '+n+'% 피해를 줍니다.'},
    bookMark:{name:'세 번째 밑줄',values:[60,85,110],effect:n=>'같은 적에게 기본 공격을 세 번 먼저 적중시키면 밑줄이 터져 공격력의 '+n+'% 피해를 줍니다. 첫 표적이 바뀌면 다시 셉니다.'},
    bookFrost:{name:'서릿장의 서',values:[18,26,34],effect:n=>'처음 맞힌 적의 발을 1초간 서리로 덮어 이동 속도를 '+n+'% 낮춥니다.'}
  };
  for(const [id,entry] of Object.entries(catalog)){entry.category='book';entry.art=id}
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const angleTo=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  function canTake(g,id){return Object.hasOwn(catalog,id)&&(g.book?.id!==id||g.book.rank<3)}
  function plan(g,id){
    const held=g.book;
    if(held&&held.id!==id)return {mode:'replace',removed:[held.id],heldRank:held.rank,rank:1};
    return {mode:'keep',removed:[],rank:(held?.rank||0)+1};
  }
  function equip(g,id,approval){
    const next=plan(g,id);
    if(!canTake(g,id))return false;
    if(next.mode==='replace'){
      const old=approval?.replace;
      if(!Array.isArray(old)||old.length!==1||old[0]!==g.book.id||approval.heldRank!==g.book.rank)return false;
      g.bookQueue=[];g.bookMarkTarget=null;g.bookMarkCount=0;g.bookSide=0;
      for(const e of g.enemies){delete e.bookFrostUntil;delete e.bookSlow}
      g.bolts=g.bolts.filter(b=>{
        if(b.book)return false;
        if(!b.bookReturn)return true;
        if(!b.bookCrescent){
          if(b.returning)return false;
          // A book-guided shot can keep flying after it spends its last ordinary hit.
          // Orbital contacts happen before launch and do not use piercing charges.
          const spent=b.orbit>0?0:b.hit?.size||0;
          if(spent){
            if(spent>(b.pierce||0))return false;
            b.pierce-=spent;
          }
        }
        if(b.returning)b.power=b.naturalReturnPower;
        b.leaf=!!b.bookCrescent;
        delete b.bookReturn;delete b.bookCrescent;delete b.naturalReturnPower;
        return true;
      });
    }else if(approval?.replace)return false;
    g.book={id,rank:next.rank};
    return true;
  }
  function description(id,rank,melee=false){
    const n=catalog[id].values[rank-1];
    if(melee&&id==='bookFork')return '정면 70° 안에서 왼쪽과 오른쪽을 번갈아 추가로 칩니다. 해당 방향의 적 한 기에게 공격력의 '+n+'% 피해를 줍니다.';
    if(melee&&id==='bookEcho')return '공구함을 휘두른 방향으로 0.12초 뒤 한 번 더 쳐 공격력의 '+n+'% 피해를 줍니다.';
    if(melee&&id==='bookReturn')return '공구함을 휘두르면 '+n+'% 확률로 0.19초 뒤 되감아 쳐 공격력의 60% 피해를 줍니다.';
    return catalog[id].effect(n);
  }
  function power(g){return catalog[g.book.id].values[g.book.rank-1]/100}
  function trace(g,a,b,fx){g.traces.push({x:a.x,y:a.y,tx:b.x,ty:b.y,fx,life:.16})}
  function visible(g,origin,e){return g.canBasicAttack(e)&&g.hasTargetSight(origin,e)&&g.clearPath(origin,e,1)}
  function valid(g,spell,e){
    return Ranges.inRange(spell.origin,e,spell.range.max)&&visible(g,spell,e)&&
      (!spell.melee||Paths.inSwing(g.player,spell.angle,e,spell.reach)&&g.reaches(e));
  }
  function release(g,s){
    if(s.blast){
      g.burst(s.x,s.y,'#d2afff',12);
      for(const e of g.enemies)if(dist(s,e)<=ranges.blast+e.r&&valid(g,s,e))g.damage(e,s.power,false,0,'book');
    }else if(s.melee){
      if(g.repair||g.player.dashTime>0)return;
      const p=g.player;
      const e=g.enemies.filter(e=>Ranges.inRange(s.origin,e,s.range.max)&&visible(g,p,e)&&Paths.inSwing(p,s.angle,e,s.reach))
        .sort((a,b)=>dist(p,a)-dist(p,b))[0];
      g.swings.push({x:p.x,y:p.y,angle:s.angle,arc:Paths.toolboxArc,reach:s.reach,kind:'swing',fx:s.fx,life:.14,duration:.14});
      if(e)g.damage(e,s.power,true,0,'book');
    }else{
      g.bolts.push({x:s.x,y:s.y,vx:Math.cos(s.angle)*220,vy:Math.sin(s.angle)*220,speed:220,heading:s.angle,
        power:s.power,age:0,travel:0,life:2.8,hit:new Set(),pierce:0,attack:{scale:1,range:s.range,origin:s.origin},fx:s.fx,
        book:true,leaf:!!s.returnOnly,returnOnly:s.returnOnly,bookReturn:s.returnOnly?1:0});
    }
  }
  function cast(g,angle,bolts=[],reach=39){
    if(!g.book)return;
    const id=g.book.id,p=g.player,ratio=power(g),melee=!!g.inventory.toolbox;
    const range=g.attackRange(g.basicRangeKey(p.volley),melee?reach:null),origin={x:p.x,y:p.y};
    const spell={...origin,origin,range,angle,power:g.attackPower*ratio,reach,melee,fx:'prism'};
    if(id==='bookFork'){
      g.bookSide=-(g.bookSide||-1);
      if(melee){
        // The extra edge stays within the toolbox's frontal sector.
        const side=g.enemies.filter(e=>valid(g,spell,e)&&Math.sin(angleTo(p,e)-angle)*g.bookSide>=0)
          .sort((a,b)=>dist(p,a)-dist(p,b))[0];
        if(side){trace(g,p,side,'prism');g.damage(side,spell.power,true,0,'book')}
      }else{spell.angle+=g.bookSide*.32;release(g,spell)}
    }else if(id==='bookEcho'){g.bookQueue.push({...spell,at:g.clock+.12,fx:'echo'})}
    else if(id==='bookReturn'){
      if(bolts.length){for(const b of bolts)if(g.rng()<ratio){b.bookReturn=.60;b.bookCrescent=b.leaf;b.leaf=true}}
      else if(g.rng()<ratio){spell.power=g.attackPower*.60;spell.fx='crescent';spell.returnOnly=true;
        if(melee)g.bookQueue.push({...spell,at:g.clock+.19});else release(g,spell)}
    }
  }
  function firstHit(g,e,attack){
    if(!g.book||attack.clone)return;
    const id=g.book.id,p=g.player,n=g.attackPower*power(g);
    const range=attack.range??g.attackRange(g.basicRangeKey(p.volley),attack.melee?attack.reach:null);
    const spell={x:e.x,y:e.y,origin:attack.origin??{x:p.x,y:p.y},range,
      melee:attack.melee,reach:attack.reach,angle:attack.bookHeading??angleTo(p,e)};
    if(id==='bookFuse'){
      g.bookQueue.push({...spell,power:n,blast:true,at:g.clock+.55});g.burst(e.x,e.y,'#d2afff',4);
    }else if(id==='bookChain'){
      const next=g.enemies.filter(other=>other!==e&&dist(e,other)<=ranges.chain&&valid(g,spell,other)).sort((a,b)=>dist(e,a)-dist(e,b))[0];
      if(next){trace(g,e,next,'coil');g.damage(next,n,false,0,'book')}
    }else if(id==='bookMark'){
      if(g.bookMarkTarget!==e.id){g.bookMarkTarget=e.id;g.bookMarkCount=0}
      g.bookMarkCount++;g.burst(e.x,e.y,'#f6d98d',g.bookMarkCount*2);
      if(g.bookMarkCount===3){g.bookMarkCount=0;g.damage(e,n,false,0,'book')}
    }else if(id==='bookFrost'){e.bookFrostUntil=g.clock+1;e.bookSlow=power(g);g.burst(e.x,e.y,'#b2eafa',4)}
  }
  function update(g){
    if(!g.bookQueue?.length)return;
    const due=g.bookQueue.filter(s=>s.at<=g.clock+1e-8);
    g.bookQueue=g.bookQueue.filter(s=>s.at>g.clock+1e-8);
    for(const spell of due)release(g,spell);
  }
  return {catalog,ranges,canTake,plan,equip,description,cast,firstHit,update};
})();
if(typeof module!=='undefined')module.exports=ThornBooks;
