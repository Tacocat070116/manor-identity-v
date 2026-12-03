'use strict';
const ThornMercenary=(()=>{
  const duration=2,speedFactor=1.5,radius=36,body=6,lock=.1,delay=3,relief=.5,epsilon=1e-8;
  const summary='상처투성이 팔꿈치 보호대를 획득하면 데하가 결사 돌파로 바뀌고 굳은 의지가 활성화됩니다. 돌파 중에도 일반 공격을 계속하며, 기술을 다시 눌러 원하는 위치에서 제동 강타를 펼칠 수 있습니다.';
  function sections(cooldown=14){
    return [
      ['결사 돌파 · 쿨타임 '+cooldown+'초','최대 2초 동안 현재 이동 속도의 1.5배로 돌파합니다. 이동 조작으로 즉시 방향을 바꾸고, 손을 떼면 그 방향으로 계속 나아갑니다. 통과한 적마다 한 번씩 공격력의 120% 피해를 줍니다. 적 몸통의 접촉 피해를 피하며, 투사체·바닥 공격·별도 공격 판정은 그대로 받습니다. 벽이나 장애물에 처음 닿으면 반동으로 방향을 바꾸며 0.1초 뒤 다시 조향할 수 있습니다. 두 번째 충돌에는 제동 강타가 발동합니다. 쿨타임은 돌파 종료 시 시작됩니다.'],
      ['제동 강타','돌파 중 기술을 다시 누르거나 2초가 지나면 제자리에서 멈춰 반경 36px의 적에게 공격력의 180% 피해를 줍니다. 통과한 적에게도 명중합니다. 한 기 이상에게 직접 피해를 주면 가장 먼저 적용될 미정산 피해부터 합계 최대 ½칸을 줄입니다. 여러 적을 맞혀도 경감량은 같으며, 남는 경감량으로 체력을 회복하거나 보호막을 얻지는 않습니다.'],
      ['굳은 의지','방어 효과를 적용한 뒤 남은 피해를 각 피격으로부터 3초 뒤에 받습니다. 다시 맞거나 기술을 써도 앞선 피해의 적용 시각은 그대로입니다. 제동 강타로 줄이고 남은 피해는 원래 시각에 적용됩니다. 방과 층을 옮겨도 예약은 유지되며, 일반 회복은 현재 체력만 회복합니다.']
    ];
  }
  function init(g){g.rush=null;g.wounds=[];g.lastMercMove=null;g.victoryAfterWounds=false}
  function start(g,input){
    const p=g.player,heading=input&&(input.x||input.y)?input:g.lastMercMove||{x:p.face,y:0};
    const n=Math.hypot(heading.x,heading.y),dir={x:heading.x/n,y:heading.y/n};
    g.rush={x:dir.x,y:dir.y,end:g.clock+duration,lockedUntil:0,bounced:false,hits:new Set(),shears:new Set(),clipped:new Set()};
    p.dx=dir.x;p.dy=dir.y;if(dir.x)p.face=Math.sign(dir.x);
  }
  function reserve(g,kind,source,amount){
    const wound={kind,amount,due:g.clock+delay,attacker:source?.owner??(kind==='contact'||g.enemies.includes(source)?source?.id:null),room:g.room};
    g.wounds.push(wound);
    return wound;
  }
  function settle(g,now){
    while(g.wounds.length&&g.wounds[0].due<=now+epsilon){
      const wound=g.wounds.shift();
      g.applyWound(wound);
      if(g.phase!=='play')return;
    }
  }
  function reduce(g){
    let left=relief;
    while(left>0&&g.wounds.length){
      const first=g.wounds[0],used=Math.min(left,first.amount);
      left-=used;first.amount-=used;
      if(first.amount<=epsilon)g.wounds.shift();
    }
    if(left<relief){
      g.relievedUntil=g.clock+.28;g.relievedAmount=relief-left;
      g.heroEffect('braceRelief',g.player,g.player,.28);g.event('woundRelief');
    }
  }
  // Earliest intersection against a finite segment. A zero-radius trace also clips strikes at thin walls.
  function terrain(g,p,dx,dy,length,r,withBounds){
    let best=Infinity,nx=0,ny=0,vertical=false,horizontal=false;
    function hit(t,x,y){
      if(t < -epsilon||t>length+epsilon||t>best+epsilon||dx*x+dy*y>=-epsilon)return;
      if(t<best-epsilon){best=Math.max(0,t);nx=x;ny=y;vertical=false;horizontal=false}
      else {nx+=x;ny+=y}
      if(!x)horizontal=true;if(!y)vertical=true;
    }
    if(withBounds){
      if(dx<0)hit((19-p.x)/dx,1,0);if(dx>0)hit((461-p.x)/dx,-1,0);
      if(dy<0)hit((26-p.y)/dy,0,1);if(dy>0)hit((278-p.y)/dy,0,-1);
    }
    for(const b of g.beds){
      const l=b.x,t=b.y,right=l+b.w,bottom=t+b.h;
      if(Math.max(p.x,p.x+dx*length)+r<l||Math.min(p.x,p.x+dx*length)-r>right||
         Math.max(p.y,p.y+dy*length)+r<t||Math.min(p.y,p.y+dy*length)-r>bottom)continue;
      if(dx){
        const side=dx>0?-1:1,d=((dx>0?l:right)+side*r-p.x)/dx,y=p.y+d*dy;
        if(y>=t-epsilon&&y<=bottom+epsilon)hit(d,side,0);
      }
      if(dy){
        const side=dy>0?-1:1,d=((dy>0?t:bottom)+side*r-p.y)/dy,x=p.x+d*dx;
        if(x>=l-epsilon&&x<=right+epsilon)hit(d,0,side);
      }
      if(!r)continue;
      // The engine uses a circular player against rectangular props, including their rounded offset corners.
      for(const sx of [-1,1])for(const sy of [-1,1]){
        const x=sx<0?l:right,y=sy<0?t:bottom,ox=p.x-x,oy=p.y-y;
        const dot=ox*dx+oy*dy,disc=dot*dot-(ox*ox+oy*oy-r*r);
        if(disc<=0)continue;
        const d=-dot-Math.sqrt(disc),cx=ox+dx*d,cy=oy+dy*d;
        if(cx*sx>epsilon&&cy*sy>epsilon)hit(d,cx/r,cy/r);
      }
    }
    if(!Number.isFinite(best))return null;
    const norm=Math.hypot(nx,ny);return {distance:Math.min(length,best),nx:nx/norm,ny:ny/norm,corner:vertical&&horizontal};
  }
  function visible(g,p,e){
    const x=e.x-p.x,y=e.y-p.y,n=Math.hypot(x,y);
    return !n||!terrain(g,p,x/n,y/n,n,0,false);
  }
  function sweep(g,a,b,e,rush){
    if(e.hp<=0||e.shield)return;
    const dx=b.x-a.x,dy=b.y-a.y,length2=dx*dx+dy*dy;
    const t=length2?Math.max(0,Math.min(1,((e.x-a.x)*dx+(e.y-a.y)*dy)/length2)):0;
    const near={x:a.x+dx*t,y:a.y+dy*t};
    passHit(g,e,rush,near,e);
  }
  function movingTarget(g,e,x,y){
    const dx=e.x-x,dy=e.y-y,length=dx*dx+dy*dy;
    if(!length||e.hp<=0||e.shield)return;
    const p=g.player,t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.y-y)*dy)/length));
    passHit(g,e,g.rush,p,{x:x+dx*t,y:y+dy*t});
  }
  function passHit(g,e,rush,near,target){
    const distance=Math.hypot(target.x-near.x,target.y-near.y);
    if(distance>e.r+(g.inventory.shears?16:body)||!visible(g,near,target))return;
    if(g.inventory.shears)rush.shears.add(e);
    if(distance>e.r+body||rush.hits.has(e))return;
    rush.hits.add(e);
    if(g.damage(e,g.attackPower*1.2,false,0,'rushPass')>0)g.heroEffect('braceSpark',near,target,.16);
  }
  function finish(g,strike=false,at=g.clock){
    const rush=g.rush;if(!rush)return false;
    // A due wound may kill or revive the player before a brake can resolve.
    if(strike){settle(g,at);if(g.rush!==rush)return false}
    g.rush=null;
    const p=g.player;p.lastDashEnd=at;p.dashCD=Math.max(0,g.skillCooldown-(g.clock-at));
    if(!strike)return true;
    const power=g.attackPower;let landed=false;
    for(const e of [...g.enemies]){
      if(e.hp<=0||e.shield||Math.hypot(e.x-p.x,e.y-p.y)>radius+e.r||!visible(g,p,e))continue;
      if(g.damage(e,power*1.8,false,0,'rushBrake')>0)landed=true;
    }
    if(landed)reduce(g);
    const wave=g.heroEffect('braceBrake',p,p,.29);
    // Keep the drawn wave inside the same solid faces that stop its damage.
    wave.clip=Array.from({length:96},(_,i)=>{
      const angle=i*Math.PI/48,x=Math.cos(angle),y=Math.sin(angle);
      const stop=terrain(g,p,x,y,radius+1,0,false)?.distance??radius+1;
      return [x*stop,y*stop];
    });
    if(g.inventory.shears)g.finishShears(rush.shears,true);
    return true;
  }
  function advance(g,from,to,v,speed){
    const rush=g.rush,p=g.player,end=Math.min(to,rush.end);
    let time=from;
    while(g.rush===rush&&time<end-epsilon){
      const locked=time<rush.lockedUntil-epsilon;
      if(!locked&&(v.x||v.y)){rush.x=v.x;rush.y=v.y}
      const until=locked?Math.min(end,rush.lockedUntil):end;
      const dx=rush.x,dy=rush.y,length=(until-time)*speed*speedFactor;
      p.dx=dx;p.dy=dy;if(dx)p.face=Math.sign(dx);
      if(g.inventory.shears)g.clipShears(dx,dy,rush.clipped);
      const hit=terrain(g,p,dx,dy,length,body,true),travel=hit?hit.distance:length;
      const a={x:p.x,y:p.y};p.x+=dx*travel;p.y+=dy*travel;
      for(const e of [...g.enemies])sweep(g,a,p,e,rush);
      if(!hit){time=until;continue}
      time+=travel/(speed*speedFactor);
      if(rush.bounced){finish(g,true,time);break}
      const dot=dx*hit.nx+dy*hit.ny;
      rush.x=hit.corner?-dx:dx-2*dot*hit.nx;rush.y=hit.corner?-dy:dy-2*dot*hit.ny;
      rush.bounced=true;rush.lockedUntil=time+lock;
      g.heroEffect('braceRebound',p,{x:p.x-hit.nx*body,y:p.y-hit.ny*body},.17);
    }
    if(g.rush===rush&&to+epsilon>=rush.end)finish(g,true,rush.end);
  }
  return {duration,radius,summary,sections,init,start,reserve,settle,finish,advance,movingTarget};
})();
if(typeof module!=='undefined')module.exports=ThornMercenary;
