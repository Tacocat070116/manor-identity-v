import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const src=readFileSync(new URL('./dist/arcade/thornhouse/florabyss-review.js',import.meta.url),'utf8');
const {env,court,review,W,H}=loadThornhouse(src+'\n({env:globalThis,court:ThornCourt,review:FlorabyssReview,W:ThornDungeon.W,H:ThornDungeon.H})');
const bg={width:W,height:H};
let image;
env.document={createElement(tag){
  assert.equal(tag,'canvas');
  return {getContext:()=>({
    drawImage:(source,...args)=>{assert.equal(source,bg);assert.deepEqual(args,[0,0])},
    getImageData:(...args)=>{assert.deepEqual(args,[0,0,W,H]);return {data:new Uint8ClampedArray(W*H*4).fill(60)}},
    createImageData:(w,h)=>{assert.deepEqual([w,h],[W,H]);return {data:new Uint8ClampedArray(w*h*4)}},
    putImageData:({data},x,y)=>{assert.deepEqual([x,y],[0,0]);image=new Uint32Array(data.buffer)}
  })};
}};
const ctx={save(){},restore(){},drawImage(canvas,...args){
  assert.deepEqual([canvas.width,canvas.height,...args],[512,360,0,0]);
  assert.equal(this.imageSmoothingEnabled,false);
}};
function stage(row,side=1){
  const floor=row>=10?row-10:row%3;
  const c=court.identity('boss',row>=10?-1:row,floor);
  const g={player:{x:287,y:200},floor,hazards:[]};
  const e={court:c,side,x:W/2,y:H/2,max:100,hp:100};
  return court.createCast(g,e,c.moves[2]);
}

test('all indexed boss terrain renders to one native 512×360 grid in both directions',()=>{
  for(let row=0;row<13;row++)for(const side of [-1,1]){
    const s=stage(row,side);
    assert.equal(s.visual.idx,row);
    for(const {x,y,w,h} of s.zones){
      assert.ok([x,y,w,h].every(Number.isInteger));
      assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=W&&y+h<=H);
    }
    const colors=new Set();
    for(const t of [1.68,3.02,5.2]){
      s.time=t;
      review.terrain(ctx,s,false,bg);
      if(s.zones.some(z=>z.kind!=="plate"&&review.exists(s,z)))assert.ok(image.some(Boolean),s.name);
      for(const color of image)if(color)colors.add(color);
      if(t===3.02)for(const z of s.zones)if(z.key)review.press(s,{x:z.x+z.w/2,y:z.y+z.h/2});
    }
    assert.ok(colors.size>0&&colors.size<=32,s.name);
  }
});

test('shadow, bell pits, magma and stellar rifts reach their extended hitboxes',()=>{
  for(const [row,x,y] of [[1,484,315],[7,484,315],[11,482,181],[12,256,315]]){
    const s=stage(row);
    s.time=2.2;
    review.terrain(ctx,s,false,bg);
    assert.ok(image[y*W+x],s.name);
    if(row===1)assert.equal(review.ground(s,{x,y},10,0,0)[0],6);
    else assert.ok(review.blocks(s,{x:0,y:0},x,y,0),s.name);
  }
});
