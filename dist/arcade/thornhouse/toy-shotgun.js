'use strict';
const ThornShotgun=(()=>{
  const id='toyShotgun',pellets=4,pelletScale=.8,pelletSpeed=364,ratio=1.3,price=15;
  const base={rate:.75,angle:11.25,reload:2,capacity:4};
  const colors={
    red:{name:'빨간색 탄창',rate:1.21,tint:'#f29285',effect:'가까운 적에게 빠르게 피해를 줍니다. 발사 속도가 초당 0.75회에서 1.21회로 증가합니다.'},
    yellow:{name:'노란색 탄창',angle:4.73,tint:'#f6d777',effect:'작거나 떨어진 적에게 여러 탄환을 맞히기 쉬워집니다. 탄환 사이 각도가 4.73도로 좁아집니다.'},
    blue:{name:'파란색 탄창',reload:1.43,capacity:5,tint:'#8fc9ff',effect:'연속 사격과 기술 사용이 가능한 구간을 늘립니다. 탄창 용량이 4발에서 5발로 늘고 장전 시간이 2초에서 1.43초로 줄어듭니다. 장전 중에는 이동만 가능합니다.'}
  };
  const hitText='탄환당 130% × 4발 · 한 대상에 전탄 명중 시 520%';
  const shotDescription=angle=>'조준 방향을 중심으로 탄환 '+pellets+'발을 좌우 대칭으로 발사합니다. 탄환 사이의 각도는 '+angle+'도입니다. 자동 조준과 최대 사거리는 모두 3m입니다. 탄환마다 공격력의 '+ratio*100+'% 피해를 줍니다. 가까울수록 여러 탄환이 같은 적에게 맞기 쉽고, 적의 크기와 거리에 따라 적중 수가 달라집니다. 작거나 멀리 있는 적은 조준선 양옆의 탄환 사이로 빗나갈 수 있습니다.';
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
  function blast(g,owner,angle,attack,basePower,shot){
    const mag=stats(g),spacing=(mag.angle??base.angle)*Math.PI/180;
    for(let i=0;i<pellets;i++){
      const heading=angle+(i-(pellets-1)/2)*spacing;
      g.bolts.push(shot(owner,heading,pelletSpeed,basePower*ratio,{fx:id,attack,tint:mag.tint||'#a5e9d2'}));
    }
    owner.lastScatter={angle,at:g.clock};
    owner.shellsUsed=(owner.shellsUsed||0)+1;
    if(owner.shellsUsed>=capacity(g))beginReload(g,owner);
  }
  return {id,capacity,pelletScale,setMagazine,price,colors,relic,shotText,hitText,limitText,paintText,description,rate,remaining,reset,ready,blast};
})();
if(typeof module!=='undefined')module.exports=ThornShotgun;
