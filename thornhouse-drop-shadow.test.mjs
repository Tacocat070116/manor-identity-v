import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

function shadowRenderer(){
  // A deferred compositor holds the source canvas until the whole frame is ready.
  // Record those references, which an immediate pixel copy would fail to exercise.
  function context(canvas){
    return {
      canvas,save(){},restore(){},translate(){},scale(){},clearRect(){this.image=null},
      fillRect(x,y,w,h){
        this.ink??=new Set();
        for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
          if(i>=0&&i<canvas.width&&j>=0&&j<canvas.height)this.ink.add(j*canvas.width+i);
        }
      },
      drawImage(image,...args){this.image=image;this.sx=args.length===8?args[0]:0},
      createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},
      getImageData(x,y,w,h){
        const pixels=this.createImageData(w,h);
        if(this.ink)for(const pos of this.ink)pixels.data[pos*4+3]=255;
        if(!this.image)return pixels;
        // Distinguish five source rectangles on the smith sprite sheet.
        const k=Math.floor(w/2)+Math.floor(this.sx/44),m=Math.floor(h/2);
        pixels.data[(m*w+k)*4+3]=255;
        pixels.data[((m+1)*w+k)*4+3]=255;
        return pixels;
      },
      putImageData(pixels){canvas.revision=(canvas.revision||0)+1;canvas.pixels=pixels.data.slice()}
    };
  }
  class Image {
    width=16;naturalWidth=16;complete=true;
  }
  const code=readFileSync(new URL('./dist/arcade/thornhouse/scene.js',import.meta.url),'utf8');
  const art=readFileSync(new URL('./dist/arcade/thornhouse/encore-art.js',import.meta.url),'utf8');
  return vm.runInNewContext(art+'\n'+code.replace('return {Painter,artUrl};','return {groundShadows};')+'\nThornScene.groundShadows',{
    document:{createElement:()=>{const canvas={},ctx=context(canvas);canvas.getContext=()=>ctx;return canvas}},ThornPixels:{context},Image,
    ThornGame:{W:512,H:360},ThornDungeon:{},ThornDovlinEffects:{pose:()=>null},
    ThornMercenary:{signalRemaining:()=>0}
  });
}

test('queued shop and smith shadows survive player draws, pose changes and room changes',()=>{
  const shadow=shadowRenderer();
  const game={player:{x:300,y:90,face:1},character:'mime',beds:[],enemies:[],images:[],defeatMarks:[],inventory:{}};
  const frames=[],queued=[];
  const out={drawImage(source){queued.push(source)}};
  for(const side of [0,1]){
    game.room={jar:{x:side?469:43,y:122},smith:{x:side?40:472,y:246},drops:[]};
    for(const [pose,time] of [0,.6,.91,1,1.2,1.4].entries()){
      game.clock=time;game.player.x+=7;queued.length=0;
      shadow(out,game,pose,null);
      assert.equal(queued.length,3);
      assert.equal(new Set(queued).size,3,'merchant silhouettes must never alias the player canvas');
      const [jar,smith]=queued;
      const slot=pose%5;
      frames[slot]??=smith;
      assert.equal(smith,frames[slot]);
      assert.equal(jar.revision,1);
      assert.ok(jar.pixels.some(v=>v));
    }
  }
  assert.equal(new Set(frames.map(c=>c.pixels.toString())).size,5);
  assert.ok(frames.every(c=>c.revision===1));
});

test('queued pickup shadows retain their own silhouettes through actor movement and collection',()=>{
  const shadow=shadowRenderer();
  const kinds=['coin','heart','shard','well','relic'];
  const game={room:{drops:kinds.map((kind,i)=>({kind,x:30+i*55,y:140}))},
    player:{x:300,y:90,face:1},character:'mime',clock:0,beds:[],enemies:[],images:[],defeatMarks:[],inventory:{}};
  const queued=[];
  const out={drawImage(source){queued.push(source)}};
  shadow(out,game,0,null);
  const pickups=queued.slice(0,-1),actor=queued.at(-1);
  assert.equal(queued.length,kinds.length+1);
  assert.equal(new Set(queued).size,queued.length);
  assert.ok(pickups.every(source=>source.revision===1&&source.pixels.some(v=>v>0)));
  const phases=new Map([[0,pickups]]);
  assert.equal(new Set(pickups.map(c=>c.pixels.toString())).size,kinds.length);
  for(let i=0;i<8;i++){
    game.clock=(i+1)/5+.01;game.player.x+=3;queued.length=0;
    shadow(out,game,i,null);
    const phase=Math.floor(game.clock*5)&3;
    assert.equal(queued.length,kinds.length+1);
    assert.equal(new Set(queued).size,queued.length);
    if(!phases.has(phase))phases.set(phase,queued.slice(0,-1));
    phases.get(phase).forEach((source,j)=>{assert.equal(queued[j],source);assert.equal(source.revision,1)});
    assert.equal(queued.at(-1),actor);
  }
  assert.equal(phases.size,4);
  for(const items of phases.values())assert.ok(items.every(c=>c.revision===1));
  game.room.drops.length=0;queued.length=0;
  shadow(out,game,0,null);
  assert.deepEqual(queued,[actor]);
});
