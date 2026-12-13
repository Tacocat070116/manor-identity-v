'use strict';
const ThornDungeon = (() => {
  const Garden=typeof module==='undefined'?Abyss:require('./garden.js');
  const W=512,H=360;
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
    {name:'바깥 화원',label:'지상',guardian:'접목지기',rooms:['햇살이 바랜 회랑','묘목 창고','깨진 유리방','장미 재배실','덩굴 정원']},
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
      Object.assign(start,{type:'start',name:level?'계단참':'화원 입구',clear:true});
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
      workshops[Math.floor(smithRng()*workshops.length)].smith={x:smithRng()<.5?40:W-40,y:smithRng()<.5?H/2-63:H/2+66};
      const approach=make({x:null,y:null}),guardian=make({x:null,y:null});
      Object.assign(guardian,{type:'boss',name:theme.guardian});
      Garden.assign(rooms,level,seed,seeded,shuffled);
      Garden.planArt(rooms,level,seed,seeded,shuffled,coverSlots);
      return {rooms,start:start.id,level,exits,approach,guardian};
    }
  }
  function finishBranch(map,from){
    const [d,e]=map.exits[from.id],{approach,guardian}=map;
    Object.assign(approach,step(from,d),{depth:from.depth+1});
    Object.assign(guardian,step(approach,e),{depth:from.depth+2});
    Garden.extend(from,approach,guardian);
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
  function makeProp(kind,cx,cy,level,rng){
    const w=kind==='root'?40:kind==='stone'?35:kind==='crate'?25:17,h=kind==='root'?22:kind==='pot'?16:21;
    const hp={stone:Infinity,root:4+level,crate:3+level,pot:1}[kind];
    const roll=rng(),content=kind==='stone'?null:roll<.012?'heart':roll<.367?'shard':null;
    return {x:cx-w/2,y:cy-h/2,w,h,kind,hp,max:hp,content,seed:Math.floor(rng()*1e6)};
  }
  function arrangeCover(props,cells,room,rng,level){
    const arena=isBossRoom(room);
    const centerRadius=arena?55:['rest','vault'].includes(room.type)?27:12;
    const pads=[[W/2,48,12],[W/2,H-48,12],[53,H/2,10],[W/2,H/2,centerRadius]];
    if(room.type==='boss')pads.push([W/2,H/2+43,14]);
    // The smith's 44×34 sprite rises above the interaction point. Shop jars
    // occupy 32px at either side and are assigned after the room is furnished.
    if(room.smith)pads.push([room.smith.x,room.smith.y-15,33]);
    const aisle=room.type==='store'?61:57;
    function usable(x,y,w,h){
      return x>=aisle&&x+w<=W-aisle&&y>=48&&y+h<=H-43&&pads.every(([px,py,r])=>{
        const dx=Math.max(x-px,0,px-x-w),dy=Math.max(y-py,0,py-y-h);
        return dx*dx+dy*dy>=r*r;
      });
    }
    function tooClose(p,x,y,other,gap){
      return x<other.x+other.w+gap&&x+p.w+gap>other.x&&y<other.y+other.h+gap&&y+p.h+gap>other.y;
    }
    function place(p,x,y,group){
      if(!usable(x,y,p.w,p.h))return false;
      for(const other of props){
        if(other===p)continue;
        const gap=group.includes(other)?0:16;
        if(tooClose(p,x,y,other,gap))return false;
      }
      p.x=x;p.y=y;return true;
    }
    function pack(homes){
      props.forEach((p,i)=>{p.x=homes[i][0]-p.w/2;p.y=homes[i][1]-p.h/2});
      const groups=[];
      const loose=shuffled(props,rng),joinChance=.25+.48*rng();
      while(loose.length){
        const anchor=loose.pop(),group=[anchor];
        groups.push(group);
        place(anchor,anchor.x+Math.round(rng()*18-9),anchor.y+Math.round(rng()*14-7),[]);
        if(loose.length<2||rng()>=joinChance)continue;
        const size=rng()<.45?3:2;
        while(group.length<size&&loose.length>1){
          const p=loose[loose.length-1],edge=group[group.length-1];
          let joined=false;
          for(const d of shuffled(DIRS,rng)){
            const off=Math.round(rng()*8-4);
            const x=d.x>0?edge.x+edge.w:d.x<0?edge.x-p.w:edge.x+(edge.w-p.w)/2+off;
            const y=d.y>0?edge.y+edge.h:d.y<0?edge.y-p.h:edge.y+(edge.h-p.h)/2+off;
            if(place(p,x,y,group)){group.push(loose.pop());joined=true;break}
          }
          if(!joined)break;
        }
      }
      return groups;
    }
    // A rejected anchor move can leave two original homes too close. Translate
    // the group as a unit, trying the shortest displacements first.
    function repair(group,limit,step){
      const others=props.filter(p=>!group.includes(p));
      const fits=(dx,dy)=>group.every(p=>usable(p.x+dx,p.y+dy,p.w,p.h)&&
        others.every(other=>!tooClose(p,p.x+dx,p.y+dy,other,16)));
      if(fits(0,0))return true;
      for(let distance=step;distance<=limit;distance+=step){
        for(let a=distance,b=0;a>0;a-=step,b+=step){
          for(const [dx,dy] of [[a,b],[-b,a],[-a,-b],[b,-a]]){
            if(!fits(dx,dy))continue;
            for(const p of group){p.x+=dx;p.y+=dy}
            return true;
          }
        }
      }
      return false;
    }
    const homes=cells.filter(([x,y])=>usable(x-20,y-11,40,22));
    const groups=pack(homes);
    const pinned=groups.filter(group=>!repair(group,12,1));
    // Give both sides of a narrow passage a local adjustment before looking
    // elsewhere in the room. Every accepted move clears all other groups.
    if(pinned.every(group=>repair(group,W+H,4)))return;
    // Dense layouts can pin both groups. The 6×5 reserve has 70×56px
    // spacing for pieces at most 40×22px; pack only accepts legal moves.
    Garden.fit(props,level,true);
    const reserve=[];
    for(let y=H/2-112;y<=H/2+112;y+=56)for(let x=W/2-175;x<=W/2+175;x+=70){
      if(usable(x-20,y-11,40,22))reserve.push([x,y]);
    }
    pack(shuffled(reserve,rng));
  }
  function coverSlots(room,level){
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
    const cells=coords.map(([col,row])=>{
      const cx=W/2+(flipX?3-col:col-3)*58;
      let cy=H/2+(flipY?2-row:row-2)*58;
      if(cx===W/2&&cy<70)cy+=10;
      if(cx===W/2&&cy>H-65)cy-=7;
      return [cx,cy];
    });
    const pieces=cells.slice(0,count).map(([cx,cy],i)=>{
      const kind=i===0?'crate':i===1?'pot':['stone','root','crate','pot','stone'][Math.floor(rng()*5)];
      return makeProp(kind,cx,cy,level,rng);
    });
    const clearCenter=room.type!=='fight'&&room.type!=='store';
    const props=pieces.filter(p=>!clearCenter||Math.hypot(p.x+p.w/2-W/2,p.y+p.h/2-H/2)>=(arena?69:36));
    const coverRng=seeded(room.seed^0x65f1c102);
    const expected=props.filter(p=>Number.isFinite(p.hp)).length*.13;
    const extra=Math.floor(expected)+Number(coverRng()<expected%1);
    for(let i=0;i<extra;i++){
      const kind=['crate','pot','root'][Math.floor(coverRng()*3)];
      props.push(makeProp(kind,0,0,level,coverRng));
    }
    return {props,cells,coverRng};
  }
  function furnish(room,level){
    const {props,cells,coverRng}=coverSlots(room,level);
    Garden.fit(props,level,false,room.gardenArt);
    arrangeCover(props,cells,room,coverRng,level);
    if(room.hoard){const cache=props.find(p=>p.kind==='crate');if(cache)cache.content='relic'}
    if(room.type==='vault')room.drops.push({kind:'relic',x:W/2,y:H/2});
    if(room.type==='rest')room.drops.push({kind:'well',x:W/2,y:H/2});
    return props;
  }
  return {W,H,DIRS,FLOORS,NORMAL_ROOM_LIMIT,TILE_WIDTH,formatMeters,isBossRoom,seeded,shuffled,distances,newFloor,finishBranch,furnish};
})();
if(typeof module!=='undefined')module.exports=ThornDungeon;
