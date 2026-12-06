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
  function pose(e,t,still){
    const id=e.court,kind=id.design.pose,act=id.design.entrance;
    const [travel,height,twist,beat]=cues[id.slot],p=cap(e.age/ThornCourt.entranceTime);
    const approach=1-ease(cap(p/beat)),landing=pulse(p,beat+.055,.115),arrival=p<1;
    const cycle=still?0:t*(e.stepping?7:3.6)+id.slot*.76;
    const step=still?0:Math.sin(cycle),swim=still?0:Math.sin(cycle*.62);
    const cast=e.cast,phase=cast?.time||0;
    const wind=cast?Math.sin(pi*cap(phase/.83)):e.wind>0?.72:0;
    const release=cast?pulse(phase,.95,.22):e.charge>0?.85:0;
    const side=e.side||1;
    let x=0,y=0,sx=1,sy=1,roll=0,bend=0,spread=0;
    switch(kind){
      case 'wing':spread=.13*step+.14*wind;bend=.045*swim;y=-2*Math.abs(step);break;
      case 'float':case 'bloom':spread=.055*swim+.12*release;y=-2-2*swim;sy+=.024*step;break;
      case 'coil':bend=.12*step+.16*side*release;roll=.04*swim;break;
      case 'stilt':bend=.06*swim;spread=.055*step;y=-Math.abs(step)*2;break;
      case 'twirl':roll=.09*swim+.24*side*release;sx-=.14*Math.abs(step)*wind;break;
      case 'swing':roll=.055*swim-.13*side*wind+.18*side*release;break;
      case 'pincer':case 'antlers':spread=.045*step+.22*wind-.15*release;bend=.04*side*release;break;
      case 'charge':case 'bite':x=side*(7*release-3*wind);bend=side*(.14*release-.07*wind);break;
      case 'bound':y=-Math.abs(step)*(e.stepping?6:2)-5*wind;sy-=.08*release;break;
      case 'pulse':sx+=.04*Math.max(0,step);sy+=.04*Math.max(0,step);spread=.11*release;break;
      default:roll=side*(-.10*wind+.14*release);y=3*release;spread=.035*step;
    }
    sy+=.07*wind-.085*release;sx+=.05*release;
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
  function body(c,e,t,still,sheet){
    if(!sheet?.width||sheet.complete===false)return;
    const id=e.court,size=spriteSize(id),ax=id.slot%8*cell,ay=Math.floor(id.slot/8)*cell;
    const q=pose(e,t,still);
    c.save();c.globalAlpha*=q.alpha;c.translate(Math.round(e.x+q.x),Math.round(e.y+e.r*.75+q.y));
    c.rotate(q.roll);c.scale(q.sx,q.sy);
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
  // A local crown of material follows the boss's attack beat. It stays behind the
  // silhouette and never paints the center of a warning or the player's aim point.
  function mantle(c,e,still){
    const cast=e.cast,id=e.court;
    if(!cast||cast.replied||!id?.design)return;
    const big=cast.name===id.design.skill||cast.name===id.design.encore;
    if(!big)return;
    const q=still?.62:cast.time,arm=cap(q/.79),release=still?0:pulse(q,.98,.27);
    const s=ThornBossEffects.style(id),r=id.design.size*(.39+.09*release);
    const x=e.x,y=e.y-id.design.size*.29,n=cast.name===id.design.encore?7:5;
    c.save();c.translate(x,y);c.globalAlpha=(.35+.38*arm)*(1-cap((q-1.25)/.55));
    for(let i=0;i<n;i++){
      const a=pi+(i+.5)*pi/n,px=Math.cos(a)*r,py=Math.sin(a)*r*.87;
      c.save();c.translate(px,py);c.rotate(a+pi/2);const h=4+arm*7+(i%2?1:4)+release*4;
      c.strokeStyle=s.light;c.fillStyle=s.ink;c.lineWidth=1.4;
      c.beginPath();
      switch(s.palette){
        case 'root':case 'rose':
          c.moveTo(0,2);c.quadraticCurveTo(-8,-h*.32,-2,-h);c.quadraticCurveTo(5,-h*.64,0,2);c.fill();c.stroke();break;
        case 'water':case 'silk':
          c.moveTo(-2,3);c.bezierCurveTo(-8,-h*.5,6,-h*.6,0,-h);c.stroke();break;
        case 'brass':case 'iron':
          c.moveTo(-3,2);c.lineTo(-4,-h*.53);c.lineTo(-2,-h*.52);c.lineTo(0,-h);c.lineTo(3,-h*.5);c.lineTo(2,2);c.fill();c.stroke();break;
        case 'night':
          c.ellipse(0,-h*.57,2.8,4.3,0,0,tau);c.fill();c.stroke();c.fillStyle=s.light;c.fillRect(-.5,-h-2,1,2);break;
        case 'electric':
          line(c,[[0,3],[-3,-4],[1,-4],[-1,-h]],s.light,1.6);break;
        default:
          c.moveTo(0,3);c.lineTo(-4,-h*.43);c.lineTo(1,-h);c.lineTo(3,-h*.34);c.closePath();c.fill();c.stroke();
      }
      c.restore();
    }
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
  function fissure(c,f,t,still){
    const age=t-f.at,dx=f.x2-f.x,dy=f.y2-f.y,len=Math.hypot(dx,dy)||1;
    const nx=-dy/len,ny=dx/len,points=[],n=Math.max(3,Math.ceil(len/14));
    const style=ThornBossEffects.style(f.design);
    c.save();c.lineJoin='bevel';c.globalAlpha=Math.min(1,(2.6-age)*1.7);
    for(let i=0;i<=n;i++){const k=i/n,offset=i===0||i===n?0:Math.sin(i*7.8+f.owner)*2.5;
      points.push([f.x+dx*k+nx*offset,f.y+dy*k+ny*offset])}
    if(!still&&age<.48){
      const k=age/.48;
      for(let i=1;i<n;i+=2){
        const [x,y]=points[i],side=i%4===1?1:-1,lift=Math.sin(pi*k)*(5+i%4);
        c.fillStyle=style.ink;c.beginPath();c.moveTo(x-4,y+1);
        c.lineTo(x-3+nx*side*4,y-lift-2);c.lineTo(x+4+nx*side*5,y-lift);
        c.lineTo(x+5,y+1);c.closePath();c.fill();
        line(c,[[x-3+nx*side*4,y-lift-2],[x+4+nx*side*5,y-lift]],style.light,1.2);
      }
    }
    line(c,points,'#201926',4);line(c,points,age<.34?style.light:'#736469',1);
    for(let i=1;i<n;i+=3){
      const [x,y]=points[i],side=i%2?1:-1;
      line(c,[[x,y],[x+nx*side*6+dx/len*4,y+ny*side*6+dy/len*4],[x+nx*side*11,y+ny*side*11]],'#493e46',1);
      if(!still&&age<.42){const k=age/.42,lift=Math.sin(pi*k)*10;
        c.fillStyle=style.ink;c.fillRect(Math.round(x+nx*side*k*9),Math.round(y-lift+ny*side*k*9),3,2)}
    }
    c.restore();
  }
  function shelf(c,b,t,still){
    const age=4.2-(b.until-t),k=still?1:Math.min(ease(cap(age/.22)),cap((b.until-t)/.26));
    c.save();c.translate(b.x,b.y+b.h);c.scale(1,Math.max(.20,k));
    const poly=(points,fill)=>{c.beginPath();c.moveTo(...points[0]);for(const v of points.slice(1))c.lineTo(...v);c.closePath();c.fillStyle=fill;c.fill()};
    poly([[0,-10],[5,-19],[15,-22],[24,-14],[22,-2],[7,0]],'#342c39');
    poly([[2,-11],[6,-17],[15,-20],[21,-14],[16,-10],[8,-8]],'#aa9390');
    poly([[2,-10],[9,-7],[16,-9],[15,-3],[7,-2]],'#75626c');
    line(c,[[6,-16],[12,-13],[11,-9],[15,-7]],'#504554',1.5);
    c.restore();
  }
  function rim(c,h,id){
    if(h.delay>0||h.live<=0)return;
    const path=ThornBossEffects.footprint(h);
    c.save();c.lineWidth=1.2;c.strokeStyle=h.wait>0?'#ffe2a9':ThornBossEffects.style(id).light;
    if(h.wait>0)c.setLineDash([4,4]);c.stroke(path);c.restore();
  }
  return {body,arrival,mantle,curtain,fissure,shelf,rim};
})();
