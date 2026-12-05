'use strict';
const ThornRanges=(()=>{
  const {TILE_WIDTH}=typeof module==='undefined'?ThornDungeon:require('./dungeon.js');
  // Metres to the enemy's near edge: first acquisition, then the outer limit.
  // Sustained, piercing and multi-target attacks use shorter bands than single shots.
  const metres={
    dovlin:[3.5,4], seed:[4,5], toyShotgun:[2,2], split:[3.5,4.5], thorn:[4,5], feather:[3.75,4.75], bloom:[3.5,4.5],
    echo:[3.5,4.5], mirror:[3.5,4.5], prism:[3.5,4.5], ember:[3.5,4.5], coil:[3.5,4.5],
    crescent:[2.75,3.5], moon:[3.25,4.25], lens:[4.75,6], repairAlly:[2,2.75],
    field01:[3.5,5], field04:[4,5], field10:[3.25,4.25], field11:[3.25,4.25],
    field16:[3.5,4.75], field17:[2.75,3.75], field26:[3.25,4.25], field28:[2.75,3.75],
    field35:[3.75,4.75], field39:[3,4], field41:[4,5.5], field47:[4,5.5],
    field49:[3.5,4.5], field55:[4,5.25], field64:[4.5,6], field66:[4,5],
    field73:[3.25,4.5], field82:[4,5.25],
    atk01:[2,2.75], atk02:[3.5,4.75], atk03:[3.5,4.5], atk04:[3.25,4.25],
    atk05:[3.25,4.5], atk06:[3,4], atk07:[4.25,5.75], atk08:[3.25,4.25],
    atk09:[3.75,4.75], atk10:[3.75,5], atk11:[2.75,3.75], atk12:[4,5.5],
    atk13:[3,4], atk14:[3.25,4.25], atk15:[3.5,4.75], atk16:[3.25,4.5],
    atk17:[3.5,4.75], atk18:[3.25,4.5], atk19:[3.75,5], atk20:[3.5,4.5]
  };
  const profiles=Object.fromEntries(Object.entries(metres).map(([id,[ideal,max]])=>
    [id,Object.freeze({ideal:ideal*TILE_WIDTH,max:max*TILE_WIDTH})]));
  function profile(lead,meleeReach=null){
    if(lead==='toyShotgun')return profiles.toyShotgun;
    if(meleeReach!=null)return {ideal:Math.max(0,meleeReach-0.25*TILE_WIDTH),max:meleeReach};
    return profiles[lead]??profiles.seed;
  }
  function inRange(origin,enemy,max){
    const dx=enemy.x-origin.x,dy=enemy.y-origin.y,edge=max+(enemy.r??0);
    return dx*dx+dy*dy<=edge*edge+1e-8;
  }
  const fragmentRange=Object.freeze({ideal:2*TILE_WIDTH,max:2*TILE_WIDTH});
  function fragmentBounds(point){
    return {origin:{x:point.x,y:point.y},range:fragmentRange};
  }
  function fragmentTargets(game,point,except){
    return game.autoCandidates(point,fragmentRange).filter(e=>e!==except&&game.hasTargetSight(point,e,true));
  }
  // A large body may overlap the radius while its centre is outside it.
  function fragmentTip(point,e){
    const dx=e.x-point.x,dy=e.y-point.y,d=Math.hypot(dx,dy);
    const scale=d>fragmentRange.max?fragmentRange.max/d:1;
    return {tx:point.x+dx*scale,ty:point.y+dy*scale};
  }
  return {profile,inRange,fragmentBounds,fragmentRange,fragmentTargets,fragmentTip};
})();
if(typeof module!=='undefined')module.exports=ThornRanges;
