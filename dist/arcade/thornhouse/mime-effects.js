'use strict';
// Choreography uses simulation time. All scenery is below combat telegraphs.
const ThornMimeEffects=(()=>{
  const tau=2*Math.PI, width=480, height=300, stages=new Map();
  const clamp=v=>Math.max(0,Math.min(1,v));
  const ease=v=>{v=clamp(v);return v*v*(3-2*v)};
  function path(c,points){
    c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  }
  function shape(c,points,color){path(c,points);c.closePath();c.fillStyle=color;c.fill()}
  function line(c,points,color,weight=1){
    path(c,points);c.strokeStyle=color;c.lineWidth=weight;c.stroke();
  }
  function oval(c,x,y,rx,ry,color){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);c.fillStyle=color;c.fill();
  }
  function diamond(c,x,y,r,color){shape(c,[[x,y-r],[x+r*.55,y],[x,y+r],[x-r*.55,y]],color)}
  function mask(c,joy){
    const face=joy?'#ededed':'#202020',ink=joy?'#212121':'#e1e1e1';
    const hull=[[-8,-6],[-4,-4],[0,-5],[4,-4],[8,-6],[7,2],[4,7],[0,9],[-4,7],[-7,2]];
    shape(c,hull,face);line(c,[...hull,hull[0]],ink,.9);
    for(const d of [-1,1]){
      line(c,[[d*1.5,-1],[d*3.5,joy?-2:0],[d*5.5,-1]],ink,1.3);
      if(!joy)diamond(c,d*4,2.4,1.6,'#aaa');
    }
    line(c,[[-3,joy?2:5],[0,joy?5:3],[3,joy?2:5]],ink,1.5);
  }
  function velvet(c,joy){
    // A gathered pelmet and a side curtain, scalloped on one side and pleated on the other.
    c.beginPath();c.moveTo(0,0);c.lineTo(121,0);
    c.bezierCurveTo(97,14,69,21,45,13);c.bezierCurveTo(31,28,19,38,11,41);
    c.quadraticCurveTo(15,61,4,95);c.lineTo(0,96);c.closePath();
    const silk=c.createLinearGradient(0,0,68,28);
    for(const [u,color] of [[0,'#141414'],[.14,joy?'#ddd':'#525252'],[.23,'#141414'],[.41,joy?'#eee':'#3c3c3c'],[.54,'#262626'],[.79,joy?'#ccc':'#373737'],[1,'#191919']])silk.addColorStop(u,color);
    c.fillStyle=silk;c.fill();c.strokeStyle=joy?'#ddd':'#8d8d8d';c.lineWidth=1.4;c.stroke();
    for(let i=0;i<5;i++){
      c.beginPath();c.moveTo(5+i*9,1);c.quadraticCurveTo(21+i*7,20-i*2,55+i*13,3);
      c.strokeStyle=i%2?'#ffffff70':'#11111199';c.lineWidth=i%2?1:2;c.stroke();
    }
    line(c,[[3,43],[10,40],[14,43],[12,50]],'#bfbfbf',1.2);diamond(c,12,53,3,'#eee');
  }
  function scenery(joy){
    if(stages.has(joy))return stages.get(joy);
    const layer=document.createElement('canvas');layer.width=width;layer.height=height;
    const c=layer.getContext('2d'),shade=c.createRadialGradient(240,156,65,240,145,263);
    shade.addColorStop(0,joy?'#ffffff06':'#0606061b');
    shade.addColorStop(.67,joy?'#f2f2f213':'#08080842');
    shade.addColorStop(1,joy?'#1414147a':'#030303c4');
    c.fillStyle=shade;c.fillRect(0,0,width,height);
    for(const sign of [1,-1]){
      c.save();c.translate(sign===1?0:width,0);c.scale(sign,1);
      velvet(c,joy);
      if(joy){
        // Pleated pearl fans open out of both flies above the spotlights.
        c.save();c.translate(88,1);
        for(let i=0;i<9;i++){
          const a=.22+i*.31,b=a+.28,r=14+5*Math.sin((i+1)*Math.PI/10);
          shape(c,[[0,0],[r*Math.cos(a),r*Math.sin(a)],[(r+2)*Math.cos((a+b)/2),(r+2)*Math.sin((a+b)/2)],[r*Math.cos(b),r*Math.sin(b)]],i%2?'#f2f2f2bf':'#9d9d9db8');
          line(c,[[0,1],[r*Math.cos(a),r*Math.sin(a)]],'#555');
        }
        oval(c,0,0,3,3,'#fff');c.restore();
      }else{
        // Hanging black pendants echo the tear on the tragedian's mask.
        for(let i=0;i<5;i++){
          const x=48+i*9,y=11+(4-i)*3+(i%2)*6;
          line(c,[[x,5],[x,y]],'#8e8e8e90',.7);
          diamond(c,x,y+2,3.2,'#ccc');diamond(c,x,y+1,2.3,'#202020');
        }
      }
      // Upper cornice: twin silver inlays, pin lights and a mask set in the drapery.
      line(c,[[0,1],[159,1],[175,6],[207,6],[218,2],[240,2]],'#161616',3);
      line(c,[[0,1],[158,1],[174,5],[207,5],[217,1],[240,1]],'#d9d9d9',1);
      for(let i=0;i<10;i++){const x=23+i*9,y=7+7*Math.sin(i*Math.PI/11);oval(c,x,y,1,.85,joy?'#fff':'#999')}
      c.save();c.translate(24,14);c.rotate(-.26);mask(c,joy);c.restore();
      // Floor footlights sit outside the playing area, leaving the central door open.
      for(let i=0;i<9;i++){
        const x=16+i*22, y=height-6;
        shape(c,[[x-5,y+2],[x-3,y-1],[x+3,y-1],[x+5,y+2]],'#171717');
        oval(c,x,y,2.5,1.2,joy?'#fafafa':'#a5a5a5');
      }
      line(c,[[4,height-21],[4,height-8],[11,height-3],[198,height-3]],'#aaa9');
      for(let i=0;i<4;i++)diamond(c,9+i*5,height-8-i*.15,2-i*.25,'#ccc');
      c.restore();
    }
    stages.set(joy,layer);return layer;
  }
  function lights(c,t,joy){
    for(let i=0;i<(joy?5:3);i++){
      const x=44+i*(joy?98:194),end=x+(240-x)*.42+Math.sin(t*.48+i*1.7)*(joy?27:11);
      const bottom=joy?225+Math.cos(i*1.9)*22:236,spread=joy?35:11;
      const beam=c.createLinearGradient(x,8,end,bottom);
      beam.addColorStop(0,joy?'#ffffff54':'#d8d8d838');beam.addColorStop(.7,joy?'#ffffff15':'#cfcfcf0d');beam.addColorStop(1,'#ffffff00');
      shape(c,[[x-1,8],[x+1,8],[end+spread,bottom],[end-spread,bottom]],beam);
    }
    if(joy)for(const x of [74,406]){
      const drift=Math.sin(t*.52)*12,base=x<240?20:-20;
      const glow=c.createLinearGradient(x,295,x+base,211);
      glow.addColorStop(0,'#ffffff48');glow.addColorStop(1,'#ffffff00');
      shape(c,[[x-2,294],[x+2,294],[x+base+drift+28,211],[x+base+drift-28,211]],glow);
    }
    for(let i=0;i<26;i++){
      const f=(i*.618034+t*(joy?.08:.055))%1,edge=i%2?1:-1;
      const x=240+edge*(123+(i*31%105))+Math.sin(f*tau+i)*(joy?11:3);
      const y=joy?282-f*254:22+f*246;
      c.save();c.globalAlpha*=Math.sin(f*Math.PI)*.72;
      if(joy){
        c.translate(x,y);c.rotate(i+f*4);c.scale(.35+.65*Math.abs(Math.cos(i+f*tau)),1);
        diamond(c,0,0,2+i%3,i%5?'#fff':'#232323');
      }else{
        line(c,[[x,y-4],[x+.6,y-1]],'#b0b0b0',.8);diamond(c,x,y+1,2.5,i%4?'#191919':'#acacac');
      }
      c.restore();
    }
  }
  function shoeDust(c,scuffs,time){
    c.save();
    for(const scuff of scuffs){
      const age=time-scuff.at,u=clamp(age/ThornMime.dustLife),drift=age*(1-.50*u);
      const side=Math.sign(scuff.vx)||1;
      // The first short drag sits on the tile. Grit leaves that point tangentially.
      c.globalAlpha=.60*(1-u)*(1-u);
      line(c,[[scuff.x-side,scuff.y],[scuff.x+scuff.vx*drift*.82,scuff.y+scuff.vy*drift*.82]],'#ccc',1);
      for(let i=0;i<4;i++){
        const seed=(scuff.lap*13+i*7)%11,k=.70+i*.29;
        const x=scuff.x+drift*(scuff.vx*k+side*(seed-5)*2),ground=scuff.y+drift*(scuff.vy*k+(seed-5)*1.8);
        const lift=Math.sin(Math.PI*u)*(2.2+(seed%4)*.78),y=ground-lift;
        c.globalAlpha=(1-u)*(.70+(i%2)*.12);
        if(i<2){
          const r=1.45+2.1*u;
          shape(c,[[x-r,y+.7],[x-r*.8,y-.65],[x-r*.35,y-.8],[x,y-1.65],[x+r*.55,y-1.25],[x+r,y+.35],[x+r*.35,y+1.25],[x-r*.55,y+1.15]],i?'#c7c7c7':'#a8a8a8');
          line(c,[[x-r*.55,y-.7],[x,y-1.25],[x+r*.45,y-.9]],'#e3e3e3',.7);
        }else c.fillRect(Math.round(x),Math.round(y),1,1);
      }
    }
    c.restore();
  }
  function wall(c,w,still){
    const strength=still?0:Math.min(1,Math.abs(w.velocity)/(ThornDungeon.TILE_WIDTH*.5));
    // Shake only the rendered surface. Collision and the gap track the true wall position.
    const shiver=strength*Math.sin(w.travel*2.3)*.82;
    for(const [top,bottom] of [[14,w.gap-ThornMime.gapHalf],[w.gap+ThornMime.gapHalf,height-12]]){
      if(bottom<=top)continue;
      c.save();c.translate(w.x+shiver,top);
      const length=bottom-top;
      const stone=c.createLinearGradient(-4,0,5,0);
      for(const [u,color] of [[0,'#e2e2e2'],[.12,'#777'],[.3,'#444'],[.72,'#292929'],[.85,'#101010'],[1,'#787878']])stone.addColorStop(u,color);
      c.fillStyle='#0006';c.fillRect(-2,1,9,length);
      c.fillStyle=stone;c.fillRect(-4,0,8,length);
      for(let y=4;y<length-6;y+=14){
        line(c,[[-3,y+1],[-.5,y],[1,y+1],[3.5,y]],'#979797');
        line(c,[[1,y+1],[-1,y+4],[.4,y+6]],'#171717');
      }
      for(const y of [0,length-2]){
        c.fillStyle='#121212';c.fillRect(-5,y,10,3);c.fillStyle='#bfbfbf';c.fillRect(-5,y,9,1);
      }
      // Trailing chips scatter from different masonry joints at each grinding stroke.
      if(strength>0)for(let i=0;i<9;i++){
        const f=(w.travel*.11+i*.61803)%1,y=3+(length-6)*((i*.382+.19)%1);
        const x=-w.direction*(4+f*(7+i%5)),h=y+3*f*f-3*Math.sin(f*Math.PI);
        c.globalAlpha=(1-f)*strength*.8;
        oval(c,x,h,1+f*1.8,.8+f*.8,i%3?'#d4d4d4':'#454545');
      }
      c.restore();
    }
  }
  function stage(c,g,still){
    const z=g.emotion,joy=z.kind==='joy',age=g.clock-z.start,t=still?0:age;
    const fade=ease(age/.34)*ease((z.until-g.clock)/.55);
    c.save();c.globalAlpha=fade*(joy?.74:.87);
    c.globalCompositeOperation='saturation';c.fillStyle='#888';c.fillRect(0,0,width,height);
    c.globalCompositeOperation='source-over';c.globalAlpha=fade;
    lights(c,t,joy);c.drawImage(scenery(joy),0,0);c.restore();
    if(joy&&!still&&z.scuffs.length)shoeDust(c,z.scuffs,g.clock);
    if(z.wall)wall(c,z.wall,still);
  }
  // Coordinates are local to the planted feet. Interpolate between deliberate poses
  // so the glove catches, cuff tugs and umbrella reveal read at the native sprite size.
  function sample(keys,u){
    for(let i=1;i<keys.length;i++){
      const [t,...pose]=keys[i],prev=keys[i-1];
      if(u<=t){
        const f=ease((u-prev[0])/(t-prev[0]));
        return pose.map((v,k)=>prev[k+1]+(v-prev[k+1])*f);
      }
    }
    return keys[keys.length-1].slice(1);
  }
  // The right hand retrieves the closed umbrella, then winds it across the hip.
  const drawUmbrella=[
    [0, -4,1, 5,0,-2.74,0],
    [.22,-7,-3, 5,1,-2.70,-1.5],
    [.43,-8,-8, 6,-2,-1.90,-2.1],
    [.63,-5,-9, 6,-5,-.84,-1.1],
    [.82,2,-7, 4,-5,.71,1.8],
    [1,8,-5,-4,-4,1.54,1]
  ];
  const fitGloves=[
    [0, -5,1, 5,0,0],
    [.16,-2,-5, 5,-7,-.7],
    [.29, 3,-7, 8,-8,1.4],
    [.39,-2,-8, 9,-10,-1.3],
    [.49,-5,-7, 1,-5,-.2],
    [.64,-9,-9,-4,-8,-1.7],
    [.76,-10,-11,2,-7,1.2],
    [.87,-6,-11,5,-8,.2],
    [1, 5,-12, 8,-5,1]
  ];
  // The head, costume and legs use the same 28px art as ordinary play. Only
  // the original sleeve/hand pixels are lifted out of the idle frame for gestures.
  const armCuts=[
    {x:9,w:4,handX:10,shoulder:-2.5},
    {x:18,w:3,handX:19,shoulder:4.5}
  ];
  function bodyShift(lean,bob){return [Math.round(lean*.42),Math.round(bob*.65)]}
  function nativeBody(c,art,pose,shift){
    const left=-14+shift[0],top=-19+shift[1];
    // Keep the native hips and stride beneath the posed upper body.
    const sx=art.width===28?0:(pose%8)*28,sy=art.width===28?0:Math.floor(pose/8)*28;
    c.drawImage(art,sx,sy+20,28,8,-14,1,28,8);
    c.drawImage(art,0,0,28,13,left,top,28,13);
    c.drawImage(art,13,13,5,5,left+13,top+13,5,5);
    c.drawImage(art,12,18,7,2,left+12,top+18,7,2);
  }
  function wrist(arm,shift,x,y){
    const sx=arm.shoulder+shift[0],sy=-6+shift[1],dx=x-sx,dy=y-sy;
    const length=Math.hypot(dx,dy),reach=Math.min(length,8);
    const angle=Math.atan2(-dx,dy);
    return {sx,sy,angle,reach,x:sx-Math.sin(angle)*reach,y:sy+Math.cos(angle)*reach};
  }
  function sleeve(c,art,arm,at){
    c.save();c.translate(at.sx,at.sy);c.rotate(at.angle);
    c.scale(1,(at.reach+1)/7);
    c.drawImage(art,arm.x,13,arm.w,5,-arm.w/2,0,arm.w,5);
    c.drawImage(art,arm.handX,18,2,2,arm.handX-arm.x-arm.w/2,5,2,2);
    c.restore();
  }
  function glove(c,at,open){
    c.save();c.translate(Math.round(at.x),Math.round(at.y));
    c.fillStyle='#bcbcbc';c.fillRect(-2,0,3,2);
    c.fillStyle='#fafafa';c.fillRect(-1,-2,3,3);
    if(open){c.fillRect(0,-4,1,2);c.fillRect(2,-3,1,3)}
    c.restore();
  }
  // The shaft, hooked grip, tied fabric, button strap and ferrule stay folded
  // in the draw, the turn and the follow-through. Project both endpoints together.
  function furledUmbrella(c,grip,tip){
    const dx=tip[0]-grip[0],dy=tip[1]-grip[1];
    c.save();c.translate(...grip);c.rotate(Math.atan2(dy,dx));c.scale(Math.hypot(dx,dy)/25,1);
    const handle=[[-5,-4],[-6.7,-3.2],[-7,-1.4],[-6,0],[-4,.8],[-2,0],[6,0]];
    line(c,handle,'#272727',2.6);line(c,handle,'#e3e3e3',1.1);
    shape(c,[[3,-1],[4.5,-3.9],[6.5,-2.7],[8,-3.4],[20,-1.3],[24,-.6],[24,.65],[8,2.8],[6,2],[4,2.5]],'#1e1e1e');
    shape(c,[[5.5,-2.3],[8,-.6],[22,-.2],[9,.8],[5,1.8]],'#c4c4c4');
    line(c,[[8,-2],[14,-1.4],[23,-.3]],'#f4f4f4',.85);
    line(c,[[8,1.8],[17,.55],[21,.35]],'#727272',.85);
    line(c,[[12,-1.8],[12.7,1.6]],'#474747',2.1);
    line(c,[[12.3,-1.9],[12.6,-.7]],'#e4e4e4',1);
    line(c,[[12.7,1.6],[11,3.2],[8.5,3.8]],'#434343',1);
    line(c,[[12.7,1.6],[10.5,2.9]],'#d8d8d8',.7);
    line(c,[[22,0],[25,0]],'#c6c6c6',1.1);
    c.restore();
  }
  function drawClosedUmbrella(c,art,pose,u){
    const [x,y,offX,offY,angle,lean]=sample(drawUmbrella,u);
    const shift=bodyShift(lean,Math.sin(u*Math.PI)*.8);
    const at=wrist(armCuts[0],shift,x,y),grip=[at.x,at.y];
    const tip=[at.x+25*Math.sin(angle),at.y-25*Math.cos(angle)];
    if(u<.56)furledUmbrella(c,grip,tip);
    nativeBody(c,art,pose,shift);
    sleeve(c,art,armCuts[1],wrist(armCuts[1],shift,offX,offY));
    if(u>=.56)furledUmbrella(c,grip,tip);
    sleeve(c,art,armCuts[0],at);
  }
  // Floor-plane rotation with a tilted striking plane: at the far side the
  // tip passes behind the shoulders, and at the near side it sweeps past the knees.
  function orbit(a,r){
    return [r*Math.cos(a),-5+r*(.55*Math.sin(a)-.12*Math.cos(a))];
  }
  function crescent(c,a,r,span,thickness,front,color){
    // Split at each depth crossing so even a long stroke can pass behind the body.
    let outer=[],inner=[],previousFront=Math.sin(a-span)>=0;
    function flush(){if(outer.length>1)shape(c,outer.concat(inner.reverse()),color);outer=[];inner=[]}
    for(let i=0;i<=20;i++){
      const u=i/20,angle=a-span+u*span;
      const onFront=Math.sin(angle)>=0;
      if(i&&onFront!==previousFront){
        const cut=Math.round(angle/Math.PI)*Math.PI;
        const edge=orbit(cut,r),base=orbit(cut,r-thickness*Math.sin(Math.PI*u)*(.4+.6*u));
        if(outer.length){outer.push(edge);inner.push(base);flush()}
        if(onFront===front){outer.push(edge);inner.push(base)}
      }
      if(onFront===front){
        outer.push(orbit(angle,r));inner.push(orbit(angle,r-thickness*Math.sin(Math.PI*u)*(.4+.6*u)));
      }
      previousFront=onFront;
    }
    flush();
  }
  function spinStrike(c,g,art,turnArt,still){
    const z=g.emotion,left=z.until-g.clock,turns=ThornMime.spinTurns(z,g.clock);
    const a=still?.30:.18+tau*turns;
    // Sample the weapon's real travel over a short exposure. Faster turns leave
    // a longer, layered streak; the 1m outer tip stays on the same strike plane.
    const sweep=still?0:tau*(turns-ThornMime.spinTurns(z,g.clock-.035));
    const haste=clamp(((z.count??7)-7)/18);
    const contact=still?0:clamp(1-(g.clock-(z.lastContact??-1))/.13);
    const reach=33-4*(1-ease(left/.25)),grip=orbit(a,8),tip=orbit(a,reach);
    const opposite=orbit(a+2.48,6.6),body=a+.45,w=2.8*Math.sin(body),h=1.25*Math.cos(body);
    function spinArm(index,x,y,end){
      const dx=end[0]-x,dy=end[1]-y;
      sleeve(c,art,armCuts[index],{sx:x,sy:y,angle:Math.atan2(-dx,dy),reach:Math.hypot(dx,dy)});
    }
    const fore=Math.sin(a)>=0,offFore=Math.sin(a+2.48)>=0;
    const lean=-1.45*Math.cos(body);
    function pass(front){
      if(!still){
        const power=ease(left/.20),span=Math.min(3.35,1.05+sweep+.45*contact)*power;
        if(span>.03){
          crescent(c,a-.04,reach,span,5.2+2.6*contact,front,'#f4f4f4c2');
          crescent(c,a-.22,reach-3,span*.74,1.65,front,'#828282a1');
          crescent(c,a-.41,reach+1.6,span*.53,1.35,front,'#ffffffdd');
          if(haste>0){
            c.save();c.globalAlpha*=haste*power;
            // Faint folds in the umbrella's wake share the tip's depth and timing.
            for(let i=1;i<=2;i++){
              const past=a-sweep*i*.42;
              if((Math.sin(past)>=0)!==front)continue;
              const root=orbit(past,14+i*2),end=orbit(past,reach-.8*i);
              shape(c,[root,orbit(past-.11,19+i*2),end],i===1?'#eeeeee63':'#bfbfbf40');
            }
            c.restore();
          }
        }
      }
      if(offFore===front)spinArm(1,lean+w,-5.7-h,opposite);
      if(fore===front){
        furledUmbrella(c,grip,tip);
        spinArm(0,lean-w,-5.7+h,grip);
      }
    }
    pass(false);
    if(turnArt?.complete&&turnArt.width===16*32){
      const frame=((Math.round(a/tau*16)%16)+16)%16;
      c.drawImage(turnArt,frame*32,0,32,32,-16,-21,32,32);
    }else nativeBody(c,art,0,[0,0]);
    pass(true);
  }
  function perform(c,g,still,pose,art,turnArt){
    if(!art?.width||art.complete===false)return;
    const z=g.emotion,p=g.player,joy=z.kind==='joy';
    const u=clamp((g.clock-z.start)/(z.ready-z.start)),t=Math.max(0,g.clock-z.ready);
    c.save();c.translate(Math.round(p.x),Math.round(p.y));
    if(joy){
      c.scale(z.facing||1,1);
      if(u<1)drawClosedUmbrella(c,art,pose,u);
      else spinStrike(c,g,art,turnArt,still);
      c.restore();
      return;
    }
    if(u<1||!z.wall){
      const facing=p.x<width/2?-1:p.x>width/2?1:p.face||1;
      c.scale(facing,1);
      const [x,y,offX,offY,lean]=sample(fitGloves,u);
      const shift=bodyShift(lean,.6*Math.sin(u*Math.PI));
      nativeBody(c,art,pose,shift);
      const first=wrist(armCuts[0],shift,x,y),second=wrist(armCuts[1],shift,offX,offY);
      sleeve(c,art,armCuts[0],first);sleeve(c,art,armCuts[1],second);
      if(u>=.25)glove(c,second,u>=.37);
      if(u>=.57)glove(c,first,u>=.72);
      const tug=u<.40?ease((u-.15)/.13)*(1-ease((u-.29)/.11)):ease((u-.46)/.13)*(1-ease((u-.65)/.12));
      if(tug>.01){
        const f=.2+.65*tug;
        line(c,[[first.x+(second.x-first.x)*(1-f),first.y+(second.y-first.y)*(1-f)],[second.x,second.y]],'#fafafa',2);
      }
    }else{
      const w=z.wall,moving=Math.min(1,Math.abs(w.velocity)/(ThornDungeon.TILE_WIDTH*.5));
      const side=Math.sign(w.x-p.x)||w.direction,pushing=side===w.direction;
      const phase=still?1:w.travel*.42,drive=(1-Math.cos(phase))*.5;
      const lean=.75+(pushing?1:-1)*moving*(1.15+drive*1.8),bob=moving*(1.4-drive);
      c.scale(side,1);
      const shift=bodyShift(lean,bob);
      nativeBody(c,art,pose,shift);
      for(const [i,y] of [[0,-11],[1,-5]]){
        const lift=moving*Math.pow(Math.max(0,Math.sin(phase+i*2.7)),4);
        const at=wrist(armCuts[i],shift,9+moving*(pushing?2:-1)-lift*3,y-lift*2);
        sleeve(c,art,armCuts[i],at);glove(c,at,true);
      }
    }
    c.restore();
  }
  return {stage,perform};
})();
