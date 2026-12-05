'use strict';
const ThornCourt=(()=>{
  const {seeded,FLOORS}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const tactics=typeof module==='undefined'?ThornTactics:require('./tactics.js');
  const foes=typeof module==='undefined'?ThornFoes:require('./menagerie.js');
  const scores=typeof module==='undefined'?{mini:ThornMiniScores,mid:ThornMidScores,boss:ThornMainScores}:
    {mini:require('./mini-scores.js'),mid:require('./mid-scores.js'),boss:require('./main-scores.js')};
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
    return {rank,index,floor,name,profile,moves:original?[signatures[rank][floor]]:scores[rank][index].moves};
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
    const cast={time:0,end:0,events:[],motion:null,name:move[0]};
    const angry=e.hp<=e.max*.5,tempo=1-.035*g.floor;
    const api={x:e.x,y:e.y,px:g.player.x,py:g.player.y,aim:Math.atan2(g.player.y-e.y,g.player.x-e.x),
      floor:g.floor,turn:e.side,angry};
    function area(shape,geo,at,live){
      const hit=at*tempo,lead=Math.min(hit,.73+(g.floor===0?.09:0));
      g.hazards.push({shape,...geo,design:e.court,owner:e.id,wait:lead,delay:hit-lead,live,lead});
      cast.end=Math.max(cast.end,hit+live);
    }
    api.disc=(x,y,r,at,live=.22,glide)=>area('disc',{x,y,r,glide},at,live);
    api.stroke=(x,y,x2,y2,width,at,live=.22,glide)=>area('stroke',{x,y,x2,y2,width,glide},at,live);
    api.arc=(x,y,orbit,angle,span,width,at,live=.22)=>area('arc',{x,y,orbit,angle,span,width},at,live);
    api.ring=(x,y,orbit,width,at,live=.22,glide)=>area('ring',{x,y,orbit,width,glide},at,live);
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
    move[1](api);
    cast.events.sort((a,b)=>a.when-b.when);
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
  function advance(g,e,dt){
    const cast=e.cast;cast.time+=dt;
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
      e.cast=null;e.fire=(e.type==='mini'?.89:e.type==='mid'?.70:.61)-g.floor*.07-(e.hp<=e.max*.5?.12:0);
    }
  }
  function startCast(g,e,move){
    e.cast=createCast(g,e,move);
    e.side*=-1;
    g.event('enemyShot');
  }
  const guardianLabels={scissors:'교차 가위날',charge:'돌진',bloom:'가시 개화',lattice:'뿌리 격자',furrow:'가시 고랑',wheel:'나선 가시탄'};
  function skillName(e){
    if(e.cast)return e.cast.name;
    if(!(e.wind>0||e.echo>0||e.aftershot||e.charge>0||e.slide>0||e.repeat>0))return '';
    return (e.profile?null:guardianLabels[e.action])||foes.labels[e.action]||'';
  }
  function step(g,e,dt){
    if(!e.court||(!e.cast&&e.court.index<0))return false;
    if(e.cast)advance(g,e,dt);
    else if(!e.shield){
      if(e.attackDelay){e.fire+=e.attackDelay;e.attackDelay=0}
      e.fire-=dt;
      if(e.fire<=0){
        startCast(g,e,tactics.choose(g,e.court.moves));
      }else{
        const dir=tactics.direction(g,e),pace=g.enemySpeed(e,27+g.floor*4)*dt;
        g.move(e,dir.x*pace,dir.y*pace,e.r);
      }
    }
    if(Math.hypot(e.x-g.player.x,e.y-g.player.y)<e.r+5)g.hurt('contact',e);
    return true;
  }
  function interrupt(g,e){
    if(!e.court)return;
    e.cast=null;g.hazards=g.hazards.filter(h=>!h.design||h.owner!==e.id);
    for(const b of g.hostile)if(b.design&&b.owner===e.id)b.life=0;
  }
  return {roster,identity,touches,step,startCast,interrupt,createCast,skillName};
})();
if(typeof module!=='undefined')module.exports=ThornCourt;
