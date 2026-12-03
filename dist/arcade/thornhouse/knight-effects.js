'use strict';
const ThornKnightEffects=(()=>{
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
  function perimeter(i){
    const d=(i*557)%1440;
    if(d<452)return [14+d,27+4*Math.sin(d*.12)];
    if(d<720)return [465+3*Math.sin(d*.1),23+d-452];
    if(d<1172)return [466-(d-720),281+3*Math.sin(d*.13)];
    return [15+3*Math.sin(d*.12),287-(d-1172)];
  }
  function hall(c,g,still){
    const h=g.hall||g.hallAfter;if(!h||g.room!==h.room)return;
    const closing=!g.hall,age=g.clock-h.start,fade=closing?clamp(1-age/.85):clamp(age/.52);
    if(!fade)return;
    const spent=h.spent,t=still?0:g.clock,late=closing?1:clamp((age-5.9)/1.1);
    c.save();c.globalAlpha=fade;
    const wash=c.createLinearGradient(0,0,0,300);wash.addColorStop(0,'#66668066');wash.addColorStop(.48,'#78647916');wash.addColorStop(1,'#634e6480');
    c.fillStyle=wash;c.fillRect(0,0,480,300);
    for(const x of [34,108,365,438]){
      const light=c.createLinearGradient(x,8,x+47,147);
      light.addColorStop(0,'rgba(255,243,219,'+(.27+late*.12)+')');light.addColorStop(1,'rgba(255,247,234,0)');
      c.fillStyle=light;c.beginPath();c.moveTo(x-8,12);c.lineTo(x+3,12);c.lineTo(x+87,150);c.lineTo(x+49,150);c.fill();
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
        for(let i=0;i<=46;i++)pts.push([10+i*10,(side?280:23)+Math.sin(i*.9+off*2.8)*3.8]);
        line(c,pts,off?'#a18d9a':'#615664',off?.8:1.8);
      }
      for(const x of [16,463]){
        const pts=[];for(let i=0;i<27;i++)pts.push([x+Math.sin(i*.74+side)*2,22+i*10]);
        line(c,pts,'#847886');
      }
    }
    const flowers=Math.min(96,3+spent*6);
    for(let i=0;i<flowers;i++){
      const [x,y]=perimeter(i),growth=!closing&&i>=flowers-6?clamp((g.clock-h.lastPledge)*3+.22):1;
      c.save();c.translate(x,y);c.rotate(i*2.3);c.fillStyle='#827e85';c.beginPath();
      c.ellipse(3,1,3.4,1.15,-.45,0,tau);c.fill();c.restore();
      const radius=(2.1+(i%3)*.65+late*.8)*growth;
      rose(c,x,y,radius,.5+late*.5);
      if(spent&&i%4===0)rose(c,x+4,y+2,radius*.68,.6);
    }
    if(spent){
      const u=clamp((age-5.9)/1.1);
      for(const x of [18,462])for(const y of [26,279]){
        const halo=c.createRadialGradient(x,y,0,x,y,17+3*Math.min(5,spent));
        halo.addColorStop(0,'rgba(255,201,221,'+(.16+.14*u)+')');halo.addColorStop(1,'rgba(245,171,199,0)');
        c.fillStyle=halo;c.fillRect(x-34,y-34,68,68);
      }
    }
    c.globalAlpha=fade*.52;
    crest(c,h.origin.x,h.origin.y+5,15,spent?'#f5bed0':silver);
    if(!closing&&age<.72){
      c.globalAlpha=(1-age/.72)*.48;c.strokeStyle=silver;c.beginPath();c.ellipse(h.origin.x,h.origin.y,5+age*750,2+age*450,0,0,tau);c.stroke();
    }
    c.globalAlpha=fade*.62;
    for(let i=0;i<Math.min(60,6+spent*4);i++){
      const x=20+(i*71)%442,y=(i*43+218-(t*(6+i%4))%218)%218;
      if(x<78||x>399||y<52){c.fillStyle=i%3?pink:pearl;c.fillRect(x+Math.sin(t+i)*3,y,1+i%2,1)}
    }
    if(!closing&&g.clock-h.lastPledge<.4){
      const u=clamp((g.clock-h.lastPledge)/.38),[x,y]=perimeter(flowers-1);
      c.globalAlpha=1-u;line(c,[[g.player.x,g.player.y-6],[g.player.x+(x-g.player.x)*u,g.player.y+(y-g.player.y)*u]],pink);
    }
    c.restore();
  }
  function trace(c,stage,r,u,color){
    const a=r*(.35+.65*u),k=stage===5?1.8:1;
    if(stage===0)line(c,[[-a,a*.74],[a,-a*.74]],color,k);
    if(stage===1){line(c,[[-a,-a*.73],[a,a*.73]],color,k);line(c,[[-a*.68,a*.51],[a*.68,-a*.51]],'#c5cad8aa')}
    if(stage===2){c.strokeStyle=color;c.beginPath();c.ellipse(0,0,a,a*.45,-.43,-2,2.6);c.stroke()}
    if(stage===3){line(c,[[-2,a],[1,-a*1.13]],color,k);for(let i=0;i<3;i++)rose(c,4+i*2,-a*u+i*3,1)}
    if(stage===4){line(c,[[-a,-a*.4],[3,0],[-a*.3,a*.5]],color);line(c,[[a,-a*.5],[-2,0],[a*.4,a*.45]],color)}
    if(stage===5){line(c,[[-a*1.2,5],[a*.66,-2]],pink,2.4);line(c,[[-a,4],[a*.82,-3]],color,1.25);rose(c,4,-2,2+u*2,u)}
  }
  function sword(c,x,y,angle,reach=17){
    c.save();c.translate(x,y);c.rotate(angle);line(c,[[0,3],[0,-reach]],silver,1.8);
    line(c,[[-4,0],[4,0]],pink);line(c,[[0,3],[0,6]],'#b89685',2);c.restore();
  }
  function action(c,g,still,survivor){
    const h=g.hall,after=g.hallAfter,p=g.player;
    if(h&&h.room===g.room){
      c.save();
      const open=g.clock-h.start;
      if(open<.6){c.globalAlpha=clamp(1-open/.6);survivor(c,'knight',p.x-5,p.y-5,0,p.face);sword(c,p.x+6,p.y-3,0,4+clamp(open/.2)*16);rose(c,p.x,p.y-5,2.2)}
      for(const series of h.series){
        const {row,start,spacing,origin}=series,e=row.enemy;
        if(e.hp<=0)continue;
        const age=g.clock-start,r=e.r+10;
        if(age<.25){
          c.globalAlpha=clamp(1-age/.25)*.82;crest(c,e.x,e.y+3,r*.78,silver);
          const u=clamp(age/.17);rose(c,origin.x+u*7,origin.y-6+Math.sin(u*Math.PI)*2-u*6,2-u*.6);
          sword(c,origin.x+7,origin.y-3,.35,10+u*6);
        }
        for(const i of series.hits){
          const delta=g.clock-(start+spacing*(i+1)),life=i===5?.24:.16;
          if(delta<-.000001||delta>=life)continue;
          const u=clamp(delta/life),a=[2.3,-2.1,.6,1.6,3.2,2.9][i];
          c.save();c.translate(e.x,e.y-4);
          c.globalAlpha=(still?.28:.47)*(1-u);
          const echo=x=>survivor(c,'knight',x,Math.sin(a)*r*.54-4,8+i*1, x>0?-1:1);
          echo(Math.cos(a)*r);if(i===4)echo(r);
          c.globalAlpha=(1-u)*.88;trace(c,i,r,still?1:clamp(u*4+.5),silver);
          if(!still){line(c,[[-3,0],[4,-1]],pearl);line(c,[[0,-3],[0,3]],pink)}
          c.restore();
        }
      }
      for(const row of h.records.values()){
        const e=row.enemy;if(e.hp<=0||!row.hearts)continue;
        const x=e.x+e.r+4,y=e.y-9;
        c.globalAlpha=.9;rose(c,x,y,3,row.roses?1:.2);
        if(row.hearts>1){
          if(e.r>9&&row.hearts<=3){for(let i=1;i<row.hearts;i++)rose(c,x+Math.sin(i)*3,y+i*6,2.5,i<row.roses?1:.2)}
          else{c.font='bold 9px monospace';c.strokeStyle='#362b3d';c.lineWidth=2.4;c.strokeText('×'+row.hearts,x+3,y+2);c.fillStyle=pearl;c.fillText('×'+row.hearts,x+3,y+2)}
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
          c.globalAlpha=(1-u)*.85;for(const i of [0,1,2,5])trace(c,i,m.r+8,1,silver);
          c.strokeStyle=pink;c.beginPath();c.ellipse(0,0,m.r+2+u*2,m.r+3,0,0,tau);c.stroke();rose(c,m.r+3,-4,3+u*6,u);
          for(let i=0;i<7;i++){const a=i*tau/7;rose(c,Math.cos(a)*(m.r+u*14),Math.sin(a)*(m.r+u*10),1.4,1)}
        }
        c.restore();
      }
    }
    for(const m of after.marks){
      if(!m.won)continue;
      const u=clamp((t-.08)/.63);
      for(let i=0;i<Math.min(m.hearts,10);i++){
        const v=clamp(u*(1+i*.018)),dx=after.room===g.room?m.x:p.x-24,dy=after.room===g.room?m.y:p.y-18;
        c.globalAlpha=clamp((1-t)*3);
        rose(c,dx+(p.x-dx)*v+Math.sin(v*Math.PI)*(i*3-5),dy+(p.y-6-dy)*v-Math.sin(v*Math.PI)*(13+i*3),3-v,1-v);
      }
      if(u>=.9){c.fillStyle=pink;c.font='12px serif';c.fillText('♥',p.x-4,p.y-5)}
    }
    c.restore();
  }
  return {hall,action};
})();
