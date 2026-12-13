'use strict';
// Choreography uses simulation time. All scenery is below combat telegraphs.
const ThornMimeEffects=(()=>{
  const {W:width,H:height}=ThornDungeon;
  const tau=2*Math.PI, stages=new Map();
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
    const c=ThornPixels.context(layer),shade=c.createRadialGradient(width/2,height/2+6,65,width/2,height/2-5,Math.hypot(width/2,height/2)-20);
    shade.addColorStop(0,joy?'#ffffff06':'#0606061b');
    shade.addColorStop(.67,joy?'#f2f2f213':'#08080842');
    shade.addColorStop(1,joy?'#1414147a':'#030303c4');
    c.fillStyle=shade;c.fillRect(0,0,width,height);
    for(const sign of [1,-1]){
      c.save();c.translate(sign===1?0:width,0);c.scale(sign,1);
      velvet(c,joy);
      if(joy){
        // Pleated pearl fans open out of both sides of the proscenium.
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
      line(c,[[0,1],[159,1],[175,6],[207,6],[218,2],[width/2,2]],'#161616',3);
      line(c,[[0,1],[158,1],[174,5],[207,5],[217,1],[width/2,1]],'#d9d9d9',1);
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
  function followSpot(c,p,joy){
    // A single fixed overhead fixture aims at the performer's feet in world coordinates.
    const x=p.x,y=p.y+7,rx=joy?32:28,ry=rx*.68;
    const lampX=(width*.5-x)/rx,lampY=(-95-y)/ry;
    const angle=Math.atan2(lampY,lampX),distance=Math.hypot(lampX,lampY);
    c.save();c.translate(x,y);c.scale(rx,ry);
    const beam=c.createLinearGradient(lampX,lampY,0,0);
    beam.addColorStop(0,'#ffffff0e');beam.addColorStop(.72,'#ffffff06');beam.addColorStop(1,joy?'#ffffff0c':'#ffffff09');
    c.fillStyle=beam;
    // Each feathered edge meets the footprint tangentially, even at a room corner.
    for(let i=0;i<7;i++){
      const r=1-i*.055,tangent=Math.acos(r/distance);
      c.beginPath();c.moveTo(lampX,lampY);
      c.arc(0,0,r,angle+tangent,angle-tangent+tau);c.closePath();c.fill();
    }
    const pool=c.createRadialGradient(0,0,0,0,0,1.12);
    pool.addColorStop(0,joy?'#fffffff0':'#edededd6');
    pool.addColorStop(.49,joy?'#ffffffad':'#eeeeeeb0');
    pool.addColorStop(.78,joy?'#ffffff80':'#ededed7d');
    pool.addColorStop(.87,'#f7f7f76b');pool.addColorStop(.94,'#ececec21');pool.addColorStop(1,'#ffffff00');
    c.globalAlpha*=.60;
    c.fillStyle=pool;c.fillRect(-1.12,-1.12,2.24,2.24);c.restore();
  }
  function wingParticles(c,t,joy){
    for(let i=0;i<26;i++){
      const f=(i*.618034+t*(joy?.08:.055))%1,edge=i%2?1:-1;
      const x=width/2+edge*(width/2-117+(i*31%105))+Math.sin(f*tau+i)*(joy?11:3);
      const y=joy?height-18-f*(height-46):22+f*(height-54);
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
  const wallSkins=new WeakMap();
  function plasterPanel(length){
    const canvas=document.createElement('canvas');
    canvas.width=23;canvas.height=Math.ceil(length);
    const c=ThornPixels.context(canvas);c.translate(10,0);
    const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const face=c.createLinearGradient(-6,0,5,0);
    for(const [at,color] of [[0,'#979797'],[.18,'#e8e8e8'],[.42,'#d7d7d7'],[.76,'#bcbcbc'],[1,'#999']])face.addColorStop(at,color);
    box(-6,0,13,length,'#454545');box(-5,0,9,length,face);
    box(4,1,3,length-2,'#828282');box(4,2,1,length-4,'#adadad');
    box(-5,2,1,length-4,'#f0f0f0');
    // Broad cast panels, raised mouldings and irregular hairline cracks in the chalk.
    for(let y=5;y<length-5;y+=36){
      const h=Math.min(34,length-y-4);if(h<7)continue;
      box(-4,y,8,h,'#b0b0b0');box(-3,y+1,6,h-2,'#e4e4e4');
      box(-2,y+2,5,h-4,'#c7c7c7');box(2,y+2,1,h-4,'#a7a7a7');
      if(h>21){
        const mid=y+h*.46;
        shape(c,[[-3,mid],[0,mid-5],[3,mid],[0,mid+5]],'#9d9d9d');
        shape(c,[[-3,mid],[0,mid-5],[0,mid+3]],'#ececec');
        line(c,[[1,mid+7],[-1,mid+10],[0,mid+12],[-2,mid+14]],'#898989',.8);
      }
      box(-5,y+h,10,1,'#eee');box(-5,y+h+1,10,1,'#969696');
    }
    for(let i=0;i<length*.44;i++){
      const x=-4+(i*7%9),y=3+(i*31%Math.max(1,Math.floor(length)-6));
      box(x,y,i%4?1:2,1,i%3?'#f6f6f642':'#5f5f5f38');
    }
    for(const y of [0,length-4]){
      box(-7,y,15,4,'#717171');box(-7,y,14,1,'#f3f3f3');
      box(-6,y+1,12,1,'#dedede');box(-5,y+2,12,1,'#aaa');
    }
    return canvas;
  }
  function wall(c,w,still,bodyOnly=false){
    let panels=wallSkins.get(w);
    if(!panels){
      panels=[[ThornMime.wallTop,w.gap-ThornMime.gapHalf],[w.gap+ThornMime.gapHalf,ThornMime.wallBottom]]
        .filter(([top,bottom])=>bottom>top).map(([top,bottom])=>({top,length:bottom-top,skin:plasterPanel(bottom-top)}));
      wallSkins.set(w,panels);
    }
    const strength=still?0:clamp(Math.abs(w.velocity)/ThornMime.wallSpeed);
    const shiver=strength*Math.sin(w.travel*.85)*.9;
    for(const {top,length,skin} of panels){
      c.save();c.translate(Math.round(w.x+shiver),top);c.drawImage(skin,-10,0);
      if(!bodyOnly&&strength>0)for(let i=0;i<9;i++){
        const f=(w.travel*.055+i*.61803)%1,y=3+(length-6)*((i*.382+.19)%1);
        const x=-w.direction*(5+f*(7+i%5)),h=y+3*f*f-3*Math.sin(f*Math.PI);
        c.globalAlpha=(1-f)*strength*.8;
        oval(c,x,h,1+f*1.8,.8+f*.8,i%3?'#d4d4d4':'#777');
      }
      c.restore();
    }
  }
  const fragments=new WeakMap();
  function splitBust(fx,paintStatue){
    // Cut the same bust the player just saw, preserving the eyes, shoulder and plinth.
    const w=fx.width,h=25,m=w/2;
    const source=document.createElement('canvas');source.width=Math.ceil(w);source.height=h;
    paintStatue(ThornPixels.context(source),{w,h});
    const crown=[[m+1,0],[m-1,6],[m+1,9],[m-1,12]];
    const neck=[[0,12],[m-1,13],[m+2,12],[w,13]];
    const belt=[[0,19],[m-2,20],[m+1,18],[w,19]];
    const cuts=[
      [[0,0],...crown,...neck.slice(0,2).reverse()],
      [...crown,[m+2,12],[w,13],[w,0]],
      [...neck.slice(0,2),[m+1,16],[m-2,20],belt[0]],
      [...neck.slice(1),belt[3],belt[2],belt[1],[m+1,16]],
      [belt[0],belt[1],[m+1,25],[0,25]],
      [...belt.slice(1),[w,25],[m+1,25]]
    ];
    return cuts.map((points,i)=>{
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      const x=Math.floor(Math.min(...xs)),y=Math.floor(Math.min(...ys));
      const chip=document.createElement('canvas');
      chip.width=Math.ceil(Math.max(...xs))-x;chip.height=Math.ceil(Math.max(...ys))-y;
      const cc=ThornPixels.context(chip);cc.translate(-x,-y);path(cc,points);cc.closePath();cc.clip();cc.drawImage(source,0,0);ThornPixels.freeze(chip);
      const cx=x+chip.width/2,cy=y+chip.height/2;
      const outward=i%2?1:-1,speed=(38-4*Math.floor(i/2));
      return {chip,x:cx-m,y:cy-h,ground:2+(i*3)%7,vx:outward*speed+fx.direction*24,
        up:48-5*Math.floor(i/2)+(i%2)*6,spin:(outward+fx.direction*.25)*(4.6-i*.38)};
    });
  }
  function shatter(c,fx,age,still,paintStatue){
    let pieces=fragments.get(fx);
    if(!pieces){pieces=splitBust(fx,paintStatue);fragments.set(fx,pieces)}
    const t=still?.36:Math.max(0,age),fade=ease((fx.duration-age)/.25);
    c.save();c.translate(fx.x,fx.y);c.globalAlpha*=fade;
    if(!still&&t<.12){
      c.save();c.globalAlpha*=1-t/.12;
      for(let i=0;i<5;i++){
        const a=i*tau/5+fx.direction*.24,dx=Math.cos(a),dy=Math.sin(a);
        shape(c,[[dx*5,-12+dy*5],[dx*14-dy,-12+dy*14+dx],[dx*(18+5*i%7),-12+dy*19]],'#fafafa');
      }
      c.restore();
    }
    // The fragments leave in the direction of the collision, tumble and bounce once.
    for(const p of pieces){
      const fall=260,land=(p.up+Math.sqrt(p.up*p.up+2*fall*(p.ground-p.y)))/fall;
      const flight=Math.min(t,land),after=Math.max(0,t-land),bounce=Math.min(after,.14);
      const y=p.y-p.up*flight+.5*fall*flight*flight-15*bounce+108*bounce*bounce;
      const x=p.x+p.vx*(flight-.35*flight*flight+.30*Math.min(after,.15));
      c.save();c.translate(x,y);c.rotate(p.spin*(flight+Math.min(after,.14)*.45));
      c.drawImage(p.chip,-p.chip.width/2,-p.chip.height/2);c.restore();
    }
    for(let i=0;i<12;i++){
      const side=i%2?1:-1,flight=Math.min(t,.42),k=1+(i*7%8);
      const x=fx.direction*flight*12+side*flight*(24+k*5),y=Math.min(4+i%5,-8-i%4-flight*(19+k*2)+135*flight*flight);
      c.fillStyle=i%3?'#e3e3e3':'#999';c.fillRect(Math.round(x),Math.round(y),i%3?1.5:2.5,1.5);
    }
    if(!still&&t>.07){
      c.globalAlpha*=.32*(1-clamp(t/.65));
      for(let i=0;i<5;i++){
        const s=i-2;oval(c,s*(2+t*13)+fx.direction*t*5,1+t*2-i%2,2+t*5,1.2+t*2,'#ddd');
      }
    }
    c.restore();
  }
  function stage(c,g,still){
    const z=g.emotion,joy=z.kind==='joy',age=g.clock-z.start,t=still?0:age;
    const fade=ease(age/.34)*ease((z.until-g.clock)/.55);
    c.save();c.globalAlpha=fade*(joy?.74:.87);
    c.globalCompositeOperation='saturation';c.fillStyle='#888';c.fillRect(0,0,width,height);
    c.globalCompositeOperation='source-over';c.globalAlpha=fade;
    wingParticles(c,t,joy);followSpot(c,g.player,joy);c.drawImage(scenery(joy),0,0);c.restore();
    if(joy&&!still&&z.scuffs.length)shoeDust(c,z.scuffs,g.clock);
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
    nativeUpperBody(c,art,left,top);
  }
  function nativeUpperBody(c,art,left,top){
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
    const length=25+(ThornMime.strikeRadius-8-25)*ease((u-.58)/.42);
    const tip=[at.x+length*Math.sin(angle),at.y-length*Math.cos(angle)];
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
  function turnCell(angle){return ((Math.round(angle/tau*16)%16)+16)%16*32}
  function poseExposure(c,sheet,z,now,angle,medium,fast){
    if(!medium)return;
    // Integrate older directions from the same turn clock as the live sprite.
    // Stretch the hat and loose shirt pixels most; leave the planted foot readable.
    const samples=fast>0?3:1;
    for(let i=samples;i>=1;i--){
      const past=.18+tau*ThornMime.spinTurns(z,now-i*(.017+.003*fast));
      const offset=(Math.cos(past)-Math.cos(angle))*3.8,depth=(Math.sin(past)-Math.sin(angle))*.75;
      const cell=turnCell(past);
      c.save();c.globalAlpha*=i===1?.58*medium:(i===2?.39:.21)*fast;
      for(const [y,h,drag] of [[2,10,.88],[12,8,1.2],[20,8,.40]]){
        const shift=offset*drag,extra=(2.5*medium+9*fast)*drag;
        const x=-12+shift-(offset<0?extra:0);
        c.drawImage(sheet,cell+4,y,24,h,x,y-21+depth*drag,24+extra,h);
      }
      c.restore();
    }
  }
  function spinStrike(c,g,art,turnArt,still){
    const z=g.emotion,left=z.until-g.clock,turns=ThornMime.spinTurns(z,g.clock);
    const a=still?.30:.18+tau*turns;
    // Sample the weapon's real travel over a short exposure. Faster turns leave
    // a longer, layered streak; the outer tip stays on the same strike plane.
    const sweep=still?0:tau*(turns-ThornMime.spinTurns(z,g.clock-.035));
    const turnsPerSecond=sweep/(tau*.035);
    const count=z.count??ThornMime.minStrikes,rate=count/(z.until-z.ready);
    const speedTier=(count-ThornMime.minStrikes)/(ThornMime.maxStrikes-ThornMime.minStrikes);
    const motion=clamp(turnsPerSecond/rate);
    const medium=ease(speedTier*2)*motion,fast=ease(speedTier*2-1)*motion;
    const strike=clamp(1-(g.clock-(z.lastHit??-1))/Math.min(.12,.23/rate));
    const contact=still?0:clamp(1-(g.clock-(z.lastContact??-1))/.13);
    const reach=ThornMime.strikeRadius-3+3*strike-4*(1-ease(left/.25)),grip=orbit(a,8),tip=orbit(a,reach);
    const opposite=orbit(a+2.48,6.6),body=a+.45,w=2.8*Math.sin(body),h=1.25*Math.cos(body);
    function spinArm(index,x,y,end){
      const dx=end[0]-x,dy=end[1]-y;
      sleeve(c,art,armCuts[index],{sx:x,sy:y,angle:Math.atan2(-dx,dy),reach:Math.hypot(dx,dy)});
    }
    const fore=Math.sin(a)>=0,offFore=Math.sin(a+2.48)>=0;
    const lean=-1.45*Math.cos(body);
    function pass(front){
      if(!still){
        const power=ease(left/.20),span=Math.min(3.35,.5*motion+sweep+.55*strike+.45*contact)*power;
        if(span>.03){
          crescent(c,a-.04,reach,span,3.5+1.9*medium+3.1*fast+2*contact,front,'#f4f4f4ce');
          crescent(c,a-.32,reach+1.1,span*.46,1.15,front,'#ffffffcd');
          if(medium>0){
            c.save();c.globalAlpha*=medium*power;
            crescent(c,a-.24,reach-3.4,span*.82,2.1+1.8*fast,front,'#9999');
            const past=a-sweep*.57;
            if((Math.sin(past)>=0)===front){
              c.save();c.globalAlpha*=.22+.12*fast;furledUmbrella(c,orbit(past,8),orbit(past,reach));c.restore();
            }
            c.restore();
          }
          if(fast>0){
            c.save();c.globalAlpha*=fast*power;
            crescent(c,a-.8,reach+.7,span*.82,1.9,front,'#fafafad9');
            const past=a-sweep*.95;
            if((Math.sin(past)>=0)===front){
              shape(c,[orbit(past,10),orbit(past-.32,20),orbit(past-.15,reach-1),orbit(past+.06,24)],'#eee8');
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
      poseExposure(c,turnArt,z,g.clock,a,medium,fast);
      c.drawImage(turnArt,turnCell(a),0,32,32,-16,-21,32,32);
    }else nativeBody(c,art,0,[0,0]);
    pass(true);
  }
  function spriteJoint(c,art,src,from,to,width){
    const dx=to[0]-from[0],dy=to[1]-from[1];
    c.save();c.translate(...from);c.rotate(Math.atan2(-dx,dy));
    c.drawImage(art,...src,-width/2,0,width,Math.hypot(dx,dy)+.75);c.restore();
  }
  function braceWall(c,w,still,art){
    const effort=clamp(w.effort),drive=still?.65:(1-Math.cos(w.travel*.17))*.5;
    const load=effort*(.65+.35*drive);
    c.scale(w.direction,1);
    const hip=[-.5-1.3*load,1+2.5*load],tilt=.08+.45*load;
    for(const [i,boot] of [[0,[-3-6*effort,7]],[1,[3+2*effort,7]]]){
      const joint=[hip[0]+(i?1.7:-1.3),hip[1]];
      const knee=[i?3+3*load:-3-2.3*load,4.4+(i?-1:1)*load];
      spriteJoint(c,art,[i?16:11,20,3,4],joint,knee,3.4);
      spriteJoint(c,art,[i?16:11,23,3,3],knee,boot,2.7);
      c.drawImage(art,i?16:11,25,i?5:4,2,boot[0]-1,boot[1]-.5,i?5:4,2);
    }
    // Rotate the original hat, face and shirt together about the dropped hips.
    // Both palms stay on the same mime plane throughout each weight transfer.
    const palmX=10.5+.6*effort;
    function press(i){
      const arm=armCuts[i],px=arm.shoulder,py=-6;
      const shoulder=[hip[0]+px*Math.cos(tilt)-py*Math.sin(tilt),hip[1]+px*Math.sin(tilt)+py*Math.cos(tilt)];
      const hand=[palmX,i?-4:-10];
      const elbow=[shoulder[0]+(hand[0]-shoulder[0])*(.32+load*.24),shoulder[1]+2.7-load*2.1+(i?1:-.8)];
      spriteJoint(c,art,[arm.x,13,arm.w,4],shoulder,elbow,arm.w);
      spriteJoint(c,art,[arm.x,16,arm.w,3],elbow,[hand[0]-1.5,hand[1]],2.7);
      c.save();c.translate(...hand);
      c.fillStyle=i?'#b9b9b9':'#969696';c.fillRect(-2,0,3,2);
      c.fillStyle=i?'#fff':'#e5e5e5';c.fillRect(-1,-2,2,3);c.fillRect(0,-4,1.5,4);
      c.fillRect(-2,-1,1,2);c.restore();
    }
    press(0);c.save();c.translate(...hip);c.rotate(tilt);nativeUpperBody(c,art,-14,-19);c.restore();press(1);
    if(load>.5){
      c.save();c.globalAlpha*=load*.48;
      for(const y of [-10,-4])line(c,[[palmX+2,y-3],[palmX+2,y+.5]],'#eee',.85);
      c.restore();
    }
  }
  function perform(c,g,still,pose,art,turnArt){
    if(!art?.width||art.complete===false)return;
    const z=g.emotion,p=g.player,joy=z.kind==='joy';
    const u=clamp((g.clock-z.start)/(z.ready-z.start));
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
    }else braceWall(c,z.wall,still,art);
    c.restore();
  }
  return {stage,wall,perform,shatter};
})();
