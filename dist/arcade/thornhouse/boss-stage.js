'use strict';
const ThornBossStage=(()=>{
  const pi=Math.PI,tau=2*pi,cap=n=>Math.max(0,Math.min(1,n));
  // Fraction of the introduction at which the ground emblem breaks open.
  const arrivalBeats=[.54,.68,.65,.56,.57,.69,.59,.52,.53,.73,.68,.52,.72,
    .58,.64,.72,.55,.61,.57,.68,.74,.69,.58,.64,.57,.56,.65,.62,.59,.72,
    .61,.59,.56,.52,.65,.68,.57,.62,.58];
  const nativeCells={mini:40,mid:42,boss:52};
  const nativeCell=id=>nativeCells[id.rank];
  const strikeCell=52,framesPerStrike=7,atlasColumns=14;
  // Windup and recovery are measured either side of the actual damage/launch
  // beat. A heavy windup holds the raised weapon; contact is a distinct drawing.
  const timing={
    heavy:[.68,.36],quick:[.47,.26],wing:[.56,.32],cast:[.59,.31]
  };
  const timingByPose={hammer:'heavy',cleave:'heavy',charge:'heavy',antlers:'heavy',
    bite:'quick',pincer:'quick',twirl:'quick',wing:'wing',bound:'wing',stilt:'wing'};
  const secondaryActions=new Set(['fan','lattice','spiral','ring','cross','fork','recoil','wheel','bank','flare']);
  // Indices of additional body strikes in the two signature scores. The first
  // release always has a gesture. A travelling wave, ricochet or falling piece
  // of scenery keeps its original warning and damage without rewinding the actor.
  const followThroughs={
    '해시계의 낙침':[2], '래칫 파쇄기':[1], '재단사의 가위질':[1,2],
    '꺼진 가마 폭발':[3], '금 간 반사면':[1], '무너진 직조대':[3],
    '산산이 부서진 무도장':[1,2,3], '탈선 전복':[2], '심해의 함몰구':[3],
    '꺾인 부채뼈':[4], '추락하는 쌍성':[3], '끊어진 무대장치':[2],
    '벼락의 종지부':[3], '쌍닻 견인':[2], '전정선 절개':[1],
    '재의 진자':[1,2], '심실 전복':[3],
    '역수 전정':[1,2], '회수되는 닻':[2], '최후의 체크':[3],
    '마지막 포앵트':[2], '깨어진 음차':[3], '닫히는 갑문':[2]
  };
  const gestureCache=new WeakMap(),noBeats=[];
  function bodyBeats(e){
    const cast=e.cast;
    if(!cast?.beats?.length)return noBeats;
    if(cast.replied)return cast.beats;
    const design=e.court.design;
    if(cast.name!==design.move[0]&&cast.name!==design.second[0]){
      return ThornBossPhrasing.bodyTrack(cast)?.beats||cast.beats;
    }
    const cached=gestureCache.get(cast);
    if(cached)return cached;
    const accents=followThroughs[cast.name]||[];
    const beats=[cast.beats[0],...accents.filter(i=>i<cast.beats.length).map(i=>cast.beats[i])];
    gestureCache.set(cast,beats);
    return beats;
  }
  function strikeFrame(e,still){
    if(!e.court?.design||e.age<ThornCourt.entranceTime)return -1;
    const cast=e.cast,[gather,recover]=timing[timingByPose[e.court.design.pose]||'cast'];
    let until=Infinity,since=Infinity,alternate=false,releaseIndex=-1;
    if(cast){
      const beats=bodyBeats(e);
      for(let i=0;i<beats.length;i++){
        const at=beats[i];
        if(at>cast.time+1e-8){until=at-cast.time;break}
        since=Math.max(0,cast.time-at);releaseIndex=i;
      }
      for(let i=1;i<e.court.moves.length;i+=2){
        if(e.court.moves[i][0]===cast.name){alternate=true;break}
      }
    }else{
      if(e.wind>0)until=e.wind;
      else if(e.echo>0)until=e.echo;
      else if(e.aftershot)until=e.aftershot.wait;
      else if(e.repeat>0)until=e.volleyWait;
      since=e.age-(e.legacyStrikeAge??-Infinity);
      alternate=secondaryActions.has(e.action);
    }
    // Give a close-spaced combo both a contact and a fresh anticipation; do
    // not restart the entire long windup on every note of a rapid volley.
    const gap=since+until,recovery=Math.min(recover,gap*.43);
    const windup=Math.min(gather,gap-recovery);
    let frame=-1,beatIndex=releaseIndex;
    if(since<=recovery&&recovery>0){
      const f=since/recovery;
      frame=still?4:f<.28?4:f<.62?5:6;
    }else if(until<=windup&&windup>0){
      const f=1-until/windup;
      frame=still?2:f<.22?0:f<.52?1:f<.87?2:3;
      beatIndex++;
    }else if(e.charge>0||e.slide>0||cast?.motion){
      frame=5;
    }
    if(frame<0)return -1;
    // The marked counter and the freshly aimed volley are distinct gestures.
    if(cast?.replied)alternate=beatIndex===cast.beats.length-1;
    return frame+(alternate?framesPerStrike:0);
  }
  // Highest painted pixel above the foot pivot across all poses, in court slot order.
  const strikeHeadroom=[35,38,38,38,38,37,37,30,38,35,40,37,37,36,36,39,35,37,34,36,49,49,44,44,45,44,44,47,44,48,36,31,38,32,38,38,45,46,50];
  function headroom(id){
    if(id.review)return nativeCell(id);
    return typeof ThornBossMotion==='undefined'?strikeHeadroom[id.slot]:ThornBossMotion.profile(id).head;
  }
  function body(c,e,t,still,sheet,strikes,frame=-1,flip=false){
    const id=e.court;
    let source=sheet,x=(id.slot%8)*strikeCell,y=Math.floor(id.slot/8)*strikeCell;
    if(frame>=0&&strikes?.complete!==false&&(strikes?.width===atlasColumns*strikeCell||strikes?.width===strikeCell)){
      source=strikes;
      x=strikes.width===strikeCell?0:frame*strikeCell;
      y=strikes.height===strikeCell?0:id.slot*strikeCell;
    }else if(!sheet||sheet.complete===false||sheet.width!==8*strikeCell||sheet.height!==5*strikeCell)return;
    // The compact neutral sheet is an exact copy of the first playable cel.
    // Loading a rank must not move a planted foot or lower a floating body.
    c.save();c.translate(Math.round(e.x),Math.round(e.y+e.r*.75));if(flip)c.scale(-1,1);
    c.drawImage(source,x,y,strikeCell,strikeCell,-strikeCell/2,1-strikeCell,strikeCell,strikeCell);
    c.restore();
  }
  function line(c,points,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.stroke();
  }
  function seal(c,style,x,y,size,angle){ThornBossEffects.stamp(c,style,x,y,size,angle)}
  function arrival(c,e,still){
    if(e.court.review)return;
    const p=cap(e.age/ThornCourt.entranceTime);
    if(p>=1)return;
    const id=e.court,{ink,light}=ThornBossEffects.style(id),act=id.design.entrance;
    const s=ThornBossEffects.style(id),r=nativeCell(id)*.52,beat=arrivalBeats[id.slot];
    const beatWave=cap((p-beat)/(.98-beat)),t=still?.64:p;
    c.save();c.translate(e.x,e.y+e.r*.65);c.lineJoin='round';c.globalAlpha=.79*(1-cap((p-.77)/.23));
    c.scale(1,.52);
    if(['dial','orbit','bell','pulse'].includes(act)){
      const axes=act==='orbit'?2:1;
      for(let i=0;i<axes;i++){c.save();c.rotate(i*.7-.35);c.strokeStyle=ink;c.lineWidth=2;c.beginPath();c.ellipse(0,0,r,r*(i?.44:.85),0,0,tau);c.stroke();c.restore()}
      for(let i=0;i<8;i++){
        const a=i*pi/4+t*.24,co=Math.cos(a),si=Math.sin(a);
        line(c,[[co*r*.85,si*r*.85],[co*r,si*r]],light,i%2===0?2:1);
      }
      if(act==='dial')line(c,[[0,0],[r*.85*Math.cos(t*pi*1.4),r*.85*Math.sin(t*pi*1.4)]],light,2);
    }else if(['brake','glide','chain','spool'].includes(act)){
      for(const z of [-1,1]){
        const k=(1-t)**3;
        line(c,[[-r-12*k,z*12],[0,z*10],[r+12*k,z*12]],ink,3);
        for(let i=0;i<4;i++){const x=(i/3-.5)*r*1.65+k*5;
          line(c,[[x-3,z*13],[x,z*9],[x+3,z*13]],light,1)}
      }
    }else if(['prism','scissor','unfold','castle'].includes(act)){
      for(let i=0;i<4;i++){
        const a=i*pi/2+pi/4,co=Math.cos(a),si=Math.sin(a),k=r*(1.07-.27*t);
        line(c,[[co*k,si*k],[co*(k+8)-si*5,si*(k+8)+co*5],[co*(k+14),si*(k+14)]],light,2);
      }
    }else{
      for(let i=0;i<6;i++){
        const a=i*tau/6+id.slot*.37,co=Math.cos(a),si=Math.sin(a),d=r*(.65+.34*t);
        line(c,[[co*r*.27,si*r*.27],[co*d*.7-si*4,si*d*.7+co*4],[co*d,si*d]],ink,3);
        line(c,[[co*d*.7-si*4,si*d*.7+co*4],[co*d,si*d]],light,1);
      }
    }
    if(!still&&beatWave>0&&beatWave<1){c.globalAlpha*=1-beatWave;c.strokeStyle=light;c.lineWidth=2;c.beginPath();c.ellipse(0,0,r*(.55+beatWave*.75),r*(.48+beatWave*.72),0,0,tau);c.stroke()}
    c.restore();
    c.save();c.globalAlpha=.82*(1-cap((p-.70)/.30));
    seal(c,s,e.x,e.y+e.r*.74,Math.round(12+7*Math.sin(t*pi)),0);
    c.restore();
  }
  function curtain(c,mark){
    if(mark.design.review)return;
    // The dying boss remains in its own world layer. Only its emblem is in
    // the effects layer, above spells and terrain.
    const id=mark.design,p=cap(1-mark.life/.6),foot=mark.y+4+mark.radius*.75;
    c.save();c.globalAlpha=(1-p)*.7;
    seal(c,ThornBossEffects.style(id),mark.x,foot-headroom(id)*.47,14+7*p,0);c.restore();
  }
  function rim(c,h,id,player,boss){
    // Only redraw the section the combatants could have covered in the foreground.
    const occluded=new Path2D();
    ThornBossEffects.ellipseRows(occluded,player.x,player.y-7,13,19);
    if(boss){
      const size=nativeCell(boss.court);
      ThornBossEffects.ellipseRows(occluded,boss.x,boss.y-size*.31,size*.54,size*.58);
    }
    c.save();c.clip(occluded);ThornBossEffects.rim(c,h,id,true);c.restore();
  }
  return {nativeCell,strikeFrame,bodyBeats,headroom,body,arrival,curtain,rim};
})();
