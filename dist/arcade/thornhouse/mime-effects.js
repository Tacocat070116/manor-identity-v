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
  function inflow(c,p,t){
    c.save();c.translate(p.x,p.y);
    for(let i=0;i<12;i++){
      const f=(t*.49+i*.618034)%1,angle=i*2.4+f*1.55,r=100-70*f;
      const points=[];
      for(let j=0;j<7;j++){
        const a=angle-j*.064,dist=r+j*1.35;
        points.push([Math.cos(a)*dist,Math.sin(a)*dist*.68]);
      }
      c.globalAlpha=Math.sin(f*Math.PI)*.42;
      line(c,points,i%4?'#f4f4f4':'#555',i%3?.85:1.4);
      if(i%2===0){
        const [x,y]=points[0];oval(c,x,y,2.1,1.1,'#eee');
        oval(c,x+3,y+1.2,1.15,.75,'#aaa');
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
    if(joy&&g.clock>=z.ready)inflow(c,g.player,still?0:g.clock-z.ready);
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
  // Wrist positions, umbrella rotation, canopy opening, torso lean.
  const drawUmbrella=[
    [0, -4,1, 5,0,-2.68,0,0],
    [.21,-7,-4, 5,1,-2.70,0,-1.8],
    [.38,-9,-6, 5,-1,-2.19,0,-2.5],
    [.58,-7,-15, 6,-4,-1.22,.01,-1.2],
    [.77,0,-18, 8,-7,-.26,.08,1.1],
    [.91,5,-17, 9,-8,.13,1.04,1.8],
    [1,5,-15, 8,-9,.08,1,1.1]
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
  function hand(c,x,y,worn,palm=false){
    c.save();c.translate(Math.round(x),Math.round(y));
    shape(c,[[-2,0],[-2,-2],[0,-3],[2,-2],[2,1],[1,2],[-1,2]],'#1a1a1a');
    c.fillStyle=worn?'#f8f8f8':'#a6a6a6';c.fillRect(-1,-2,3,3);
    if(worn){
      c.fillStyle='#aaa';c.fillRect(-2,1,2,1);
      if(palm){
        c.fillStyle='#fff';c.fillRect(0,-4,1,3);c.fillRect(2,-3,1,3);c.fillRect(-2,-2,1,2);
      }
    }
    c.restore();
  }
  function arm(c,sx,sy,x,y,bend,worn,palm){
    const elbow=[(sx+x)/2-bend,(sy+y)/2+3];
    line(c,[[sx,sy],elbow,[x,y]],'#171717',3.6);
    line(c,[elbow,[x,y]],'#656565',2.2);
    const u=.65;line(c,[[elbow[0]*(1-u)+x*u,elbow[1]*(1-u)+y*u],[x,y]],'#d2d2d2',2.2);
    hand(c,x,y,worn,palm);
  }
  function leg(c,hip,knee,foot){
    line(c,[hip,knee,foot],'#161616',4);
    line(c,[hip,knee],'#585858',2.2);
    c.fillStyle='#c1c1c1';c.fillRect(foot[0]-1,foot[1]-2,2,1);
    shape(c,[[foot[0]-2,foot[1]-1],[foot[0]+1,foot[1]-1],[foot[0]+4,foot[1]+1],[foot[0]+4,foot[1]+2],[foot[0]-2,foot[1]+2]],'#171717');
  }
  function mime(c,lean,bob,brace){
    const hip=lean*.26;
    leg(c,[hip-1,0],[-3.5-brace,3+bob*.3],[-4-brace,7]);
    leg(c,[hip+2,0],[3+brace*1.3,3+bob*.5],[3+brace,7]);
    c.save();c.translate(0,bob);
    shape(c,[[lean-4,-8],[lean+3,-9],[lean+4,-5],[hip+3,1],[hip-3,1],[lean-4,-4]],'#1c1c1c');
    for(let i=0;i<3;i++){
      const y=-7+i*2.6,k=(y+8)/9,x=lean*(1-k)+hip*k;
      line(c,[[x-2.6,y],[x+.4,y+.4],[x+2.7,y-.2]],i%2?'#a9a9a9':'#eee',1.4);
    }
    c.fillStyle='#727272';c.fillRect(hip-3,0,6,1.5);
    c.translate(lean,-.2);
    // Bowler hat, white greasepaint, a tear and a small black collar.
    shape(c,[[-5,-15],[-3,-18],[2,-18],[5,-15],[5,-10],[2,-7],[-2,-8],[-5,-12]],'#202020');
    shape(c,[[-3,-15],[3,-15],[4,-13],[5,-12],[4,-11],[3,-9],[0,-8],[-3,-10]],'#ebebeb');
    c.fillStyle='#a0a0a0';c.fillRect(-3,-13,1,3);
    c.fillStyle='#242424';c.fillRect(1,-13,1.5,1);c.fillRect(3.5,-13,1,1);c.fillRect(1,-11.7,.9,1);c.fillRect(2,-10,2,.85);
    shape(c,[[-6,-15],[-5,-18],[-3,-20],[2,-20],[4,-18],[4,-16],[6,-15],[6,-14],[-6,-14]],'#181818');
    line(c,[[-4,-17],[-2,-18],[2,-18]],'#626262');
    line(c,[[-5,-15],[2,-15],[5,-15.5]],'#9a9a9a');
    shape(c,[[-3,-8],[0,-7],[3,-8],[2,-6],[0,-7],[-2,-6]],'#131313');
    c.restore();
  }
  function umbrella(c,x,y,angle,open){
    c.save();c.translate(x,y);c.rotate(angle);
    line(c,[[0,-20],[0,2],[-1,3],[-3,2]],'#292929',2.4);
    line(c,[[0,-20],[0,1],[-1,2],[-2,2]],'#d2d2d2',1);
    const w=2+13*open,hem=-5-open*7;
    for(let i=0;i<6;i++){
      const a=(i-3)/3,b=(i-2)/3,mid=(a+b)/2;
      const edge=q=>hem+Math.abs(q)*1.6;
      shape(c,[[0,-22],[a*w*.70,-20+3*Math.abs(a)],[a*w,edge(a)],[mid*w,edge(mid)-1.15],[b*w,edge(b)],[b*w*.70,-20+3*Math.abs(b)]],['#343434','#eee','#8a8a8a','#f8f8f8','#464646','#c0c0c0'][i]);
      line(c,[[0,-22],[a*w*.7,-20+3*Math.abs(a)],[a*w,edge(a)]],'#252525',.7);
    }
    c.fillStyle='#1a1a1a';c.fillRect(-.7,-24,1.4,2);
    c.restore();
  }
  function funnel(c,t,scale,still){
    // Project a helix onto a tapered, tilted cone. Draw only its near half over
    // the shaded core, so each ribbon visibly passes behind the next coil.
    const phase=still?1.2:t*12.8;
    c.save();c.scale(scale,scale);
    const radius=h=>3+29*Math.pow(h,.77)+2.4*Math.sin(h*Math.PI);
    const center=h=>6*h*h+Math.sin(phase*.52-h*5.4)*(1+2.7*h);
    const tilt=-.12+.052*Math.sin(phase*.48);
    c.transform(1,tilt,0,1,0,0);
    const point=(h,a)=>[center(h)+Math.sin(a)*radius(h),3-52*h+Math.cos(a)*radius(h)*.22];
    oval(c,0,5,16,3.2,'#22222264');
    const skin=c.createLinearGradient(-30,0,32,4);
    for(const [u,color] of [[0,'#646464'],[.15,'#bdbdbd'],[.39,'#fcfcfc'],[.60,'#e6e6e6'],[.88,'#b3b3b3'],[1,'#727272']])skin.addColorStop(u,color);
    const hull=[];
    for(const side of [-1,1])for(let j=0;j<=24;j++){
      const h=side<0?j/24:1-j/24;
      hull.push([center(h)+side*(radius(h)+Math.sin(phase-h*21)*1.15),3-52*h]);
    }
    shape(c,hull,skin);
    const steps=94,twist=2.15*tau;
    for(let ribbon=0;ribbon<4;ribbon++){
      const bandPhase=phase+ribbon*Math.PI/2;
      let section=[];
      function flush(){
        if(section.length>1){
          const top=section.map(([h,a])=>point(Math.min(1,h+.023+.05*h),a));
          const bottom=section.map(([h,a])=>point(h,a)).reverse();
          shape(c,[...top,...bottom],['#fcfcfc','#959595','#f3f3f3','#c5c5c5'][ribbon]);
          if(ribbon===0)line(c,top,'#fff',1.2);
        }
        section=[];
      }
      for(let j=0;j<=steps;j++){
        const h=j/steps,a=bandPhase-h*twist;
        if(Math.cos(a)>-.08)section.push([h,a]);else if(section.length)flush();
      }
      flush();
    }
    // Thin detached sheets of wind peel off the shoulder and rejoin the cone.
    for(let i=0;i<5;i++){
      const f=(t*.67+i*.618)%1,h=.19+f*.72,a=phase*.8+i*2.6,r=radius(h);
      c.beginPath();c.ellipse(center(h),3-52*h,r+4,r*.25,-.07,a,a+1.65);
      c.strokeStyle=i%2?'#fafafacc':'#abababa8';c.lineWidth=.7+f;c.stroke();
    }
    const cx=center(1);
    oval(c,cx,-49,32,7.8,'#e5e5e5');
    oval(c,cx+1,-50,25.6,5.35,'#9e9e9e');
    oval(c,cx+2,-49.4,19.3,3.2,'#ccc');
    oval(c,cx+1,-49.3,11.7,1.55,'#6c6c6c');
    for(let i=0;i<7;i++){
      const h=.13+.8*((i*.61803+t*(still?0:.53))%1);
      const a=phase+i*2.4,p=point(h,a),r=radius(h);
      c.strokeStyle=i%2?'#ffffffc9':'#dfdfdfb0';c.lineWidth=i%3?.9:1.6;
      c.beginPath();c.ellipse(center(h),p[1]-Math.cos(a)*r*.22,r+4,r*.21,-.09,a,a+.97);c.stroke();
    }
    c.restore();
  }
  function perform(c,g,still){
    const z=g.emotion,p=g.player,joy=z.kind==='joy';
    const u=clamp((g.clock-z.start)/(z.ready-z.start)),t=Math.max(0,g.clock-z.ready);
    c.save();c.translate(Math.round(p.x),Math.round(p.y));
    if(joy&&u>=1){
      const swell=ease(t/.24)*ease((z.until-g.clock)/.28);
      c.save();c.scale(still?1:Math.cos(t*13)>=0?1:-1,1);
      mime(c,1,0,.7);arm(c,-2,-7,5,-15,1.5,true,false);
      umbrella(c,5,-15,.08,1);c.restore();
      if(swell>0)funnel(c,still?0:t,swell,still);
    }else if(joy){
      c.scale(p.face||1,1);
      const [x,y,offX,offY,angle,open,lean]=sample(drawUmbrella,u);
      if(u<.58)umbrella(c,x,y,angle,Math.max(0,open));
      mime(c,lean,Math.sin(u*Math.PI)*1.2,.45);
      arm(c,lean-3,-7,x,y,2,true,false);
      arm(c,lean+3,-7,offX,offY,-1,true,false);
      if(u>=.58){umbrella(c,x,y,angle,open);hand(c,x,y,true)}
    }else if(u<1||!z.wall){
      const facing=p.x<width/2?-1:p.x>width/2?1:p.face||1;
      c.scale(facing,1);
      const [x,y,offX,offY,lean]=sample(fitGloves,u);
      mime(c,lean,.6*Math.sin(u*Math.PI),.45);
      arm(c,lean-3,-7,x,y,2,u>=.57,u>=.72);
      arm(c,lean+3,-7,offX,offY,-.8,u>=.25,u>=.37);
      // The loose white cuff first stretches between the hands, then snaps onto the wrist.
      const tug=u<.40?ease((u-.15)/.13)*(1-ease((u-.29)/.11)):ease((u-.46)/.13)*(1-ease((u-.65)/.12));
      if(tug>.01){
        const f=.2+.65*tug;
        line(c,[[x+(offX-x)*(1-f),y+(offY-y)*(1-f)],[offX,offY]],'#fafafa',2);
      }
    }else{
      const w=z.wall,moving=Math.min(1,Math.abs(w.velocity)/(ThornDungeon.TILE_WIDTH*.5));
      const side=Math.sign(w.x-p.x)||w.direction;
      const pushing=side===w.direction;
      const phase=still?1:w.travel*.42,drive=(1-Math.cos(phase))*.5;
      const lean=.75+(pushing?1:-1)*moving*(1.15+drive*1.8),bob=moving*(1.4-drive);
      c.scale(side,1);mime(c,lean,bob,moving*(1.3+drive));
      for(const [i,y] of [[0,-11],[1,-5]]){
        const lift=moving*Math.pow(Math.max(0,Math.sin(phase+i*2.7)),4);
        arm(c,lean+(i?2:-3),-7+bob,9+moving*(pushing?2:-1)-lift*3,y-lift*2,1.5+drive,true,true);
      }
    }
    c.restore();
  }
  return {stage,perform};
})();
