'use strict';
const ThornShotgun=(()=>{
  const id='toyShotgun',pellets=4,pelletScale=.8,pelletSpeed=364,ratio=1.3,price=15;
  const base={rate:.75,angle:13.25,reload:2,capacity:4};
  const colors={
    red:{name:'빨간색 탄창',rate:1.21,tint:'#f29285',effect:'발사 속도가 초당 0.75회에서 1.21회로 증가합니다.'},
    yellow:{name:'노란색 탄창',angle:4.73,tint:'#f6d777',effect:'탄환 사이 각도가 4.73도로 좁아집니다.'},
    blue:{name:'파란색 탄창',reload:1.43,capacity:5,tint:'#8fc9ff',effect:'탄창 용량이 4발에서 5발로 늘고 장전 시간이 2초에서 1.43초로 줄어듭니다.'}
  };
  const hitText='탄환당 130% × 4발 · 한 대상에 전탄 명중 시 520%';
  const shotDescription=angle=>'한 번에 탄환 '+pellets+'발을 '+angle+'도 간격으로 발사합니다. 자동 조준과 최대 사거리는 모두 3m입니다. 탄환마다 공격력의 '+ratio*100+'% 피해를 주며, 같은 적에게 여러 발이 명중할 수 있습니다.';
  const shotText=shotDescription(base.angle);
  const limitDescription=(rate,seconds,rounds)=>'초당 '+rate+'회로 고정되며 공격 속도 증가 효과를 받지 않습니다. '+rounds+'회 발사하면 '+seconds+'초 동안 장전합니다. 장전 중에는 이동만 가능합니다.';
  const limitText=limitDescription(base.rate,base.reload,base.capacity);
  const paintText='대장장이에게 15코인을 내고 색 탄창 하나를 장착합니다. 다른 색으로 교체하면 이전 색의 효과가 사라집니다.';
  const relic={name:'장난감 산탄총',category:'attack',limit:1,description:shotText+' 한계점 · '+limitText+' 색칠놀이 · '+paintText};
  function stats(g){return colors[g.shotgunColor]||base}
  function capacity(g){return stats(g).capacity??base.capacity}
  function rate(g){return stats(g).rate??base.rate}
  function description(g){
    const mag=stats(g);
    return shotDescription(mag.angle??base.angle)+' 한계점 · '+limitDescription(rate(g),mag.reload??base.reload,capacity(g))+' 색칠놀이 · '+paintText;
  }
  function remaining(g,owner=g.player){return Math.max(0,(owner.reloadUntil||0)-g.clock)}
  function reset(owner){delete owner.shellsUsed;delete owner.reloadUntil;delete owner.reloadStartedAt;delete owner.lastScatter}
  function beginReload(g,owner){
    owner.shellsUsed=0;
    owner.reloadStartedAt=g.clock;
    owner.reloadUntil=g.clock+(stats(g).reload??base.reload);
  }
  function setMagazine(g,color){
    g.shotgunColor=color;
    const rounds=capacity(g);
    for(const owner of [g.player,...g.images]){
      if(owner.shellsUsed>=rounds)beginReload(g,owner);
    }
  }
  function ready(g,owner){
    return remaining(g,owner)<=1e-8&&(!owner.lastScatter||g.clock+1e-8>=owner.lastScatter.at+1/rate(g));
  }
  function blast(g,owner,angle,attack,basePower,shot,target){
    const paths=typeof module==='undefined'?ThornPaths:require('./attack-paths.js');
    const mag=stats(g),spacing=(mag.angle??base.angle)*Math.PI/180;
    let fanAngle=angle;
    if(target){
      const crossesBody=heading=>paths.intersects({
        x:owner.x,y:owner.y,tx:owner.x+attack.range.max*Math.cos(heading),ty:owner.y+attack.range.max*Math.sin(heading)
      },target,1e-8)!==null;
      // Four evenly spaced pellets leave a gap down the sightline. If the aimed body
      // falls wholly in it, line up one inner pellet while keeping all four trajectories physical.
      if(crossesBody(angle)&&!crossesBody(angle-spacing/2)&&!crossesBody(angle+spacing/2)){
        const bearing=Math.atan2(target.y-owner.y,target.x-owner.x);
        const side=Math.sin(bearing-angle);
        const sign=Math.abs(side)>1e-8?Math.sign(side):(owner.volley%2?1:-1);
        fanAngle=bearing-sign*spacing/2;
      }
    }
    for(let i=0;i<pellets;i++){
      const heading=fanAngle+(i-(pellets-1)/2)*spacing;
      g.bolts.push(shot(owner,heading,pelletSpeed,basePower*ratio,{fx:id,attack,tint:mag.tint||'#a5e9d2'}));
    }
    owner.lastScatter={angle,at:g.clock};
    owner.shellsUsed=(owner.shellsUsed||0)+1;
    if(owner.shellsUsed>=capacity(g))beginReload(g,owner);
  }
  return {id,capacity,pelletScale,setMagazine,price,colors,relic,shotText,hitText,limitText,paintText,description,rate,remaining,reset,ready,blast};
})();
if(typeof module!=='undefined')module.exports=ThornShotgun;
