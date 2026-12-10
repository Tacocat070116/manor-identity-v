'use strict';
const ThornShotgunEffects=(()=>{
  const clamp=n=>Math.max(0,Math.min(1,n));
  const colours={k:'#28212e',w:'#753c39',r:'#ad5540',o:'#dc8c55',b:'#a16d45',g:'#dbad63',
    l:'#fbe1a0',d:'#20454b',t:'#327778',j:'#5cb1a4',h:'#b6e1cb',s:'#43505a'};
  // The two heights of the muzzle, brass ferrules and stepped walnut stock are
  // painted on the same pixel grid as the survivor. The fore-end travels separately.
  const rows=[
    '                      kk  ',
    '            kkkkkkkkkkgkkk',
    '        kkkkljjjjhjjjjgjlk',
    '        kggbtjjjttttttbtjk',
    '  kkkkkkbglbtdddddddddgtkk',
    'kkorrrrogogbssttttttttbddk',
    'korroorbwkkgkkkkkkkkkkkkkk',
    'kwrrwwkk  kgk             ',
    'kwrwkk   kk k             ',
    'kkkkk     kk              '
  ];
  let body;
  function gunBody(c){
    if(!body){
      body=document.createElement('canvas');body.width=26;body.height=10;
      const ink=ThornPixels.context(body);
      rows.forEach((row,y)=>{
        for(let x=0;x<row.length;x++){
          if(row[x]===' ')continue;
          ink.fillStyle=colours[row[x]];ink.fillRect(x,y,1,1);
        }
      });
      ThornPixels.freeze(body);
    }
    c.drawImage(body,-7,-5);
  }
  function rect(c,x,y,w,h,col){
    c.fillStyle=col;c.fillRect(x,y,w,h);
  }
  function shape(c,points,ink){
    c.fillStyle=ink;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();c.fill();
  }
  function foreEnd(c,x){
    rect(c,x,1,8,3,colours.k);rect(c,x+1,1,6,2,colours.r);
    for(const offset of [1,3,5])rect(c,x+offset,1,1,1,colours.o);
    rect(c,x+2,3,3,1,'#c4a383');rect(c,x+4,2,2,1,'#ebc8a1');
  }
  function clip(c,x,y,tint){
    rect(c,x,y,4,5,colours.k);rect(c,x+1,y+1,2,3,tint);
    rect(c,x,y,4,1,colours.g);rect(c,x+1,y,2,1,colours.l);
  }
  function discharge(c,age,still,alt){
    if(age<.075){
      const power=1-age/.075;
      c.save();c.translate(19,-1);
      const length=still?6:8+power*8;
      c.scale(length/15,still?.7:.68+power*.32);
      shape(c,[0,-2,4,-2,8,-5,7,-2,12,-3,10,-1,15,0,9,1,12,3,6,2,8,5,3,2,0,2],'#efa963');
      shape(c,[0,-1,4,-1,7,-3,6,-1,11,0,6,1,7,3,3,1,0,1],'#fff2aa');
      rect(c,0,-1,4,2,'#fffce0');c.restore();
    }
    if(still||age>.27)return;
    const u=clamp((age-.045)/.22);
    if(u>0&&u<1){
      c.save();c.globalAlpha*=.55*(1-u);
      // Separate puffs drift up and clear the sightline between salvos.
      for(const [dx,dy,sz] of [[0,-1,3],[3,2,2],[-2,-3,2]]){
        const x=20+dx+7*u,y=-1+dy-5*u;
        rect(c,Math.round(x),Math.round(y),sz,2,'#d5cdb4');
      }
      c.restore();
    }
    if(age<.08&&age>0){
      const x=Math.round(24+age*88);
      rect(c,x,alt?-4:3,2,1,'#ffde90');rect(c,x-3,alt?3:-3,1,1,'#ffeebe');
    }
  }
  function brace(c,g,owner,still){
    const shot=owner.lastScatter;
    if(still||!shot)return;
    const kick=1-clamp((g.clock-shot.at)/.16);
    if(kick<=0)return;
    // The upper body takes the recoil while the feet stay planted.
    c.translate(owner.x,owner.y+7);
    c.transform(1,0,.12*kick*Math.cos(shot.angle),1-.05*kick,0,0);
    c.translate(-owner.x,-owner.y-7);
  }
  function held(c,g,owner,still){
    const shot=owner.lastScatter,age=shot?Math.max(0,g.clock-shot.at):Infinity;
    const target=owner===g.player?g.attackTarget:owner.attackTarget;
    const hasTarget=target&&target.hp>0;
    const aim=shot&&age<.38?shot.angle:hasTarget?Math.atan2(target.y-owner.y,target.x-owner.x):
      owner.face<0?Math.PI-.16:.16;
    const side=Math.cos(aim)<0?-1:1;
    const pitch=Math.atan2(Math.sin(aim),Math.abs(Math.cos(aim)));
    const kick=still?0:(1-clamp(age/.18))**2;
    const cycling=!still&&age>=.09&&age<.38?Math.sin(Math.PI*(age-.09)/.29):0;
    const timeLeft=(owner.reloadUntil||0)-g.clock;
    const reload=timeLeft>0?clamp(1-timeLeft/(owner.reloadUntil-(owner.reloadStartedAt??shot?.at??g.clock)||1)):0;
    // A dipped barrel and a clip rising into the receiver read on a paused frame, too.
    const open=timeLeft>0?(still?1:clamp((reload-.08)/.20)*clamp((1-reload)/.21)):0;
    const tint=ThornShotgun.colors[g.shotgunColor]?.tint||'#74b8ae';
    c.save();c.translate(Math.round(owner.x),Math.round(owner.y)-4);c.scale(side,1);
    c.rotate(pitch*(1-open)+open*.47-.21*kick);c.translate(-Math.round(3*kick),0);
    gunBody(c);
    if(open>0){
      const travel=still?4:Math.round(7*Math.sin(Math.PI*clamp((reload-.1)/.65)));
      clip(c,3,2+travel,tint);
      rect(c,2,4+travel,2,2,'#dfb691');
    }else{
      rect(c,3,0,3,2,tint);rect(c,1,1,2,2,'#dfb691');
    }
    foreEnd(c,8-Math.round(cycling*3));
    if(!still&&age>=.11&&age<.40){
      const u=(age-.11)/.29;
      c.save();c.translate(3-9*u,-2-10*Math.sin(u*Math.PI)+3*u);c.rotate(-u*4.7);
      rect(c,-2,-1,4,2,'#be8349');rect(c,-2,-1,1,2,'#fae29b');c.restore();
    }
    if(age<.27){
      const tip={x:owner.x+Math.cos(aim)*29,y:owner.y+Math.sin(aim)*29};
      if(g.clearPath(owner,tip,1))discharge(c,age,still,owner.volley%2);
    }
    c.restore();
  }
  function pellet(c,b,still,facing){
    const from=b.attack.origin,travel=Math.hypot(b.x-from.x,b.y-from.y);
    // The shot is emitted at the owner's physics pivot. Hide the part inside the
    // weapon and taper the height to zero so the tracer arrives at its actual contact.
    if(!b.returning&&travel<15)return;
    const lift=b.returning?0:4*clamp(1-(travel-15)/25);
    c.translate(-Math.sin(facing)*lift,-Math.cos(facing)*lift);
    c.scale(ThornShotgun.pelletScale,ThornShotgun.pelletScale);
    if(!still){
      rect(c,-8,-.5,6,1,'#dacfa680');rect(c,-4,-.5,3,1,'#fff0cb');
    }
    rect(c,-2,-2,3,4,'#544b48');rect(c,-3,-1,5,2,'#544b48');
    rect(c,-2,-1,3,2,b.tint||'#c8d7c5');rect(c,-1,-1,2,1,'#fff6da');
  }
  return {brace,held,pellet};
})();
