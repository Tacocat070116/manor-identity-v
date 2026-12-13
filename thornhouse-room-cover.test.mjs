import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {dungeon,Run,Foes}=loadThornhouse('({dungeon:ThornDungeon,Run:ThornGame.Run,Foes:ThornFoes})');
const kinds=['start','fight','fight','store','rest','vault','mini','mid','boss'];
function layout(seed,level,type){
  const clear=['start','store','rest','vault'].includes(type);
  return dungeon.furnish({seed,type,depth:seed%11,clear,hoard:type==='fight',drops:[]},level);
}
function contacts(a,b){
  const x=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x);
  const y=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);
  assert.ok(x<=0||y<=0,'prop hitboxes overlap');
  return (x===0&&y>0)||(y===0&&x>0);
}
test('seeded room cover mixes solid groups and isolated props while preserving the hoard',()=>{
  let groups=0,solos=0;
  const cases=Array.from({length:180},(_,i)=>[i+1,(i+1)%3,kinds[(i+1)%kinds.length]]);
  cases.push([1243014955,2,'fight']);
  for(const params of cases){
    const [seed]=params,p=layout(...params);
    assert.deepEqual(p,layout(...params));
    if(params[2]==='fight')assert.equal(p.filter(b=>b.content==='relic').length,1);
    const links=p.map(()=>[]);
    for(let i=0;i<p.length;i++)for(let j=0;j<i;j++)if(contacts(p[i],p[j])){links[i].push(j);links[j].push(i)}
    const seen=new Set(),components=[];
    for(let i=0;i<p.length;i++){
      if(seen.has(i))continue;
      const stack=[i],group=[];seen.add(i);
      while(stack.length){
        const idx=stack.pop();group.push(p[idx]);
        for(const n of links[idx])if(!seen.has(n)){seen.add(n);stack.push(n)}
      }
      assert.ok(group.length<=3);if(group.length===1)solos++;else groups++;
      for(const previous of components)for(const a of group)for(const b of previous){
        const dx=Math.max(a.x-b.x-b.w,b.x-a.x-a.w);
        const dy=Math.max(a.y-b.y-b.h,b.y-a.y-a.h);
        assert.ok(Math.max(dx,dy)>=16,`less than 16px between cover groups in seed ${seed}`);
      }
      components.push(group);
    }
  }
  assert.ok(groups>100&&solos>100);
});

function verifyPaths(props){
  // Sample the actual player bounds on a 4px grid. The extra 2px keep edges walkable between samples.
  const {W,H}=dungeon;
  const cols=1+Math.floor((W-40)/4),rows=1+Math.floor((H-48)/4),free=new Uint8Array(cols*rows).fill(1);
  for(const b of props){
    const xl=Math.max(0,Math.floor((b.x-8-20)/4)),xr=Math.min(cols-1,Math.ceil((b.x+b.w+8-20)/4));
    const yt=Math.max(0,Math.floor((b.y-8-26)/4)),yb=Math.min(rows-1,Math.ceil((b.y+b.h+8-26)/4));
    for(let y=yt;y<=yb;y++)for(let x=xl;x<=xr;x++){
      const dx=Math.max(b.x-20-4*x,0,20+4*x-b.x-b.w),dy=Math.max(b.y-26-4*y,0,26+4*y-b.y-b.h);
      if(dx*dx+dy*dy<=64)free[x+y*cols]=0;
    }
  }
  const cell=(x,y)=>Math.round((x-20)/4)+cols*Math.round((y-26)/4);
  const start=cell(W/2,H/2),queue=[start];assert.ok(free[start]);free[start]=2;
  for(let i=0;i<queue.length;i++){
    const at=queue[i],x=at%cols;
    for(const n of [x?at-1:-1,x<cols-1?at+1:-1,at-cols,at+cols]){
      if(free[n]===1){free[n]=2;queue.push(n)}
    }
  }
  const targets=[[W/2,48],[W/2,H-48],[41,H/2],[W-41,H/2],[53,H/2]];
  for(const x of [40,W-40])targets.push([x,H/2-63],[x,H/2+66]);
  for(const x of [43,W-43])targets.push([x,H/2-58],[x,H/2+58]);
  for(const [x,y] of targets)
    assert.equal(free[cell(x,y)],2);
}
test('doors, floor rewards, shops and workshops share a walkable route',()=>{
  for(let seed=1;seed<=90;seed++)verifyPaths(layout(seed,Math.floor(seed/9)%3,kinds[seed%9]));
});

test('a grounded stalker reroutes when it can see the player but its body catches on cover',()=>{
  for(const dt of [1/30,1/60,1/120]){
    const g=new Run(50),room={seed:3785344,depth:6,type:'fight',clear:false,drops:[]};
    g.room.depth=room.depth;g.beds=dungeon.furnish(room,0);
    Object.assign(g.player,{x:87.0699549280107,y:201.59265208244324});
    const e=g.spawn('mob',269.75336687639356,172.15006533451378,Foes.species.find(p=>p.gait==='stalk'));
    e.id=1;e.fire=1000;
    let rerouted=false;
    while(g.clock<8&&Math.hypot(e.x-g.player.x,e.y-g.player.y)>100){
      g.clock+=dt;Foes.step(g,e,dt);
      if(e.bodyRouteUntil>g.clock)rerouted=true;
    }
    if(dt===1/30)assert.ok(rerouted);
    assert.ok(Math.hypot(e.x-g.player.x,e.y-g.player.y)<=100);
  }
});
