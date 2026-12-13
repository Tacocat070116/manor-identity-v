'use strict';
const ThornKnightEffects=(()=>{
  const {W,H}=ThornDungeon;
  const pink='#f7b8cf',bud='#bd6c8c',pearl='#fff6e8',silver='#e5eff7',shadow='#65576e';
  const tau=Math.PI*2,clamp=n=>Math.max(0,Math.min(1,n));
  function line(c,points,color,width=1){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);
    for(const p of points.slice(1))c.lineTo(...p);
    c.stroke();
  }
  function rose(c,x,y,r,open=1){
    c.save();c.translate(x,y);c.lineWidth=.8;
    for(let i=0;i<5;i++){
      c.rotate(tau/5);c.fillStyle=i%2?pink:bud;c.beginPath();
      c.ellipse(0,-r*(.16+.25*open),r*.43,r*(.5+.17*open),i*.18,0,tau);c.fill();
    }
    c.strokeStyle='#fff1da';c.beginPath();c.arc(0,0,r*.34,-.7,4.2);c.stroke();c.restore();
  }
  function crest(c,x,y,r,colour){
    c.strokeStyle=colour;c.lineWidth=.8;c.beginPath();c.ellipse(x,y,r,r*.48,0,0,tau);c.stroke();
    for(let i=0;i<6;i++){
      const a=i*tau/6,b=a+.48;
      line(c,[[x+Math.cos(a)*r,y+Math.sin(a)*r*.48],[x+Math.cos(b)*r*.7,y+Math.sin(b)*r*.36],[x+Math.cos(a+.9)*r,y+Math.sin(a+.9)*r*.48]],colour);
    }
    rose(c,x,y,Math.max(2,r*.18));
  }
  // Keep the timing and order of blooms while tracing the room perimeter.
  function perimeter(d){
    if(d<452)return [14+d*(W-28)/452,27+4*Math.sin(d*.12)];
    if(d<720)return [W-15+3*Math.sin(d*.1),23+(d-452)*(H-32)/268];
    if(d<1172)return [W-14-(d-720)*(W-28)/452,H-19+3*Math.sin(d*.13)];
    return [15+3*Math.sin(d*.12),H-13-(d-1172)*(H-32)/268];
  }
  const openingRoses=[105,605,1205].map(perimeter);
  const rosesPerDuel=9;
  // Opposite edges get the same nine sprigs in the same order and at the same sizes.
  const duelRoses=Array.from({length:ThornKnight.capacity+1},(_,duel)=>
    Array.from({length:rosesPerDuel},(_,i)=>perimeter((48+(i*4%rosesPerDuel)*160+[0,720,40][duel])%1440)));
  function sprig(c,position,i,growth,late,turn=0){
    if(growth<=0)return;
    const [x,y]=position;
    c.save();c.translate(x,y);c.rotate(i*2.3+turn);c.scale(growth,growth);
    c.fillStyle='#788580';c.beginPath();c.ellipse(3.1,1,3.4,1.15,-.45,0,tau);c.fill();
    c.fillStyle='#95a096';c.beginPath();c.ellipse(-2.7,1.5,2.6,1.1,.56,0,tau);c.fill();
    rose(c,0,0,2.1+i%3*.65+late*.8,growth*(.58+late*.42));c.restore();
  }
  function driftingPetals(c,elapsed,fade,still){
    // Stagger the wind paths at opening; use hall time so pausing also pauses the petals.
    const t=still?0:elapsed,count=still?6:12;
    c.save();
    for(let i=0;i<count;i++){
      const u=(.08+i*.618034+t/(13+i%5))%1;
      const sway=t*(.72+i%3*.13)+i*2.4;
      const x=Math.round(-9+u*(W+18)+Math.sin(sway)*5);
      const y=Math.round(16+i*83%(H-100)+u*48+Math.sin(sway*.9+i)*7);
      const edge=clamp(Math.max((104-x)/68,(x-(W-104))/68,(84-y)/52,(y-(H-86))/52));
      c.globalAlpha=fade*(.35+.38*edge)*clamp(Math.min(u,1-u)*16);
      const curl=Math.sin(sway+i),lean=curl<0?-1:1;
      c.fillStyle=i%3===0?'#f2a5bf':'#e8a4bf';
      if(Math.abs(curl)<.26){
        c.fillRect(x,y,2,3);c.fillRect(x+lean,y+2,2,1);
      }else{
        c.fillRect(x,y,3,3);c.fillRect(x+lean,y-1,2,1);c.fillRect(x+lean,y+2,3,1);
        c.fillStyle='#ffd2dc';c.fillRect(x+1,y,2,1);
      }
    }
    c.restore();
  }
  function hall(c,g,still){
    const h=g.hall||g.hallAfter;if(!h||g.room!==h.room)return;
    const closing=!g.hall,age=g.clock-h.start,fade=closing?clamp(1-age/.85):clamp(age/.52);
    if(!fade)return;
    const pledges=h.pledges,elapsed=g.clock-(h.openedAt??h.start),late=clamp((elapsed-5.9)/1.1);
    c.save();c.globalAlpha=fade;
    const wash=c.createLinearGradient(0,0,0,H);wash.addColorStop(0,'#66668066');wash.addColorStop(.48,'#78647916');wash.addColorStop(1,'#634e6480');
    c.fillStyle=wash;c.fillRect(0,0,W,H);
    for(const x of [34,108,W-115,W-42]){
      const light=c.createLinearGradient(x,8,x+47,177);
      light.addColorStop(0,'rgba(255,243,219,'+(.27+late*.12)+')');light.addColorStop(1,'rgba(255,247,234,0)');
      c.fillStyle=light;c.beginPath();c.moveTo(x-8,12);c.lineTo(x+3,12);c.lineTo(x+87,180);c.lineTo(x+49,180);c.fill();
      for(const offset of [0,3]){
        c.strokeStyle=offset?'#e7e3eb86':shadow;c.lineWidth=offset?1:3;c.beginPath();c.moveTo(x-12+offset,54);c.lineTo(x-12+offset,24);
        c.quadraticCurveTo(x-12+offset,16,x,7+offset);c.quadraticCurveTo(x+12-offset,16,x+12-offset,24);c.lineTo(x+12-offset,52);c.stroke();
      }
      line(c,[[x,10],[x,49]],'#f9efdbb0');line(c,[[x-9,30],[x+9,30]],'#ede5d89c');
      for(const side of [-1,1]){
        line(c,[[x,15],[x+side*6,22],[x,28]],'#eadacabd');
        line(c,[[x+side*12,33],[x+side*12,62],[x+side*15,65]],'#ddd5d387');
      }
      c.fillStyle='#fff1d4';c.fillRect(x-1,19,2,2);
    }
    for(const side of [0,1]){
      for(const off of [0,1]){
        const pts=[];
        for(let i=0;10+i*10<=W-10;i++)pts.push([10+i*10,(side?H-20:23)+Math.sin(i*.9+off*2.8)*3.8]);
        line(c,pts,off?'#a18d9a':'#615664',off?.8:1.8);
      }
      for(const x of [16,W-17]){
        const pts=[];for(let i=0;22+i*10<=H-18;i++)pts.push([x+Math.sin(i*.74+side)*2,22+i*10]);
        line(c,pts,'#847886');
      }
    }
    for(let i=0;i<openingRoses.length;i++)sprig(c,openingRoses[i],i,1,late);
    for(let duel=0;duel<pledges.length;duel++){
      const since=g.clock-pledges[duel].at;
      for(let i=0;i<rosesPerDuel;i++){
        const growth=still?1:clamp((since-i*.021)/.36);
        sprig(c,duelRoses[duel][i],i,growth,late,duel*Math.PI);
      }
    }
    if(pledges.length){
      for(const x of [18,W-18])for(const y of [26,H-21]){
        const halo=c.createRadialGradient(x,y,0,x,y,17+3*pledges.length);
        halo.addColorStop(0,'rgba(255,201,221,'+(.16+.14*late)+')');halo.addColorStop(1,'rgba(245,171,199,0)');
        c.fillStyle=halo;c.fillRect(x-34,y-34,68,68);
      }
    }
    c.globalAlpha=fade*.52;
    crest(c,h.origin.x,h.origin.y+5,15,pledges.length?'#f5bed0':silver);
    if(!closing&&age<.72){
      c.globalAlpha=(1-age/.72)*.48;c.strokeStyle=silver;c.beginPath();c.ellipse(h.origin.x,h.origin.y,5+age*750,2+age*450,0,0,tau);c.stroke();
    }
    driftingPetals(c,elapsed,fade,still);
    if(!closing&&!still){
      for(let duel=0;duel<pledges.length;duel++){
        const {at,origin}=pledges[duel],u=clamp((g.clock-at)/.38);
        if(u>=1)continue;
        const [x,y]=duelRoses[duel][0],oy=origin.y-6;
        c.globalAlpha=fade*(1-u);line(c,[[origin.x,oy],[origin.x+(x-origin.x)*u,oy+(y-oy)*u]],pink);
      }
    }
    c.restore();
  }
  const roseLight='#ff8bbd',bladeLight='#f5ffff';
  // Each path is expressed in target radii; the same curve guides the blade and its echo.
  const cuts=[
    [-1.18,.78,-.32,.30,1.02,-.90],
    [-1.04,-.86,-.14,-.27,1.12,.76],
    null,
    [-.20,1.10,.04,.15,.18,-1.16],
    [-1.14,-.55,-.28,-.20,.58,.40],
    [-1.54,.32,-.45,.11,.99,-.25]
  ];
  function bladePoint(stage,t,r,side){
    if(stage===6){
      const angle=-.8+t*tau;
      return [Math.cos(angle)*r,Math.sin(angle)*r];
    }
    if(stage===2){
      const angle=-2.7+t*5.6;
      return [Math.cos(angle)*r,(Math.sin(angle)*.54-Math.cos(angle)*.23)*r];
    }
    const [ax,ay,bx,by,cx,cy]=cuts[stage],v=1-t;
    return [side*r*(v*v*ax+2*v*t*bx+t*t*cx),r*(v*v*ay+2*v*t*by+t*t*cy)];
  }
  function bladeTrail(c,stage,r,tip,side){
    const left=[],right=[],ridge=[],veil=[];
    for(let i=0;i<=14;i++){
      const f=i/14,t=f*tip,[x,y]=bladePoint(stage,t,r,side);
      const [aheadX,aheadY]=bladePoint(stage,t+.005,r,side);
      const dx=aheadX-x,dy=aheadY-y,length=Math.hypot(dx,dy)||1;
      const half=(stage===5?4.5:3.4)*Math.sin(Math.PI*f);
      const sweep=half*(stage===5?1.6:3.1);
      veil.push([x-dy*sweep/length,y+dx*sweep/length]);
      left.push([x-dy*half/length,y+dx*half/length]);
      right.push([x+dy*half/length,y-dx*half/length]);ridge.push([x,y]);
    }
    c.beginPath();c.moveTo(...veil[0]);for(const p of veil)c.lineTo(...p);
    for(let i=left.length-1;i>=0;i--)c.lineTo(...left[i]);
    c.closePath();c.fillStyle='#ff7dab4a';c.fill();line(c,veil,'#ffc9e098');
    c.beginPath();c.moveTo(...left[0]);for(const p of left)c.lineTo(...p);
    for(let i=right.length-1;i>=0;i--)c.lineTo(...right[i]);
    c.closePath();c.fillStyle=roseLight;c.fill();
    line(c,left,'#5f304b',1.4);line(c,right,'#ffcade',1.3);line(c,ridge,bladeLight,stage===5?2.4:1.6);
  }
  function sword(c,x,y,angle,reach=17){
    c.save();c.translate(x,y);c.rotate(angle);
    c.beginPath();c.moveTo(-1.8,0);c.lineTo(-1.4,-reach*.76);c.lineTo(0,-reach);c.lineTo(1.7,-reach*.69);c.lineTo(1.8,0);c.closePath();
    c.fillStyle=silver;c.fill();line(c,[[0,1],[0,-reach+2]],bladeLight);
    line(c,[[-4,-1],[0,0],[4,-1]],roseLight,1.6);line(c,[[0,1],[0,5]],'#b89685',2);c.restore();
  }
  function star(c,x,y,r){
    c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.18,y-r*.2);c.lineTo(x+r*.8,y);
    c.lineTo(x+r*.18,y+r*.2);c.lineTo(x,y+r);c.lineTo(x-r*.18,y+r*.2);
    c.lineTo(x-r*.8,y);c.lineTo(x-r*.18,y-r*.2);c.closePath();c.fillStyle=pearl;c.fill();
  }
  function bloom(c,x,y,r,u,still){
    c.save();c.translate(x,y);const size=r*(.78+.22*u);
    for(let i=0;i<8;i++){
      const a=i*tau/8+(still?0:u*.15),dx=Math.cos(a),dy=Math.sin(a);
      c.save();c.rotate(a);c.beginPath();c.moveTo(size*.25,0);
      c.quadraticCurveTo(size*.69,-size*.32,size,0);c.quadraticCurveTo(size*.64,size*.22,size*.25,0);
      c.strokeStyle=i%2?silver:roseLight;c.lineWidth=1.25;c.stroke();c.restore();
      if(!still&&i%2===0)star(c,dx*(size+3),dy*(size+3),2.6);
    }
    rose(c,0,0,Math.min(9,r*.35),u);c.restore();
  }
  function targetMark(c,e,active,still,time){
    const r=e.r*(e.r>9?1.85:1.4)+9,cy=e.y-4,drift=still?0:Math.sin(time*6)*1.3;
    for(const side of [-1,1]){
      const x=e.x+side*(r+drift),notch=[[x+side*6,cy-8],[x,cy],[x+side*6,cy+8]];
      line(c,notch,'#542039',4);line(c,notch,active?'#ff87bf':'#e5acce',2);
      star(c,x+side*6,cy,active?3:2);
    }
    if(active){
      const side=e.x+r+9<ThornGame.W?1:-1,x=e.x+side*(r-2),y=cy-r*.48;
      line(c,[[x,y+5],[x,y+8],[x-side*5,y+12]],'#ffb0d0',1.6);
      rose(c,x,y,4.5);
    }
  }
  function focus(c,g,still){
    const h=g.hall;if(!h||h.room!==g.room)return;
    c.save();const marked=new Set();
    for(const s of h.series){
      const e=s.row.enemy;if(e.hp<=0||e.shield||!g.enemies.includes(e))continue;
      marked.add(e);const u=(g.clock-s.start)/.33;
      if(u<0||u>=1)continue;
      const ox=s.origin.x,oy=s.origin.y-5,dx=e.x-ox,dy=e.y-4-oy;
      c.save();c.globalAlpha=(1-u)*.85;c.setLineDash([5,5]);line(c,[[ox,oy],[ox+dx,oy+dy]],roseLight,1.6);
      c.setLineDash([]);if(!still)star(c,ox+dx*u,oy+dy*u,4);c.restore();
    }
    if(marked.size){for(const e of marked)targetMark(c,e,true,still,g.clock)}
    else if(h.hearts>0||h.bonusDuel){const next=ThornKnight.target(g);if(next)targetMark(c,next,false,still,g.clock)}
    c.restore();
  }
  function strike(c,survivor,stage,r,u,still,side,finish){
    const tip=still?1:.24+.76*(1-Math.pow(1-clamp(u/.65),2));
    const fade=still?.68:1-clamp((u-.43)/.57);
    c.save();c.globalAlpha=fade;
    bladeTrail(c,stage,r,tip,side);
    const [x,y]=bladePoint(stage,tip,r,side),[nx,ny]=bladePoint(stage,tip+.01,r,side);
    const direction=Math.atan2(ny-y,nx-x);
    if(still){
      const [ex,ey]=bladePoint(stage,.16,r,side);
      c.save();c.globalAlpha=.38;survivor(c,'knight',ex,ey-4,8+stage,Math.cos(direction)<0?-1:1);c.restore();
    }else{
      const travel=.07+.68*clamp(u/.73);
      const [ex,ey]=bladePoint(stage,travel,r,side);
      const [tx,ty]=bladePoint(stage,Math.max(0,travel-.21),r,side);
      c.save();c.globalAlpha=fade*.24;survivor(c,'knight',tx,ty-4,8+stage,Math.cos(direction)<0?-1:1);c.restore();
      c.save();c.translate(ex,ey);c.rotate(Math.cos(direction)*(finish?.38:.25));
      c.scale(1.22,1.22);c.globalAlpha=fade*.72;
      survivor(c,'knight',0,-4,8+stage,Math.cos(direction)<0?-1:1);
      sword(c,Math.cos(direction)*6,0,direction+Math.PI/2,finish?24:18);c.restore();
      star(c,x,y,finish?8:4.2);
      for(let i=0;i<3;i++){
        const a=stage*1.8+i*2.1,d=(.23+.5*u)*r;
        c.fillStyle=i===0?pearl:roseLight;c.beginPath();
        c.ellipse(Math.cos(a)*d,Math.sin(a)*d*.73,2.6,1.1,a+u,0,tau);c.fill();
      }
    }
    if(finish)bloom(c,0,0,Math.min(24,r*.56),u,still);
    c.restore();
  }
  function heartShards(c,x,y,u,still){
    c.save();c.translate(x,y);c.globalAlpha=1-u;
    for(let i=0;i<6;i++){
      const a=i*tau/6-.9,r=still?8:4+u*10;
      const dx=Math.cos(a)*r,dy=Math.sin(a)*r*.74;
      c.fillStyle=i%2?pink:roseLight;c.fillRect(Math.round(dx),Math.round(dy),2,2);
      c.fillStyle=silver;c.fillRect(Math.round(dx)+1,Math.round(dy)-1,1,1);
    }
    c.restore();
  }
  function action(c,g,still,survivor){
    const h=g.hall,after=g.hallAfter,p=g.player;
    if(h&&h.room===g.room){
      c.save();
      const guardAge=g.clock-h.guardAt;
      if(guardAge>=0&&guardAge<.32)heartShards(c,p.x,p.y-6,guardAge/.32,still);
      const open=g.clock-h.start;
      if(open<.6){c.globalAlpha=clamp(1-open/.6);survivor(c,'knight',p.x-5,p.y-5,0,p.face);sword(c,p.x+6,p.y-3,0,6+clamp(open/.2)*24);rose(c,p.x,p.y-5,3.5)}
      for(const series of h.series){
        const {row,start,spacing,origin}=series,e=row.enemy;
        if(e.hp<=0||!g.enemies.includes(e))continue;
        const age=g.clock-start,r=27+e.r*1.35;
        if(age<.25){
          c.globalAlpha=clamp(1-age/.25)*.82;crest(c,e.x,e.y+3,e.r+9,silver);
          const u=clamp(age/.17);rose(c,origin.x+u*7,origin.y-6+Math.sin(u*Math.PI)*2-u*6,2-u*.6);
          sword(c,origin.x+7,origin.y-3,.35,13+u*10);
        }
        for(const i of series.hits){
          const delta=g.clock-(start+spacing*(i+1)),finish=i===series.count-1,life=finish?.44:.23;
          if(delta<-.000001||delta>=life)continue;
          const u=clamp(delta/life);
          const sweep=finish&&series.sweep;
          c.save();c.translate(sweep?sweep.x:e.x,sweep?sweep.y:e.y-4);
          strike(c,survivor,i,sweep?h.engraving.sweepRadius:r,u,still,1,finish);
          if(i===4)strike(c,survivor,i,r,u,still,-1);
          c.restore();
        }
      }
      for(const row of h.records.values()){
        const e=row.enemy;if(e.hp<=0||!row.duels||!g.enemies.includes(e))continue;
        const x=e.x+e.r+4,y=e.y-9;
        c.globalAlpha=.9;rose(c,x,y,3,row.roses?1:.2);
        if(row.duels>1){
          if(e.r>9&&row.duels<=3){for(let i=1;i<row.duels;i++)rose(c,x+Math.sin(i)*3,y+i*6,2.5,i<row.roses?1:.2)}
          else{c.font='bold 9px Galmuri11, monospace';ThornPixels.text(c,'×'+row.duels,x+3,y+2,pearl,'#362b3d')}
        }
        if(row.damage){c.globalAlpha=.44;c.save();c.translate(e.x-e.r-1,e.y+4);line(c,[[-2,4],[1,-1],[0,1],[3,-4]],silver);c.restore()}
      }
      c.restore();
    }
    if(!after)return;
    const t=g.clock-after.start;if(t<0||t>1)return;
    c.save();
    if(after.room===g.room){
      c.globalAlpha=clamp(1-t/.55)*.64;survivor(c,'knight',p.x-7,p.y-5,0,p.face);sword(c,p.x-3,p.y-4,t<.18?0:clamp((t-.18)/.3)*1.5);
      for(const m of after.marks){
        const u=clamp(t/.45);c.save();c.translate(m.x,m.y-3);
        if(m.damage>0&&u<1){
          c.globalAlpha=(1-u)*.90;
          bloom(c,0,0,m.r+26,u,still);
          for(const i of [0,1])bladeTrail(c,i,m.r+23,1,1);
          c.strokeStyle=pink;c.beginPath();c.ellipse(0,0,m.r+2+u*2,m.r+3,0,0,tau);c.stroke();rose(c,m.r+3,-4,3+u*6,u);
          for(let i=0;i<7;i++){const a=i*tau/7;rose(c,Math.cos(a)*(m.r+u*14),Math.sin(a)*(m.r+u*10),1.4,1)}
        }
        c.restore();
      }
    }
    if(after.room===g.room&&after.unused&&t<.36){
      for(let i=0;i<after.unused;i++)heartShards(c,p.x+(i*2-after.unused+1)*8,p.y-15,t/.36,still);
    }
    c.restore();
  }
  return {hall,focus,action};
})();
