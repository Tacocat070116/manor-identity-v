'use strict';
const ThornCourt=(()=>{
  const {seeded,FLOORS}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const tactics=typeof module==='undefined'?ThornTactics:require('./tactics.js');
  const foes=typeof module==='undefined'?ThornFoes:require('./menagerie.js');
  const scores=typeof module==='undefined'?{mini:ThornMiniScores,mid:ThornMidScores,boss:ThornMainScores}:
    {mini:require('./mini-scores.js'),mid:require('./mid-scores.js'),boss:require('./main-scores.js')};
  const repertoire=typeof module==='undefined'?ThornRepertoire:require('./boss-repertoire.js');
  const ranks=['mini','mid','boss'],tau=2*Math.PI;
  const clamp=(x,low,high)=>Math.max(low,Math.min(high,x));
  const gaits={
    mini:['guard','fly','perch','flank','guard','fly','stalk','skate','perch','fly'],
    mid:['stalk','perch','fly','guard','flank','skate','stalk','perch','skate','flank'],
    boss:['fly','perch','skate','flank','guard','stalk','guard','flank','stalk','perch']
  };
  // Each floor keeps its original guardian in the draw. A new visitor drawn
  // on one floor is removed from the other floors' draws for this run.
  function roster(seed){
    const rng=seeded(seed^0x71a2c09b),floors=FLOORS.map(()=>({}));
    for(const rank of ranks){
      const remaining=scores[rank].map((_,i)=>i);
      for(const floor of floors){
        const draw=Math.floor(rng()*(remaining.length+1));
        floor[rank]=draw===remaining.length?-1:remaining.splice(draw,1)[0];
      }
    }
    return floors;
  }
  const signatures={
    mini:[
      ['껍질의 파열선',a=>{for(const sign of [-1,1])for(let i=0;i<3;i++)a.arc(a.x,a.y,36+i*28,a.aim+sign*.82,1.05,9,.72+i*.23)}],
      ['엇물린 쇠사슬',a=>{for(const sign of [-1,1]){a.stroke(a.x,a.y,a.px+sign*43,a.py-26,7,.77);a.stroke(a.px+sign*43,a.py-26,a.px+sign*12,a.py+38,8,1.16)}}],
      ['녹각의 가지치기',a=>{a.stroke(a.px,a.py+65,a.px,a.py-45,10,.75);for(const s of [-1,1])for(let i=0;i<2;i++)a.stroke(a.px,a.py+25-i*24,a.px+s*(30+i*11),a.py-i*30,7,1+i*.19)}]
    ],
    mid:[
      ['낫날의 빈틈',a=>{a.arc(a.px-30,a.py,41,0,3,10,.77);a.arc(a.px+30,a.py,41,Math.PI,3,10,1.25);a.disc(a.px,a.py,12,1.72)}],
      ['감전 수차',a=>{for(let i=0;i<4;i++){const angle=a.aim+i*Math.PI/2;a.stroke(a.x+Math.cos(angle)*19,a.y+Math.sin(angle)*19,a.x+Math.cos(angle)*110,a.y+Math.sin(angle)*110,8,.76+i*.19)}a.ring(a.x,a.y,64,7,1.64)}],
      ['향로의 세 숨',a=>{for(let i=0;i<3;i++){const angle=a.aim+(i-1)*.72;a.disc(a.px+Math.cos(angle)*36,a.py+Math.sin(angle)*36,19,.76+i*.24,.42)}a.ring(a.px,a.py,50,9,1.79)}]
    ],
    boss:[
      ['접목 자국',a=>{for(const sign of [-1,1]){a.stroke(a.x,a.y,a.px+sign*38,a.py,8,.77);a.stroke(a.px+sign*38,a.py,a.px+sign*10,a.py+37,11,1.22)}a.disc(a.px,a.py+37,24,1.71)}],
      ['월류 수문',a=>{const ys=[64,115,166,217];for(let i=0;i<ys.length;i++){const y=ys[i],gap=clamp(a.px+(i%2?30:-30),70,410);a.stroke(16,y,gap-33,y,13,.83+i*.28);a.stroke(gap+33,y,464,y,13,.83+i*.28)}}],
      ['뿌리 심박',a=>{for(let i=0;i<3;i++){const r=42+i*27; a.arc(a.x,a.y,r,a.aim+.8*i*a.turn+Math.PI,tau-1.16,9,.8+i*.22)}a.disc(a.x,a.y,26,1.66);a.ring(a.x,a.y,63,8,2.05)}]
    ]
  };
  function identity(rank,index,floor){
    const base=rank==='boss'?null:foes.champions[floor+(rank==='mid'?3:0)];
    const original=index===-1,name=original?(base?.name||FLOORS[floor].guardian):scores[rank][index].name;
    const profile=original?base:{name,rank,hp:base?.hp,gait:gaits[rank][index],index:100+ranks.indexOf(rank)*10+index};
    const design=repertoire[name],classic=original?[signatures[rank][floor]]:scores[rank][index].moves;
    const slot=original?30+ranks.indexOf(rank)*3+floor:ranks.indexOf(rank)*10+index;
    if(typeof FlorabyssReview!=='undefined'){
      const row=original?10+floor:index;
      const review=FlorabyssReview.at(rank,row);
      const moves=review.moves.map(move=>[move.name,move.cast]);
      // Even the three stationary legacy guardians need a navigation profile
      // here: they follow the same scored attack loop as the roaming guests.
      const actor={gait:'guard',...profile,name:review.name};
      return {rank,index,floor,slot,row,review,name:review.name,profile:actor,moves,
        design:{size:design.size,call:'첫 기술 · '+moves[0][0]}};
    }
    return {rank,index,floor,name,profile,slot,design,moves:[design.move,design.second,...classic]};
  }
  function touches(h,p,pad=4){
    const dx=p.x-h.x,dy=p.y-h.y;
    if(h.shape==='stroke'){
      const sx=h.x2-h.x,sy=h.y2-h.y;
      const k=clamp((dx*sx+dy*sy)/(sx*sx+sy*sy||1),0,1);
      return Math.hypot(dx-k*sx,dy-k*sy)<=h.width/2+pad;
    }
    if(h.shape==='disc')return Math.hypot(dx,dy)<=h.r+pad;
    const radius=Math.hypot(dx,dy),half=h.width/2+pad;
    if(Math.abs(radius-h.orbit)>half)return false;
    if(h.shape==='ring'||h.span>=tau)return true;
    const da=Math.atan2(dy,dx)-h.angle,angle=Math.abs(Math.atan2(Math.sin(da),Math.cos(da)));
    if(angle<=h.span/2)return true;
    const excess=angle-h.span/2;
    return Math.hypot(radius*Math.cos(excess)-h.orbit,radius*Math.sin(excess))<=half;
  }
  function createCast(g,e,move){
    const cast={time:0,end:0,zones:[],unlocked:0,pulses:[],events:[],beats:[],motion:null,name:move[0]};
    const angry=e.hp<=e.max*.5,tempo=e.court.review?1:1-.035*g.floor;
    // Freeze the visual variant on each scheduled shape. A later cast must
    // never change the debris from a previous skill.
    const fxSlot=e.court.review?e.court.moves.indexOf(move):undefined;
    const api={x:e.x,y:e.y,px:g.player.x,py:g.player.y,aim:Math.atan2(g.player.y-e.y,g.player.x-e.x),
      floor:g.floor,turn:e.side,angry};
    cast.aim=api.aim;
    function area(shape,geo,at,live){
      const hit=at*tempo,lead=Math.min(hit,(e.court.review||g.floor===0) ? .82 : .73);
      cast.beats.push(hit);
      if(e.court.review)cast.pulses.push([hit,hit+live]);
      g.hazards.push({shape,...geo,hit,fxSlot,design:e.court,owner:e.id,wait:lead,delay:hit-lead,live,duration:live,lead});
      cast.end=Math.max(cast.end,hit+live);
    }
    api.rupture=(x,y,x2,y2,width,at)=>area('stroke',{x,y,x2,y2,width,terrain:'fault'},at,.33);
    api.lift=(x,y,at)=>area('disc',{x:clamp(x,60,420),y:clamp(y,55,244),r:19,terrain:'lift'},at,.29);
    api.disc=(x,y,r,at,live=.22,glide,travel)=>area('disc',{x,y,r,glide,travel},at,live);
    api.stroke=(x,y,x2,y2,width,at,live=.22,glide,travel)=>area('stroke',{x,y,x2,y2,width,glide,travel},at,live);
    api.arc=(x,y,orbit,angle,span,width,at,live=.22)=>area('arc',{x,y,orbit,angle,span,width},at,live);
    api.ring=(x,y,orbit,width,at,live=.22,glide,travel)=>area('ring',{x,y,orbit,width,glide,travel},at,live);
    api.shot=(x,y,angle,speed,at,options={})=>{
      const when=at*tempo;
      cast.events.push({kind:'shot',x:clamp(x,16,464),y:clamp(y,23,282),angle,speed,when,options});
      cast.end=Math.max(cast.end,when+.12);
    };
    api.glide=(x,y,at,duration)=>{
      const when=at*tempo;
      const glide={kind:'glide',sourceX:e.x,x:clamp(x,19,461),y:clamp(y,26,278),when,duration};
      cast.events.push(glide);
      cast.end=Math.max(cast.end,when+duration);
      return glide;
    };
    api.zone=z=>{cast.zones.push(z);cast.end=Math.max(cast.end,z.off)};
    move[1](api);
    if(cast.zones.length&&e.court.review){
      cast.visual={idx:e.court.review.index,origin:{x:e.x,y:e.y},floor:g.floor,released:[]};
    }
    cast.events.sort((a,b)=>a.when-b.when);
    cast.beats=[...new Set([...cast.beats,...cast.events.map(v=>v.when)])].sort((a,b)=>a-b);
    return cast;
  }
  function launch(g,e,v){
    if(v.kind==='glide'){
      const time=v.duration;
      v.sourceX=e.x;
      e.cast.motion={glide:v,vx:(v.x-e.x)/time,vy:(v.y-e.y)/time,left:time};return;
    }
    const opts=v.options,speed=v.speed*(1+.055*g.floor);
    g.hostile.push({x:v.x,y:v.y,vx:Math.cos(v.angle)*speed,vy:Math.sin(v.angle)*speed,
      curve:opts.curve||0,life:opts.life??4,bounces:opts.bounce||0,radius:opts.radius??3.5,design:e.court,owner:e.id});
  }
  function choose(g,e,ordinary){
    const turn=e.courtTurn||0;
    e.courtTurn=turn+1;
    if(e.court.review)return e.court.moves[turn%e.court.moves.length];
    const design=e.court.design;
    if(turn===0)return design.move;
    if(e.hp<=e.max*.5&&!e.gaveEncore){e.gaveEncore=true;return design.second}
    const period=e.court.index>=0?3:e.type==='boss'?5:2;
    if(turn%period===0)return e.gaveEncore&&turn%(period*2)===period?design.second:design.move;
    const candidates=ordinary.filter(move=>move!==design.move&&move!==design.second&&move!==e.lastCourtMove);
    const next=tactics.choose(g,candidates.length?candidates:ordinary);
    e.lastCourtMove=next;return next;
  }
  // Reserve enough ground to walk out after reading the tell. Test physical walls,
  // cover and the boss body using the same sliding collision as player movement.
  function hasWalkingExit(g,e,shape,distance){
    const p=g.player;
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8,dx=Math.cos(angle),dy=Math.sin(angle),probe={x:p.x,y:p.y};
      for(let moved=0;moved<distance;moved+=3){
        const step=Math.min(3,distance-moved);
        g.move(probe,dx*step,dy*step,6);
        if(Math.hypot(probe.x-e.x,probe.y-e.y)<e.r+6)break;
        if(!touches(shape,probe,8))return true;
      }
    }
    return false;
  }
  function riposte(g,e,cast){
    const {x,y}=g.player,a=Math.atan2(y-e.y,x-e.x);
    const design=e.court.design;
    const ux=Math.cos(a),uy=Math.sin(a);
    const floorBias=e.type==='boss'?0:g.floor===0?-3:g.floor===1?2:4;
    const size=design.reach+floorBias;
    let shape;
    if(design.counter==='stroke'){
      shape={shape:'stroke',x:x-ux*85,y:y-uy*85,x2:x+ux*85,y2:y+uy*85,width:size*1.8};
    }else if(design.counter==='arc'){
      shape={shape:'arc',x:x-32*ux,y:y-32*uy,orbit:35,angle:a,span:Math.PI*1.55,width:size*1.65};
    }else shape={shape:'disc',x,y,r:size};
    // Keep the original reach in open rooms. In pockets, narrow the marked
    // attack before it is shown; if no exit exists, only the aimed volley fires.
    const walk=Math.min(87,g.movementSpeed),thickness=shape.r||shape.width/2;
    const lead=Math.max(.85,.30+(thickness+10)/walk);
    const distance=walk*(lead-.30);
    let placed=hasWalkingExit(g,e,shape,distance);
    if(!placed){
      if(shape.r)shape.r*=.6;else shape.width*=.6;
      placed=hasWalkingExit(g,e,shape,distance);
    }
    if(placed)g.hazards.push({...shape,design:e.court,owner:e.id,wait:lead,lead,delay:0,live:.28,duration:.28});
    const volleyAt=cast.time+(placed?lead+.28+.62:.86);
    cast.aim=a;
    cast.beats=placed?[cast.time+lead,volleyAt]:[volleyAt];
    // Acquire a fresh target only when the floor strike finishes. From that moment
    // the arrows and the actual shots share the same fixed directions.
    if(placed)cast.volleyLock={when:cast.time+lead+.28,fire:volleyAt};
    else queueVolley(g,e,cast,volleyAt);
    cast.end=volleyAt+.32;cast.replied=true;
  }
  function queueVolley(g,e,cast,when){
    const pose=e.court.design.pose,angle=Math.atan2(g.player.y-e.y,g.player.x-e.x);
    const offsets=['pincer','cleave','antlers'].includes(pose)?[-.48,-.23,0,.23,.48]:
      ['float','wing','bloom','twirl'].includes(pose)?[-.65,-.32,0,.32,.65]:[-.26,0,.26];
    const curve=['coil','swing','wing'].includes(pose)?e.side*.31:0;
    cast.aim=angle;
    for(const offset of offsets)cast.events.push({kind:'shot',x:e.x,y:e.y,angle:angle+offset,speed:185,
      when,options:{life:1.55,curve}});
  }
  function advance(g,e,dt){
    const cast=e.cast;cast.time+=dt;
    if(cast.volleyLock&&cast.time>=cast.volleyLock.when){
      queueVolley(g,e,cast,cast.volleyLock.fire);cast.volleyLock=null;
    }
    while(cast.events.length&&cast.events[0].when<=cast.time)launch(g,e,cast.events.shift());
    const motion=cast.motion;
    if(motion){
      const elapsed=Math.min(motion.left,dt),t=elapsed*g.moveRate(e);
      // Split rapid glides so even the fastest lunge respects solid pots and walls.
      const steps=Math.max(1,Math.ceil(Math.hypot(motion.vx,motion.vy)*t/5));
      for(let i=0;i<steps;i++)if(g.moveRush(e,motion.vx*t/steps,motion.vy*t/steps))break;
      motion.glide.sourceX=e.x;
      motion.left-=elapsed;if(motion.left<=0)cast.motion=null;
    }
    if(cast.time>=cast.end){
      if(!e.court.review&&e.court.design&&!cast.replied&&(e.court.index>=0||e.type!=='boss'||g.floor===0)){riposte(g,e,cast);return}
      if(g.bossStage===cast)g.bossStage=null;
      e.cast=null;e.fire=e.court.index<0&&e.type==='boss'&&g.floor===0?.47:.74+(e.hp>e.max*.5?.16:0);
    }
  }
  function startCast(g,e,move){
    if(g.bossStage===e.cast)g.bossStage=null;
    e.cast=createCast(g,e,move);
    if(e.cast.zones.length)g.bossStage=e.cast;
    e.side*=-1;
    g.event('enemyShot');
  }
  const guardianLabels={scissors:'교차 가위날',charge:'돌진',bloom:'가시 개화',lattice:'뿌리 격자',furrow:'가시 고랑',wheel:'나선 가시탄'};
  function skillName(e){
    if(e.court?.design&&e.age<entranceTime)return e.court.design.call;
    if(e.cast?.replied)return e.cast.name+' · 반격';
    if(e.cast)return e.cast.name;
    if(!(e.wind>0||e.echo>0||e.aftershot||e.charge>0||e.slide>0||e.repeat>0))return '';
    return (e.profile?null:guardianLabels[e.action])||foes.labels[e.action]||'';
  }
  function step(g,e,dt){
    if(!e.court||(!e.court.review&&!e.cast&&e.court.index<0))return false;
    if(e.cast)advance(g,e,dt);
    else if(!e.shield){
      if(e.attackDelay){e.fire+=e.attackDelay;e.attackDelay=0}
      e.fire-=dt;
      if(e.fire<=0){
        startCast(g,e,choose(g,e,e.court.moves));
      }else{
        const dir=tactics.direction(g,e),pace=g.enemySpeed(e,27+g.floor*4)*dt;
        g.move(e,dir.x*pace,dir.y*pace,e.r);
      }
    }
    if(Math.hypot(e.x-g.player.x,e.y-g.player.y)<e.r+5)g.hurt('contact',e);
    return true;
  }
  const entranceTime=1.32;
  function retireShelves(g,owner){
    const groups=new Set([g.beds,g.room?.props,g.emotion?.original]);
    for(const props of groups){
      if(!props)continue;
      for(let k=props.length-1;k>=0;k--){
        const p=props[k];if(!p.courtShelf||!(p.until<=g.clock||owner===p.owner))continue;
        props.splice(k,1);g.room.revision++;g.navKey='';
      }
    }
  }
  function lift(g,h){
    if(g.roomEmotion==='sorrow'||g.beds.filter(b=>b.courtShelf).length>=2)return;
    const b={kind:'stone',x:h.x-12,y:h.y-8,w:24,h:16,hp:Infinity,max:Infinity,content:null,
      seed:h.owner,owner:h.owner,design:h.design,courtShelf:true,until:g.clock+4.2};
    const near=(p,r)=>Math.hypot(Math.max(b.x-p.x,0,p.x-b.x-b.w),Math.max(b.y-p.y,0,p.y-b.y-b.h))<r;
    if(near(g.player,17)||g.enemies.some(e=>near(e,e.r+5))||g.beds.some(p=>
      p.x<b.x+b.w+19&&p.x+p.w>b.x-19&&p.y<b.y+b.h+19&&p.y+p.h>b.y-19))return;
    g.beds.push(b);g.room.revision++;g.navKey='';
  }
  function impactTerrain(g,h){
    if(h.spent||!h.terrain)return;
    h.spent=true;
    if(h.terrain==='lift'){lift(g,h);return}
    if(g.roomEmotion!=='sorrow'){
      for(const p of [...g.beds]){
        if(Number.isFinite(p.hp)&&touches(h,{x:p.x+p.w/2,y:p.y+p.h/2},Math.min(p.w,p.h)*.45))g.breakProp(p,p.hp);
      }
    }
    g.faults.push({x:h.x,y:h.y,x2:h.x2,y2:h.y2,width:h.width,duration:h.duration,at:g.clock,owner:h.owner,design:h.design});
    if(g.faults.length>8)g.faults.shift();
  }
  function interrupt(g,e){
    if(!e.court)return;
    if(g.bossStage===e.cast)g.bossStage=null;
    retireShelves(g,e.id);e.cast=null;g.hazards=g.hazards.filter(h=>!h.design||h.owner!==e.id);
    for(const b of g.hostile)if(b.design&&b.owner===e.id)b.life=0;
  }
  return {roster,identity,touches,step,startCast,interrupt,createCast,skillName,choose,entranceTime,retireShelves,impactTerrain};
})();
if(typeof module!=='undefined')module.exports=ThornCourt;
