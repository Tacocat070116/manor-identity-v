'use strict';
const ThornBossStage=(()=>{
  const pi=Math.PI,tau=2*pi,cap=n=>Math.max(0,Math.min(1,n)),ease=n=>1-(1-n)**3;
  const pulse=(p,when,width)=>Math.max(0,1-Math.abs(p-when)/width);
  // Directed staging in atlas order. Horizontal travel, entrance height, twist and landing beat.
  const cues=[
    [-12,11,-.34,.54],[9,28,.26,.68],[0,16,-.20,.65],[-22,10,-.18,.56],[4,32,.13,.57],
    [-12,31,-.12,.69],[18,41,-.28,.59],[-33,7,.75,.52],[2,23,-.16,.53],[35,30,-.29,.73],
    [-18,24,.16,.68],[0,39,-.16,.52],[-5,27,.13,.72],[21,22,-.42,.58],[-12,31,-.25,.64],
    [18,27,.78,.72],[-40,8,-.22,.55],[-12,18,.37,.61],[27,5,-.58,.57],[6,32,.24,.68],
    [-23,23,.27,.74],[0,24,-.12,.69],[16,29,.49,.58],[-6,43,-.30,.64],[4,36,-.09,.57],
    [-25,14,-.32,.56],[-12,33,.25,.65],[24,44,.38,.62],[-45,13,-.15,.59],[3,30,.47,.72],
    [-8,21,-.23,.61],[19,26,.37,.68],[3,29,-.19,.59],[22,18,-.36,.52],[-23,18,.36,.65],
    [3,21,-.29,.68],[-10,35,-.19,.72],[0,27,.24,.63],[0,18,.08,.58]
  ];
  const strikeCell=84,framesPerStrike=7,atlasColumns=14;
  // Windup and recovery are measured either side of the actual damage/launch
  // beat. A heavy windup holds the raised weapon; contact is a distinct drawing.
  const timing={
    heavy:[.68,.36],quick:[.47,.26],wing:[.56,.32],cast:[.59,.31]
  };
  const timingByPose={hammer:'heavy',cleave:'heavy',charge:'heavy',antlers:'heavy',
    bite:'quick',pincer:'quick',twirl:'quick',wing:'wing',bound:'wing',stilt:'wing'};
  const secondaryActions=new Set(['fan','lattice','spiral','ring','cross','fork','recoil','wheel','bank','flare']);
  function strikeFrame(e,still){
    if(!e.court?.design||e.age<ThornCourt.entranceTime)return -1;
    const cast=e.cast,[gather,recover]=timing[timingByPose[e.court.design.pose]||'cast'];
    let until=Infinity,since=Infinity,alternate=false,releaseIndex=-1;
    if(cast){
      for(const [i,at] of (cast.beats||[]).entries()){
        if(at>cast.time+1e-8){until=at-cast.time;break}
        since=Math.max(0,cast.time-at);releaseIndex=i;
      }
      const move=e.court.moves.findIndex(([name])=>name===cast.name);
      alternate=move>=0&&move%2===1;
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
  function pose(e,t,still){
    const id=e.court,kind=id.design.pose,act=id.design.entrance;
    const [travel,height,twist,beat]=cues[id.slot],p=cap(e.age/ThornCourt.entranceTime);
    const approach=1-ease(cap(p/beat)),landing=pulse(p,beat+.055,.115),arrival=p<1;
    const cycle=still?0:t*(e.stepping?7:3.6)+id.slot*.76;
    const step=still?0:Math.sin(cycle),swim=still?0:Math.sin(cycle*.62);
    let x=0,y=0,sx=1,sy=1,roll=0,bend=0,spread=0;
    switch(kind){
      case 'wing':spread=.13*step;bend=.045*swim;y=-2*Math.abs(step);break;
      case 'float':case 'bloom':spread=.055*swim;y=-2-2*swim;sy+=.024*step;break;
      case 'coil':bend=.12*step;roll=.04*swim;break;
      case 'stilt':bend=.06*swim;spread=.055*step;y=-Math.abs(step)*2;break;
      case 'twirl':roll=.09*swim;break;
      case 'swing':roll=.055*swim;break;
      case 'pincer':case 'antlers':spread=.045*step;break;
      case 'charge':case 'bite':x=step;bend=.025*step;break;
      case 'bound':y=-Math.abs(step)*(e.stepping?6:2);break;
      case 'pulse':sx+=.04*Math.max(0,step);sy+=.04*Math.max(0,step);break;
      default:spread=.035*step;
    }
    if(arrival){
      x+=travel*approach;roll+=twist*approach;
      if(['grow','burrow','ember','pulse'].includes(act)){sy*=1-.85*approach;y+=3*approach}
      else if(['brake','roll','glide'].includes(act)){x+=travel*approach*.48;y-=height*approach*.45}
      else y-=height*approach;
      if(['unfold','scissor','prism','castle'].includes(act))sx*=1-.68*approach;
      sy-=.13*landing;sx+=.11*landing;spread+=.16*landing;
    }
    if(still)return {x:0,y:0,sx:1,sy:1,roll:0,bend:0,spread:0,alpha:1};
    return {x,y,sx,sy,roll,bend,spread,alpha:arrival?.40+.60*ease(p):1};
  }
  // Painted extents exclude transparent padding around each 60px square.
  const cell=60,ink={mini:40,mid:45,boss:54};
  const spriteSize=id=>id.design.size*(cell*15/16)/ink[id.rank];
  // Highest painted pixel above the foot pivot across both attack tracks in this atlas row.
  const strikeHeadroom=[46,44,45,38,45,48,55,48,52,48,56,51,50,51,54,51,45,51,50,47,62,60,62,61,58,65,62,65,57,62,41,42,44,49,52,46,71,61,61];
  function headroom(id){return Math.max(id.design.size,Math.ceil(strikeHeadroom[id.slot]*spriteSize(id)/cell))}
  function body(c,e,t,still,sheet,strikes,frame=-1,flip=false){
    const id=e.court,size=spriteSize(id);
    if(frame>=0&&strikes?.complete!==false&&(strikes?.width===atlasColumns*strikeCell||strikes?.width===strikeCell)){
      // The source illustration is 60px, with 12px of overdraw on all sides.
      // The feet use the same anchor as the idle sprite even in a wide swing.
      const row=strikes.height===strikeCell?0:id.slot,column=strikes.width===strikeCell?0:frame,scale=size/cell;
      const extent=Math.round(strikeCell*scale);
      c.save();c.translate(Math.round(e.x),Math.round(e.y+e.r*.75));if(flip)c.scale(-1,1);
      c.drawImage(strikes,column*strikeCell,row*strikeCell,strikeCell,strikeCell,
        -Math.round(42*scale),-Math.round(72*scale),extent,extent);
      c.restore();return;
    }
    if(!sheet?.width||sheet.complete===false)return;
    const ax=id.slot%8*cell,ay=Math.floor(id.slot/8)*cell;
    const q=pose(e,t,still);
    c.save();c.globalAlpha*=q.alpha;c.translate(Math.round(e.x+q.x),Math.round(e.y+e.r*.75+q.y));
    if(flip)c.scale(-1,1);c.rotate(q.roll);c.scale(q.sx,q.sy);
    // Contiguous scan bands keep the feet planted while the upper silhouette twists or opens.
    for(let j=0;j<12;j++){
      const y0=Math.round((j/12-1)*size),y1=Math.round(((j+1)/12-1)*size);
      const k=(j+.5)/12,w=Math.round(size*(1+q.spread*Math.sin(k*pi))),offset=q.bend*size*(1-k)**2;
      c.drawImage(sheet,ax,ay+j*(cell/12),cell,cell/12,Math.round(-w/2+offset),y0,w,y1-y0);
    }
    c.restore();
  }
  function line(c,points,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.stroke();
  }
  function seal(c,style,x,y,size,angle){ThornBossEffects.stamp(c,style,x,y,size,angle)}
  function arrival(c,e,still){
    const p=cap(e.age/ThornCourt.entranceTime);
    if(p>=1)return;
    const id=e.court,{ink,light}=ThornBossEffects.style(id),act=id.design.entrance;
    const s=ThornBossEffects.style(id),r=id.design.size*.48,beat=cues[id.slot][3];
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
        const k=1-ease(t);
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
  function curtain(c,mark,still,sheet,hitMask){
    const id=mark.design,p=cap(1-mark.life/.6),size=spriteSize(id);
    const sx=(id.slot%8)*cell,sy=Math.floor(id.slot/8)*cell;
    const foot=mark.y+4+mark.radius*.75,s=ThornBossEffects.style(id);
    if(!sheet?.naturalWidth)return;
    c.save();c.globalAlpha=(1-p)*.72;
    if(!still)for(let k=0;k<5;k++){
      const v=(k-2)*p,off=v*7,top=foot-size+k*size/5;
      const first=Math.round(k*cell/5),last=Math.round((k+1)*cell/5);
      c.drawImage(sheet,sx,sy+first,cell,last-first,Math.round(mark.x-size/2+off),Math.round(top-p*8+v*v*3),size,Math.ceil(size/5));
    }
    const flash=cap((mark.life-(.6-.19))/.19);
    if(flash&&hitMask?.width){
      c.globalAlpha=.82*flash;
      c.drawImage(hitMask,sx,sy,cell,cell,Math.round(mark.x-size/2),Math.round(foot-size),size,size);
    }
    c.globalAlpha=1-p;seal(c,s,mark.x,foot-size*.39,14+7*p,0);c.restore();
  }
  function rim(c,h,id,player,boss){
    // Only redraw the section the combatants could have covered in the foreground.
    const occluded=new Path2D();
    occluded.ellipse(player.x,player.y-7,13,19,0,0,tau);
    if(boss){
      const size=boss.court.design.size;
      occluded.moveTo(boss.x+size*.54,boss.y-size*.31);
      occluded.ellipse(boss.x,boss.y-size*.31,size*.54,size*.58,0,0,tau);
    }
    c.save();c.clip(occluded);ThornBossEffects.rim(c,h,id,true);c.restore();
  }
  return {strikeFrame,headroom,body,arrival,curtain,rim};
})();
