'use strict';
const ThornBossMotion=(()=>{
  const cell=84,columns=44,rows=13;
  const ranks={mini:ThornMotionMini,mid:ThornMotionMid,main:ThornMotionMain};
  const revisions={mini:'38faebc4344a',mid:'bc218e167fbc',main:'5c60b221fecd'};
  const images=new Map();
  const rankOf=id=>id.rank==='boss'?'main':id.rank;
  const rowOf=id=>id.index<0?10+id.floor:id.index;
  const profile=id=>ranks[rankOf(id)][rowOf(id)];
  const inkHeight={mini:40,mid:45,boss:54};
  const scale=id=>id.design.size*(15/16)/inkHeight[id.rank];
  const footY=e=>Math.round(e.y+e.r*.75);
  const phase=(unit,count)=>Math.min(count-1,Math.floor(Math.max(0,unit)*count));

  // Decode only ranks visible in this encounter. A repaired ally can bring
  // another rank into the same room. Unused sheets lose their strong reference.
  function sheet(id){
    const rank=rankOf(id);
    let im=images.get(rank);
    if(!im&&typeof Image!=='undefined'){
      im=new Image();images.set(rank,im);
      im.src='art/court-motion-'+rank+'.png?v='+revisions[rank];
    }
    return im?.complete!==false&&im?.width===columns*cell&&im.height===rows*cell?im:null;
  }
  let approachRoom=null,upcoming=null;
  function prepare(game){
    if(approachRoom!==game.room){
      approachRoom=game.room;upcoming=null;
      // A reachable boss door gives the phone time to decode that rank during
      // the adjoining room. Never preload an entire floor's roster at startup.
      for(const n of Object.values(game.room.type==='start'?{}:game.room.doors||{})){
        const next=game.rooms?.[n];
        if(next?.bossIdentity&&!next.clear){upcoming=next;break}
      }
    }
    if(!images.size&&!upcoming&&!game.room.bossIdentity&&!game.repairAllies?.length&&!game.defeatMarks?.length)return;
    const active=new Set();
    function use(id){if(id?.design){active.add(rankOf(id));sheet(id)}}
    for(const e of game.enemies)use(e.court);
    for(const a of game.repairAllies||[])use(a.body?.court);
    for(const m of game.defeatMarks||[])use(m.design);
    if(!active.size&&upcoming&&!upcoming.clear)use(upcoming.bossIdentity);
    for(const rank of images.keys())if(!active.has(rank))images.delete(rank);
  }

  function base(id,x,y,r,facing,state,frame){
    const p=profile(id);
    return {id,rank:rankOf(id),row:rowOf(id),profile:p,state,frame,scale:scale(id),
      footX:Math.round(x),footY:footY({y,r}),flip:!!(p.face&&facing&&p.face!==facing)};
  }
  function horizontal(angle,previous){
    const dx=Math.cos(angle);
    return Math.abs(dx)>.12?Math.sign(dx):previous;
  }
  function travelPose(e,t,still){
    const p=profile(e.court);
    if(e.stepping){
      const cycle=((e.strideTravel||0)/p.stride)%1;
      return ['walk',6+(still?1:phase(cycle,8))];
    }
    const cycle=(Math.max(0,t)/p.idle+e.court.slot*.119)%1;
    return ['idle',still?0:phase(cycle,6)];
  }
  function sample(e,t,still=false){
    const id=e.court;
    let state,frame,face=e.courtFacing||profile(id).face;
    if(e.age<ThornCourt.entranceTime){
      state='entrance';frame=34+(still?4:phase(e.age/ThornCourt.entranceTime,5));
    }else if(e.mimeStunUntil>t){
      state='stun';frame=31+(still?1:phase((Math.max(0,e.mimeStunUntil-t)/.55)%1,3));
    }else{
      const attack=ThornBossPhrasing.pick(e,ThornBossStage.strikeFrame(e,still));
      if(attack>=0){
        state=attack<7?'castA':'castB';frame=14+attack;
        face=horizontal(e.cast?.aim??e.angle??e.heading,face);
      }else if(e.flash>0){
        state='hurt';frame=28+(still?1:phase(1-e.flash/.19,3));
      }else if(!e.stepping&&(e.wind>0||(e.cast&&ThornBossStage.bodyBeats(e).some(at=>at>e.cast.time)))){
        // The boss has planted itself for a later beat. Keep its own opening
        // stance through the hold, then let the scored frames launch on time.
        const alt=e.cast?.name===id.design.second[0]?7:0;
        const ready=ThornBossPhrasing.pick(e,alt);
        state=ready<7?'castA':'castB';frame=14+ready;
        face=horizontal(e.cast?.aim??e.angle??e.heading,face);
      }else [state,frame]=travelPose(e,t,still);
    }
    return base(id,e.x,e.y,e.r,face,state,frame);
  }
  function repaired(a,t,still=false){
    const e=a.body,id=e.court;
    const face=a.courtFacing||e.courtFacing||profile(id).face;
    let [state,frame]=travelPose({court:id,stepping:a.stepping,strideTravel:a.strideTravel},t,still);
    const since=t-(a.courtHitAt??-Infinity);
    if(since>=0&&since<.24){state='castA';frame=18+(still?0:phase(since/.24,3))}
    return base(id,a.x,a.y,e.r,face,state,frame);
  }
  function defeated(mark,t,still=false){
    const id=mark.design;
    return base(id,mark.x,mark.y+4,mark.radius,mark.courtFacing,'death',39+(still?4:phase(1-mark.life/.6,5)));
  }

  // Crop both colors from the same native-size cel. Fractional world sizes
  // otherwise sample a large atlas differently from an isolated red mask.
  let currentTile,redTile,tileRank,tileRow,tileFrame,redReady=false;
  function surface(){
    const c=document.createElement('canvas');c.width=c.height=cell;return c;
  }
  function draw(c,pose,red=false){
    const atlas=sheet(pose.id);
    if(!atlas)return false;
    if(!currentTile)currentTile=surface();
    if(tileRank!==pose.rank||tileFrame!==pose.frame||tileRow!==pose.row){
      const d=currentTile.getContext('2d');d.clearRect(0,0,cell,cell);
      d.drawImage(atlas,pose.frame*cell,pose.row*cell,cell,cell,0,0,cell,cell);
      tileRank=pose.rank;tileFrame=pose.frame;tileRow=pose.row;redReady=false;
    }
    if(red&&!redReady){
      if(!redTile)redTile=surface();
      const d=redTile.getContext('2d');d.clearRect(0,0,cell,cell);d.drawImage(currentTile,0,0);
      d.globalCompositeOperation='source-in';d.fillStyle='#ff494c';d.fillRect(0,0,cell,cell);
      d.globalCompositeOperation='source-over';redReady=true;
    }
    const k=pose.scale,extent=Math.round(cell*k);
    c.save();c.translate(pose.footX,pose.footY);if(pose.flip)c.scale(-1,1);
    c.drawImage(red?redTile:currentTile,0,0,cell,cell,-Math.round(42*k),-Math.round(72*k),extent,extent);
    c.restore();return true;
  }
  return {profile,scale,footY,sample,repaired,defeated,prepare,sheet,draw};
})();
