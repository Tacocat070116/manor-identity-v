'use strict';
const ThornFoes=(()=>{
  const {W,H}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  const Mime=typeof module==='undefined'?ThornMime:require('./mime.js');
  const Tactics=typeof module==='undefined'?ThornTactics:require('./tactics.js');
  // Each row owns its silhouette, movement, toughness, and three-action repertoire.
  // Each floor has 20 art IDs. Preserve the original 54 attack timings.
  const fieldGuide=[
    ['이끼벌레','stalk',5,'jab fan hop'],['가시딱정벌레','guard',7,'dash jab cross'],['등불나방','fly',4,'drift fan flare'],
    ['씨앗포대','perch',6,'fan burst mine'],['갈퀴뿌리','stalk',7,'fork hook jab'],['유리달팽이','guard',8,'bank mine fan'],
    ['바늘말벌','fly',5,'dash burst drift'],['포자갓','perch',6,'mortar ring mine'],['버들인형','flank',7,'cross recoil fork'],
    ['장미사마귀','flank',6,'hook dash fan'],['방울박쥐','fly',5,'ring drift burst'],['잎사귀 의태충','skate',7,'hop fork recoil'],
    ['도토리뿔벌레','guard',8,'dash trail cross'],['꽃가루 요정','fly',5,'spiral flare fork'],['찔레거미','flank',6,'mine hook pincer'],
    ['덩굴왜가리','perch',7,'rail hop jab'],['접목 사냥개','stalk',8,'dash hook pincer'],['끈끈이꽃','perch',7,'fork mortar spiral'],
    ['방울꽃여우','flank',6,'hook dash fork'],['민들레비행선','fly',5,'drift spiral flare'],
    ['관로거머리','stalk',6,'hook trail jab'],['청동집게','guard',9,'pincer cross dash'],['거품해파리','fly',6,'ring spiral mine'],
    ['전류뱀장어','skate',7,'rail hook drift'],['갈대궁수','perch',6,'rail burst fan'],['밸브달팽이','guard',9,'bank cross mortar'],
    ['물결소금쟁이','skate',6,'drift hop fork'],['잠수종','guard',9,'ring mortar recoil'],['구리도롱뇽','flank',7,'trail bank jab'],
    ['수련포대','perch',7,'mortar pincer burst'],['잠긴 등롱','fly',6,'flare bank spiral'],['양수두꺼비','stalk',8,'hop mortar fan'],
    ['쇠사슬고기','skate',7,'hook rail pincer'],['진주조개','guard',9,'recoil fan bank'],['수문갈매기','fly',6,'dash mortar drift'],
    ['물먹은 꼭두각시','flank',8,'cross fork trail'],['이끼물레','skate',8,'bank ring dash'],['밀물난초','perch',8,'spiral burst pincer'],
    ['수차해마','skate',7,'bank trail fork'],['소라등게','guard',9,'pincer recoil cross'],
    ['잿빛진드기','stalk',6,'hop hook trail'],['뼈날개나방','fly',7,'spiral drift rail'],['관뚜껑새싹','guard',9,'mine cross fork'],
    ['불씨개미','flank',7,'trail burst flare'],['대리석 눈동자','perch',8,'rail bank ring'],['밀랍거미','flank',7,'mine pincer hop'],
    ['뿌리사슴','stalk',10,'dash fork mortar'],['수의박쥐','fly',7,'hook flare drift'],['납골항아리','guard',10,'recoil mortar mine'],
    ['묘지백합','perch',8,'flare rail spiral'],['철문지기','guard',10,'cross dash rail'],['잿불살무사','skate',7,'hook bank trail'],
    ['창백한 종','fly',8,'ring recoil flare'],['유물좀벌레','stalk',8,'jab mine dash'],['장막거미','flank',9,'pincer rail fork'],
    ['황혼까마귀','fly',7,'burst dash spiral'],['빈 갑옷','guard',11,'rail recoil hook'],['일식화','perch',9,'spiral ring cross'],
    ['초혼등가오리','fly',7,'drift spiral ring'],['가시석룡','guard',10,'dash trail mortar']
  ];
  const CHAMPIONS=[
    ['온실의 갑각왕','guard',148,'dash ring mortar fork trail'],['사슬집게 대장','guard',291,'pincer hook mine rail recoil'],['뿌리뿔 군주','stalk',434,'trail cross hop flare ring'],
    ['전정의 사마귀','flank',153,'hook fork rail burst drift'],['수차뱀장어','skate',294,'bank spiral trail pincer dash'],['잿불 향로지기','perch',459,'flare mortar pincer cross recoil']
  ];
  const form=(row,index,rank='mob')=>({name:row[0],gait:row[1],hp:row[2],moves:row[3].split(' '),index,rank});
  const species=fieldGuide.map((r,i)=>{
    const floor=Math.floor(i/20),slot=i%20;
    return {...form(r,i),artId:i,cadence:slot<18?floor*18+slot:54+floor*2+slot-18};
  });
  const champions=CHAMPIONS.map((r,i)=>form(r,i,i<3?'mini':'mid'));
  const bud={...form(['뿌리 봉오리','perch',8,'jab fan burst'],-1),'rank':'bud'};
  const labels={jab:'바늘침',fan:'부채살',hop:'도약',dash:'직선 돌진',cross:'십자탄',drift:'옆걸음 사격',flare:'지연 개화',
    burst:'세 번 연사',mine:'포자 지뢰',fork:'갈래탄',hook:'굽은 돌진',bank:'도탄',mortar:'낙하 포자',ring:'고리탄',
    recoil:'반동 사격',spiral:'휘는 꽃가루',trail:'가시 자국',pincer:'협공탄',rail:'관통침'};
  const tau=Math.PI*2;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const movement={stalk:29,guard:17,fly:34,flank:30,skate:36,perch:12};
  function spread(a,count,step){return Array.from({length:count},(_,i)=>a+(i-(count-1)/2)*step)}
  function rays(e){
    const a=e.angle,elite=e.profile.rank==='mini'||e.profile.rank==='mid';
    const ringCount=e.type==='mid'?14:elite?12:7;
    switch(e.action){
      case 'cross':return [0,1,2,3].map(i=>a+i*tau/4);
      case 'ring':return Array.from({length:ringCount},(_,i)=>a+i*tau/ringCount);
      case 'spiral':return [a,a+tau/3,a-tau/3];
      case 'fan':return spread(a,elite?7:3,.23);
      case 'fork':return elite?[a-.48,a-.23,a+.23,a+.48]:[a-.28,a+.28];
      case 'recoil':return spread(a,3,.14);
      default:return [a];
    }
  }
  // A visual tag travels with a shot after the source dies or starts a different
  // cast. Never set a boss design on it: that would switch collision solvers.
  function fieldAction(e){
    return e.mobAction||(!e.court&&(e.type==='mob'||e.type==='bud')?e.action:null);
  }
  function warning(game,e,action=Tactics.choose(game,e.profile.moves)){
    const p=game.player,elite=e.profile.rank==='mini'||e.profile.rank==='mid';
    e.action=action;
    const opening=game.floor===0&&game.room.depth<=2;
    e.target=Tactics.lead(game,e,opening?.06:elite?.23:.14);
    e.angle=Math.atan2(e.target.y-e.y,e.target.x-e.x);
    const long=['rail','hop','dash','hook','trail','mortar','flare'].includes(e.action);
    e.wind=Tactics.windup((long?.82:.58)+(opening?.25:0)-(elite?.12:0));
    if(e.court&&['mortar','flare','hop'].includes(e.action))e.wind=Math.max(e.wind,.82);
    if(e.action==='hop'){const length=Math.min(d(e,p),elite?124:83);e.target={x:e.x+Math.cos(e.angle)*length,y:e.y+Math.sin(e.angle)*length}}
    if(['mortar','flare','hop','mine'].includes(e.action)){
      const center=e.action==='mine'?{x:(p.x+e.x)/2,y:(p.y+e.y)/2}:e.target;
      const count=e.action==='flare'?(elite?4:3):1;
      for(let i=0;i<count;i++){
        const x=clamp(center.x+(i?Math.cos(e.angle+i*2)*30:0),22,W-22),y=clamp(center.y+(i?Math.sin(e.angle+i*2)*30:0),29,H-25);
        const hazard={owner:e.id,mobAction:fieldAction(e),x,y,r:elite?18:13,delay:i*.23,wait:e.wind+(e.action==='mine'?.45:0),live:e.action==='mine'?1.45:.29};
        const placed=Tactics.groundSpike(game,hazard);
        if(e.action==='hop')e.landing=placed;
      }
    }
  }
  function bolt(game,e,a,speed,opts={}){
    game.hostile.push({owner:e.id,mobAction:fieldAction(e),x:e.x,y:e.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:5,...opts});
  }
  function release(game,e){
    e.wind=0;
    const a=e.angle,elite=e.profile.rank==='mini'||e.profile.rank==='mid',speed=(game.floor===0&&game.room.depth===1?73:86)+game.floor*13+(e.type==='mid'?47:elite?40:0);
    switch(e.action){
      case 'dash':case 'hook':case 'trail':
        e.charge=e.action==='hook'?.76:.6;e.chargeAge=0;e.dashAngle=a;e.trailTick=.1;break;
      case 'hop':{
        // Move along the warned route, stopping at the first solid obstacle.
        const len=d(e,e.target)*game.moveRate(e),steps=Math.ceil(len/4);
        for(let i=0;i<steps;i++){
          if(game.moveRush(e,Math.cos(a)*len/steps,Math.sin(a)*len/steps)){
            game.hazards=game.hazards.filter(h=>h!==e.landing);
            break;
          }
        }
        e.landing=null;
        break;
      }
      case 'mine':case 'mortar':case 'flare':break;
      case 'burst':bolt(game,e,a,speed);e.repeat=2;e.volleyWait=.18;break;
      case 'pincer':for(const sign of [-1,1]){
        const x=e.x-sign*Math.sin(a)*15,y=e.y+sign*Math.cos(a)*15;
        bolt(game,e,Math.atan2(e.target.y-y,e.target.x-x),speed,{x,y});
      }break;
      case 'fork':if(elite){for(const angle of rays(e))bolt(game,e,angle,speed*.9,{forkAfter:.4})}else bolt(game,e,a,speed*.9,{forkAfter:.4});break;
      case 'bank':bolt(game,e,a,speed*1.18,{bounces:elite?2:1});break;
      case 'rail':bolt(game,e,a,speed*1.85,{rail:true});break;
      case 'drift':bolt(game,e,a,speed);e.slide=.38;e.slideAngle=a+e.side*Math.PI/2;break;
      case 'recoil':for(const angle of rays(e))bolt(game,e,angle,speed);e.slide=.23;e.slideAngle=a+Math.PI;break;
      case 'spiral':for(const angle of rays(e))bolt(game,e,angle,speed*.86,{curve:.96*e.side});break;
      default:for(const angle of rays(e))bolt(game,e,angle,speed);
    }
    // Later volleys can cross the old gaps. Hold the new aim and show it before firing.
    const deep=game.floor>0||game.room.depth>=4;
    if(deep&&['fan','cross','ring'].includes(e.action)&&(elite||game.rng()<.5)){
      const angles=rays(e),offset=e.action==='fan'?.115:e.action==='ring'?Math.PI/angles.length:Math.PI/4;
      e.aftershot={wait:Tactics.windup(elite?.40:.55),angles:angles.map(a=>a+offset*e.side),speed:speed*.92};
    }
    e.side*=-1;
    const opening=game.floor===0&&game.room.depth<=2;
    e.fire=(e.type==='mid'?.46:elite?.52:opening?1.74:1.43)+((e.profile.cadence??e.profile.index)%4)*(elite?.035:.09)-game.floor*(elite?.08:.14);
    if(elite&&e.hp<e.max*.5)e.fire*=.75;
    game.event('enemyShot');
  }
  function walk(game,e,dt){
    if(e.profile.rank==='bud')return;
    if(!e.route||e.route.time<=game.clock)e.route={...Tactics.direction(game,e),time:game.clock+.17};
    const {x:ux,y:uy}=e.route,gait=e.profile.gait,flying=gait==='fly';
    const base=movement[gait]+(game.floor===0&&game.room.depth<=2?1:5)+game.floor*5;
    const pace=game.enemySpeed(e,base)*(e.type==='mid'?1.56:e.type==='mini'?1.45:1)*dt;
    if(flying){e.x=clamp(e.x+ux*pace,20,W-20);e.y=clamp(e.y+uy*pace,27,H-23)}
    else{
      const x=e.x,y=e.y;
      game.move(e,ux*pace,uy*pace,e.r);
      if(e.type!=='mob'||gait!=='stalk')return;
      if(!(ux||uy)){e.pursuitSample=null;return}
      // Count only consecutive frames spent trying to walk. A windup or
      // deliberate stop at melee range is not a blocked approach.
      let sample=e.pursuitSample;
      if(!sample||game.clock-sample.last>dt+1e-7){
        sample=e.pursuitSample={last:game.clock,elapsed:0,travel:0};
      }
      sample.last=game.clock;sample.elapsed+=dt;sample.travel+=Math.hypot(e.x-x,e.y-y);
      if(sample.elapsed>=.4-1e-7){
        if(sample.travel<1){e.bodyRouteUntil=game.clock+.8;e.route=null}
        sample.elapsed=0;sample.travel=0;
      }
    }
  }
  function step(game,e,dt){
    const p=game.player;
    if(e.charge>0){
      e.charge-=dt;e.chargeAge+=dt;
      if(e.action==='hook')e.dashAngle+=e.side*2.7*dt;
      const old={x:e.x,y:e.y},speed=game.enemySpeed(e,(e.profile.rank==='mob'?166:e.type==='mid'?254:242)+game.floor*7);
      if(game.moveRush(e,Math.cos(e.dashAngle)*speed*dt,Math.sin(e.dashAngle)*speed*dt))return;
      if(d(old,e)<.1)e.charge=0;
      if(e.action==='trail'&&(e.trailTick-=dt)<=0){e.trailTick=.18;Tactics.groundSpike(game,{owner:e.id,mobAction:fieldAction(e),x:e.x,y:e.y,r:9,wait:Tactics.windup(.42),live:.7})}
    }else if(e.slide>0){e.slide-=dt;const travel=game.enemySpeed(e,88)*dt;game.moveRush(e,Math.cos(e.slideAngle)*travel,Math.sin(e.slideAngle)*travel)}
    else if(e.aftershot){
      const follow=e.aftershot;
      if((follow.wait-=dt)<=0){
        for(const angle of follow.angles)bolt(game,e,angle,follow.speed);
        e.aftershot=null;game.event('enemyShot');
      }
    }else if(e.repeat>0){
      if((e.volleyWait-=dt)<=0){bolt(game,e,e.angle,85+game.floor*13);e.repeat--;e.volleyWait=.18}
    }else if(e.wind>0){
      e.wind-=dt;if(e.wind<=0)release(game,e);
    }else{
      e.fire-=dt;
      if(e.attackDelay){e.fire+=e.attackDelay;e.attackDelay=0}
      const opening=game.floor===0&&game.room.depth<=2;
      const limit=opening?game.room.depth:3+game.floor;
      const busy=()=>game.enemies.filter(o=>o!==e&&o.hp>0&&(o.wind>0||o.charge>0||o.repeat>0||o.aftershot)).length;
      if(e.fire<=0&&game.clock>=game.nextAttackCue&&busy()<Math.max(1,limit)){
        const action=game.chooseEnemyAttack(e,e.profile.moves);
        if(action){
          const ignoresCover=['mortar','flare','mine','rail','bank'].includes(action);
          if(!ignoresCover&&!game.reaches(e)&&e.type!=='bud'){
            walk(game,e,dt);e.fire=.32;return;
          }
          warning(game,e,action);
        }
        game.nextAttackCue=game.clock+(opening?.24:.19-game.floor*.025);
      }
      else walk(game,e,dt);
    }
    if(d(e,p)<e.r+5)game.hurt('contact',e);
  }
  function projectile(game,b,dt,overlaps){
    const x=b.x,y=b.y;
    if(b.curve){const a=Math.atan2(b.vy,b.vx)+b.curve*dt,s=Math.hypot(b.vx,b.vy);b.vx=Math.cos(a)*s;b.vy=Math.sin(a)*s}
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    const w=game.emotion?.wall;
    if(w&&Mime.interceptProjectile(game,b,x,y))return;
    if(b.forkAfter&&((b.forkAfter-=dt)<=0)){
      const a=Math.atan2(b.vy,b.vx),s=Math.hypot(b.vx,b.vy);
      for(const sign of [-1,1])bolt(game,b,a+sign*.28,s,{owner:b.owner});b.life=0;return;
    }
    const prop=!b.rail&&game.beds.find(o=>overlaps(b.x,b.y,b.radius??2,o));
    const wallX=b.x<15||b.x>W-15,wallY=b.y<22||b.y>H-17;
    if(prop||wallX||wallY){
      if(b.bounces>0){
        if(wallX||(prop&&overlaps(b.x,y,b.radius??2,prop)))b.vx=-b.vx;
        if(wallY||(prop&&!overlaps(b.x,y,b.radius??2,prop)))b.vy=-b.vy;
        b.x=x;b.y=y;b.bounces--;
      }else b.life=0;
    }else if(d(b,game.player)<4+(b.radius??3.5)&&(!w||(b.x-w.x)*(game.player.x-w.x)>0)){
      game.hurt('projectile',b);b.life=0;
    }
  }
  return {species,champions,bud,labels,rays,step,warning,release,projectile};
})();
if(typeof module!=='undefined')module.exports=ThornFoes;
