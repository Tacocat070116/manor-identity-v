'use strict';
const ThornBossMotion=(()=>{
  const columns=44,rows=13,bands=3;
  const ranks={mini:ThornMotionMini,mid:ThornMotionMid,main:ThornMotionMain};
  const revisions={mini:'61c12c4991f6',mid:'587c7f2c8e49',main:'81f38f6e41d9'};
  const images=new Map();
  const rankOf=id=>id.rank==='boss'?'main':id.rank;
  const rowOf=id=>id.index<0?10+id.floor:id.index;
  // The replacement roster shares the old slots, but every new model stands
  // on the floor. Use the same support for painter order and shadow projection.
  const grounded=new WeakMap();
  function profile(id){
    const original=ranks[rankOf(id)][rowOf(id)];
    if(!id.review||original.support==='ground')return original;
    if(!grounded.has(original))grounded.set(original,{...original,support:'ground'});
    return grounded.get(original);
  }
  // World pixels and painted pixels share one grid in every encounter.
  const scale=()=>1;
  const trackCache=new WeakMap();
  function tracks(id){
    if(trackCache.has(id))return trackCache.get(id);
    const names=new Map([[id.moves[0][0],14],[id.moves[1][0],21]]);
    let next=44;
    function append(name){names.set(name,next);next+=7}
    for(const move of id.moves.slice(2))append(move[0]);
    if(id.index<0){
      const legacy=id.profile?.moves||ThornGame.guardianMoves[id.floor];
      for(const action of legacy)append(action);
      if(id.rank==='boss'&&id.floor===2)append('lattice');
    }
    const result={names,counter:next};
    trackCache.set(id,result);return result;
  }
  function attackFrame(e,phase){
    const a=tracks(e.court);
    const start=e.cast?.replied?a.counter:a.names.get(e.cast?.name??e.action);
    return (start??(phase<7?14:21))+phase%7;
  }
  function source(pose){
    const n=pose.cell;
    return [(pose.frame%columns)*n,(pose.row+rows*Math.floor(pose.frame/columns))*n,n,n];
  }
  const footY=e=>Math.round(e.y+e.r*.75);
  const phase=(unit,count)=>Math.min(count-1,Math.floor(Math.max(0,unit)*count));

  // Decode only ranks visible in this encounter. A repaired ally can bring
  // another rank into the same room. Unused sheets lose their strong reference.
  function sheet(id){
    const rank=rankOf(id),cell=ThornBossStage.nativeCell(id);
    let im=images.get(rank);
    if(!im&&typeof Image!=='undefined'){
      im=new Image();images.set(rank,im);
      im.src='art/court-motion-'+rank+'.png?v='+revisions[rank];
    }
    return im?.complete!==false&&im?.width===columns*cell&&im.height===bands*rows*cell?im:null;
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
    function use(id){if(id?.design&&!id.review){active.add(rankOf(id));sheet(id)}}
    for(const e of game.enemies)use(e.court);
    for(const a of game.repairAllies||[])use(a.body?.court);
    for(const m of game.defeatMarks||[])use(m.design);
    if(!active.size&&upcoming&&!upcoming.clear)use(upcoming.bossIdentity);
    for(const rank of images.keys())if(!active.has(rank))images.delete(rank);
  }

  function base(id,x,y,r,facing,state,frame){
    const p=profile(id);
    return {id,rank:rankOf(id),row:rowOf(id),cell:ThornBossStage.nativeCell(id),profile:p,state,frame,scale:scale(id),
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
    if(id.review){
      // The cue and the active cel share the exact damage times. In a combo
      // give contact priority over preparation for the following beat.
      const cast=e.cast;
      const impact=cast?.pulses?.some(([start,end])=>cast.time>=start&&cast.time<end);
      const preparing=cast?.beats.some(at=>at>cast.time&&at-cast.time<=.82);
      const frame=impact?2:preparing?1:0;
      return base(id,e.x,e.y,e.r,0,cast?'attack':'idle',frame);
    }
    let state,frame,face=e.courtFacing||profile(id).face;
    if(e.age<ThornCourt.entranceTime){
      state='entrance';frame=34+(still?4:phase(e.age/ThornCourt.entranceTime,5));
    }else if(e.mimeStunUntil>t){
      state='stun';frame=31+(still?1:phase((Math.max(0,e.mimeStunUntil-t)/.55)%1,3));
    }else{
      const attack=ThornBossPhrasing.pick(e,ThornBossStage.strikeFrame(e,still));
      if(attack>=0){
        state=attack<7?'castA':'castB';frame=attackFrame(e,attack);
        face=horizontal(e.cast?.aim??e.angle??e.heading,face);
      }else if(e.flash>0){
        state='hurt';frame=28+(still?1:phase(1-e.flash/.19,3));
      }else if(!e.stepping&&(e.wind>0||(e.cast&&ThornBossStage.bodyBeats(e).some(at=>at>e.cast.time)))){
        // The boss has planted itself for a later beat. Keep its own opening
        // stance through the hold, then let the scored frames launch on time.
        const alt=e.cast?.name===id.design.second[0]?7:0;
        const ready=ThornBossPhrasing.pick(e,alt);
        state=ready<7?'castA':'castB';frame=attackFrame(e,ready);
        face=horizontal(e.cast?.aim??e.angle??e.heading,face);
      }else [state,frame]=travelPose(e,t,still);
    }
    return base(id,e.x,e.y,e.r,face,state,frame);
  }
  function repaired(a,t,still=false){
    const e=a.body,id=e.court;
    if(id.review)return base(id,a.x,a.y,e.r,0,'ally',t-a.courtHitAt<.18?2:0);
    const face=a.courtFacing||e.courtFacing||profile(id).face;
    let [state,frame]=travelPose({court:id,stepping:a.stepping,strideTravel:a.strideTravel},t,still);
    const since=t-(a.courtHitAt??-Infinity);
    if(since>=0&&since<.24){state='castA';frame=18+(still?0:phase(since/.24,3))}
    return base(id,a.x,a.y,e.r,face,state,frame);
  }
  function defeated(mark,t,still=false){
    const id=mark.design;
    if(id.review)return base(id,mark.x,mark.y+4,mark.radius,0,'death',2);
    return base(id,mark.x,mark.y+4,mark.radius,mark.courtFacing,'death',39+(still?4:phase(1-mark.life/.6,5)));
  }

  // The normal pose can draw straight from the atlas. Cache just the current
  // hit silhouette, keeping its alpha and its registration identical.
  let redTile,redRank,redFrame,redRow;
  function modelFrame(pose,red=false){
    const image=FlorabyssReview.sprite(pose.id.rank,pose.row,pose.frame,red);
    return {image,x:pose.footX-image.width/2,y:pose.footY-image.footRow};
  }
  function draw(c,pose,red=false){
    if(pose.id.review){
      const {image,x,y}=modelFrame(pose,red);
      c.drawImage(image,x,y);
      return true;
    }
    const atlas=sheet(pose.id);
    if(!atlas)return false;
    const n=pose.cell;
    let [x,y]=source(pose),image=atlas;
    if(red){
      if(!redTile)redTile=document.createElement('canvas');
      if(redRank!==pose.rank||redFrame!==pose.frame||redRow!==pose.row){
        if(redTile.width!==n||redTile.height!==n)redTile.width=redTile.height=n;
        const d=redTile.getContext('2d');d.clearRect(0,0,n,n);
        d.drawImage(atlas,x,y,n,n,0,0,n,n);
        d.globalCompositeOperation='source-in';d.fillStyle='#ff494c';d.fillRect(0,0,n,n);
        d.globalCompositeOperation='source-over';
        redRank=pose.rank;redFrame=pose.frame;redRow=pose.row;
      }
      x=y=0;image=redTile;
    }
    c.save();c.translate(pose.footX,pose.footY);if(pose.flip)c.scale(-1,1);
    c.drawImage(image,x,y,n,n,-n/2,1-n,n,n);
    c.restore();return true;
  }
  return {profile,scale,footY,sample,repaired,defeated,prepare,sheet,source,modelFrame,draw};
})();
