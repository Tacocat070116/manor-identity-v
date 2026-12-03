'use strict';
const ThornDungeon = (() => {
  const DIRS=[{x:0,y:-1},{x:1,y:0},{x:0,y:1},{x:-1,y:0}];
  const NORMAL_ROOM_LIMIT=25;
  // A metre is the horizontal span of one floor brick in world coordinates.
  const TILE_WIDTH=34;
  function formatMeters(distance){
    const meters=distance/TILE_WIDTH;
    const rounded=Number(meters.toFixed(2));
    return (Math.abs(rounded-meters)>1e-9?'약 ':'')+rounded+'m';
  }
  const isBossRoom=room=>['mini','mid','boss'].includes(room.type);
  const FLOORS=[
    {name:'유리온실',label:'지상',guardian:'접목지기',rooms:['햇살이 바랜 회랑','묘목 창고','깨진 유리방','장미 재배실','덩굴 정원']},
    {name:'잠긴 수로',label:'지하 1층',guardian:'수로의 파수꽃',rooms:['수차실','물이 고인 통로','양수기 창고','물비늘 회랑','마른 저수조']},
    {name:'뿌리 묘지',label:'지하 2층',guardian:'온실의 심장',rooms:['뒤엉킨 뿌리방','석관 회랑','씨앗 안치실','마른 제단','잿빛 종루']}
  ];
  function seeded(seed){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
  function shuffled(list,rng){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
  function distances(rooms,start){
    const steps=Array(rooms.length).fill(-1),queue=[start];steps[start]=0;
    for(let i=0;i<queue.length;i++)for(const n of Object.values(rooms[queue[i]].doors)){
      if(steps[n]!==-1)continue;steps[n]=steps[queue[i]]+1;queue.push(n);
    }
    return steps;
  }
  const cellKey=(x,y)=>x+','+y;
  const step=(p,d)=>({x:p.x+DIRS[d].x,y:p.y+DIRS[d].y});
  function link(a,b,d){a.doors[d]=b.id;b.doors[(d+2)%4]=a.id}
  function newFloor(seed,level){
    const rng=seeded(seed),theme=FLOORS[level];
    // The last ordinary room and guardian are a two-room continuation of the
    // player's final branch. Reserve space without exposing an unfinished route.
    const baseSize=NORMAL_ROOM_LIMIT-1+2;
    for(;;){
      const rooms=[],cells=new Map();
      const occupied=p=>cells.has(cellKey(p.x,p.y));
      function make(p){
        const room={id:rooms.length,...p,doors:{},crossed:{},seed:Math.floor(rng()*0x7fffffff),visited:false,clear:false,
          type:'fight',name:theme.rooms[Math.floor(rng()*theme.rooms.length)],drops:[],props:null,revision:0};
        rooms.push(room);if(p.x!=null)cells.set(cellKey(p.x,p.y),room);return room;
      }
      // Grow rectangular loops from different sides of the maze. Each loop
      // forks at its entrance and rejoins on the far side. Spacing the loops
      // leaves actual wall space for later exits in every direction.
      const origin=make({x:0,y:0});
      function grow(loop){
        for(const a of shuffled(rooms,rng)){
          if(Object.keys(a.doors).length>=3)continue;
          for(const d of shuffled([0,1,2,3],rng)){
            const turn=(d+(rng()<.5?1:3))%4,first=step(a,d);
            const points=[first],sides=[];
            if(loop){
              const length=rng()<.45&&baseSize-rooms.length>=6?2:1;
              sides.push(...Array(length).fill(d),turn,...Array(length).fill((d+2)%4));
              for(const side of sides)points.push(step(points.at(-1),side));
            }
            if(points.some(occupied)||points.some((p,i)=>DIRS.some((_,side)=>{
              const n=step(p,side);return occupied(n)&&!(i===0&&n.x===a.x&&n.y===a.y);
            })))continue;
            const added=points.map(make);link(a,added[0],d);
            for(let i=0;i<sides.length;i++)link(added[i],added[i+1],sides[i]);
            if(loop)link(added.at(-1),added[0],(turn+2)%4);
            return true;
          }
        }
        return false;
      }
      let loops=0;
      while(loops<3+Math.min(level,1)&&baseSize-rooms.length>=4&&grow(true))loops++;
      if(loops<3+Math.min(level,1))continue;
      // A gap between two wings can become a return route into a different loop.
      for(const a of shuffled(rooms,rng)){
        if(rooms.length>=baseSize||Object.keys(a.doors).length>=3)continue;
        for(const d of shuffled([0,1,2,3],rng)){
          const p=step(a,d);if(occupied(p))continue;
          const peers=DIRS.map((_,e)=>{const n=step(p,e);return cells.get(cellKey(n.x,n.y))});
          if(peers.filter(Boolean).length!==2)continue;
          const e=peers.findIndex(r=>r&&r!==a),peer=peers[e];
          if(Object.keys(peer.doors).length>=3||distances(rooms,a.id)[peer.id]<4)continue;
          const bridge=make(p);link(a,bridge,d);link(bridge,peer,e);break;
        }
      }
      while(rooms.length<baseSize&&grow(false)){}
      if(rooms.length!==baseSize)continue;
      // Pre-plan a pair of neighboring cells from every possible finishing room.
      const exits=rooms.map(room=>{
        for(const d of shuffled([0,1,2,3],rng)){
          const next=step(room,d);if(occupied(next))continue;
          for(const e of shuffled([d,(d+1)%4,(d+3)%4],rng)){
            if(!occupied(step(next,e)))return [d,e];
          }
        }
        return null;
      });
      if(exits.some(plan=>!plan))continue;
      const forks=rooms.filter(r=>Object.keys(r.doors).length===3&&Object.values(r.doors).filter(id=>Object.keys(rooms[id].doors).length>1).length>=2);
      if(forks.length<5)continue;
      const tips=rooms.filter(r=>Object.keys(r.doors).length===1);
      // Start at a fork toward one end, with a long axis and a choice on arrival.
      const far=distances(rooms,(tips[0]||origin).id);
      const start=shuffled(forks,rng).sort((a,b)=>far[b.id]-far[a.id])[0];
      const depth=distances(rooms,start.id),deepest=Math.max(...depth);
      if(deepest<8+level)continue;
      for(const r of rooms)r.depth=depth[r.id];
      Object.assign(start,{type:'start',name:level?'계단참':'온실 입구',clear:true});
      const candidates=shuffled(rooms.filter(r=>r.depth>=2),rng);
      function encounter(part,type,name){
        const options=candidates.filter(r=>r.type==='fight'&&r.depth>=3);
        options.sort((a,b)=>Math.abs(a.depth-deepest*part)-Math.abs(b.depth-deepest*part));
        Object.assign(options[0],{type,name});
      }
      encounter(.35,'mini','미니보스 방');encounter(.76,'mid','중간보스 방');
      const side=candidates.filter(r=>r.type==='fight').sort((a,b)=>Object.keys(a.doors).length-Object.keys(b.doors).length);
      Object.assign(side.shift(),{type:'vault',name:'봉인된 종자고',clear:true});
      Object.assign(side.shift(),{type:'rest',name:'달빛 샘',clear:true});
      for(const r of shuffled(side,rng).slice(0,2+level))Object.assign(r,{type:'store',clear:true});
      side.find(r=>r.type==='fight').hoard=true;
      const smithRng=seeded(seed^0x39c13e7a);
      const workshops=rooms.filter(r=>r.type==='fight'&&r.depth>=2&&!r.hoard);
      workshops[Math.floor(smithRng()*workshops.length)].smith={x:smithRng()<.5?40:440,y:smithRng()<.5?87:216};
      const approach=make({x:null,y:null}),guardian=make({x:null,y:null});
      Object.assign(guardian,{type:'boss',name:theme.guardian});
      return {rooms,start:start.id,level,exits,approach,guardian};
    }
  }
  function finishBranch(map,from){
    const [d,e]=map.exits[from.id],{approach,guardian}=map;
    Object.assign(approach,step(from,d),{depth:from.depth+1});
    Object.assign(guardian,step(approach,e),{depth:from.depth+2});
    link(from,approach,d);link(approach,guardian,e);
  }
  const LAYOUTS=[
    [[1,0],[2,0],[4,1],[5,1],[0,3],[1,3],[4,3],[5,3]],
    [[0,1],[1,1],[2,1],[4,2],[5,2],[6,2],[2,4],[4,0]],
    [[1,0],[1,1],[1,2],[3,3],[4,3],[5,3],[5,0],[5,1]],
    [[1,1],[2,1],[4,1],[5,1],[1,3],[2,3],[4,3],[5,3]],
    [[0,0],[2,1],[3,1],[4,1],[4,2],[2,3],[3,3],[6,4]],
    [[0,1],[1,2],[2,3],[3,4],[3,0],[4,1],[5,2],[6,3]],
    [[0,3],[1,3],[2,3],[2,2],[4,2],[4,1],[5,1],[6,1]]
  ];
  function furnish(room,level){
    const rng=seeded(room.seed),quiet=room.clear;
    const arena=['mini','mid','boss'].includes(room.type);
    const shape=arena?[[0,1],[6,1],[0,3],[6,3]]:shuffled(LAYOUTS[Math.floor(rng()*LAYOUTS.length)],rng);
    const other=[];
    for(let row=0;row<5;row++)for(let col=0;col<7;col++){
      if(!shape.some(([x,y])=>x===col&&y===row))other.push([col,row]);
    }
    const coords=[...shape,...shuffled(other,rng)];
    const early=level===0&&room.depth<=2;
    const count=quiet?5+level:arena?7+2*level:early?8:11+3*level+Math.floor(rng()*3);
    const flipX=rng()<.5,flipY=rng()<.5;
    const pieces=coords.slice(0,count).map(([col,row],i)=>{
      const cx=78+(flipX?6-col:col)*54;
      let cy=63+(flipY?4-row:row)*44;
      if(cx===240&&cy<70)cy+=10;
      if(cx===240&&cy>235)cy-=7;
      const kind=i===0?'crate':i===1?'pot':['stone','root','crate','pot','stone'][Math.floor(rng()*5)];
      const w=kind==='root'?40:kind==='stone'?35:kind==='crate'?25:17,h=kind==='root'?22:kind==='pot'?16:21;
      const hp={stone:Infinity,root:4+level,crate:3+level,pot:1}[kind];
      const roll=rng(),content=kind==='stone'?null:roll<.012?'heart':roll<.367?'shard':null;
      return {x:cx-w/2,y:cy-h/2,w,h,kind,hp,max:hp,content,seed:Math.floor(rng()*1e6)};
    });
    // Leave the arrival pad and the well, pedestal or stairs unobstructed.
    const clearCenter=room.type!=='fight'&&room.type!=='store';
    const props=pieces.filter(p=>{
      const x=p.x+p.w/2,y=p.y+p.h/2;
      if(clearCenter&&Math.hypot(x-240,y-150)<(arena?69:36))return false;
      return true;
    });
    if(room.hoard){const cache=props.find(p=>p.kind==='crate');if(cache)cache.content='relic'}
    if(room.type==='vault')room.drops.push({kind:'relic',x:240,y:150});
    if(room.type==='rest')room.drops.push({kind:'well',x:240,y:150});
    return props;
  }
  return {DIRS,FLOORS,NORMAL_ROOM_LIMIT,TILE_WIDTH,formatMeters,isBossRoom,seeded,shuffled,distances,newFloor,finishBranch,furnish};
})();
if(typeof module!=='undefined')module.exports=ThornDungeon;
