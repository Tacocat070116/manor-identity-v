import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const dungeon=loadThornhouse('ThornDungeon');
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
  for(let seed=1;seed<=180;seed++){
    const params=[seed,seed%3,kinds[seed%kinds.length]],p=layout(...params);
    assert.deepEqual(p,layout(...params));
    if(params[2]==='fight')assert.equal(p.filter(b=>b.content==='relic').length,1);
    const links=p.map(()=>[]);
    for(let i=0;i<p.length;i++)for(let j=0;j<i;j++)if(contacts(p[i],p[j])){links[i].push(j);links[j].push(i)}
    const seen=new Set();
    for(let i=0;i<p.length;i++){
      if(seen.has(i))continue;
      const stack=[i];seen.add(i);let size=0;
      while(stack.length){
        const idx=stack.pop();size++;
        for(const n of links[idx])if(!seen.has(n)){seen.add(n);stack.push(n)}
      }
      assert.ok(size<=3);if(size===1)solos++;else groups++;
    }
  }
  assert.ok(groups>100&&solos>100);
});

function verifyPaths(props){
  // Sample the actual player bounds on a 4px grid. The extra 2px keep edges walkable between samples.
  const cols=111,rows=64,free=new Uint8Array(cols*rows).fill(1);
  for(const b of props){
    const xl=Math.max(0,Math.floor((b.x-8-20)/4)),xr=Math.min(cols-1,Math.ceil((b.x+b.w+8-20)/4));
    const yt=Math.max(0,Math.floor((b.y-8-26)/4)),yb=Math.min(rows-1,Math.ceil((b.y+b.h+8-26)/4));
    for(let y=yt;y<=yb;y++)for(let x=xl;x<=xr;x++){
      const dx=Math.max(b.x-20-4*x,0,20+4*x-b.x-b.w),dy=Math.max(b.y-26-4*y,0,26+4*y-b.y-b.h);
      if(dx*dx+dy*dy<=64)free[x+y*cols]=0;
    }
  }
  const cell=(x,y)=>Math.round((x-20)/4)+cols*Math.round((y-26)/4);
  const start=cell(240,150),queue=[start];assert.ok(free[start]);free[start]=2;
  for(let i=0;i<queue.length;i++){
    const at=queue[i],x=at%cols;
    for(const n of [x?at-1:-1,x<cols-1?at+1:-1,at-cols,at+cols]){
      if(free[n]===1){free[n]=2;queue.push(n)}
    }
  }
  for(const [x,y] of [[240,48],[439,150],[240,252],[41,150],[53,150],[40,87],[440,216],[43,208],[437,92]])
    assert.equal(free[cell(x,y)],2);
}
test('doors, floor rewards, shops and workshops share a walkable route',()=>{
  for(let seed=1;seed<=90;seed++)verifyPaths(layout(seed,Math.floor(seed/9)%3,kinds[seed%9]));
});
